(function(){
 "use strict";
let treeTierBranch=null,treeTierSelected=null,equipmentCollectionClassFilter=null;
let talentSearchHero=null,talentSearchQuery="",talentSearchExpanded=false,talentPathTarget=null;
 let root=document.getElementById("tbRpg");
 if(!root){root=document.createElement("div");root.id="tbRpg";document.body.appendChild(root);}
 document.body.classList.add("rpg-open");
 root.dataset.renderer="rework";root.setAttribute("role","main");root.setAttribute("aria-label","Towerbound — игровой интерфейс");
 const retiredExpansion=document.getElementById("tbExpansion");if(retiredExpansion)retiredExpansion.remove();
 root.style.cssText+=";position:fixed;inset:0;z-index:999999;width:100vw;height:100dvh;min-height:100vh;overflow:hidden;background:#080d15;color:#eee;font-family:system-ui,sans-serif";
 let towerMapOpen=false;
 let towerMapScrollTop=0;
 let towerMapPageLock=null;
 function lockTowerMapPage(){
  if(towerMapPageLock)return;
  const body=document.body,html=document.documentElement,y=window.scrollY||window.pageYOffset||0;
  towerMapPageLock={y,position:body.style.position,top:body.style.top,left:body.style.left,right:body.style.right,width:body.style.width,height:body.style.height,overflow:html.style.overflow};
  body.classList.add("tb-tower-map-lock");html.classList.add("tb-tower-map-lock");
  body.style.position="fixed";body.style.top="-"+y+"px";body.style.left="0";body.style.right="0";body.style.width="100%";body.style.height="100dvh";html.style.overflow="hidden";
 }
 function unlockTowerMapPage(){
  if(!towerMapPageLock)return;
  const saved=towerMapPageLock,body=document.body,html=document.documentElement;towerMapPageLock=null;
  body.classList.remove("tb-tower-map-lock");html.classList.remove("tb-tower-map-lock");
  body.style.position=saved.position;body.style.top=saved.top;body.style.left=saved.left;body.style.right=saved.right;body.style.width=saved.width;body.style.height=saved.height;html.style.overflow=saved.overflow;
  window.scrollTo(0,saved.y);
 }
 document.addEventListener("touchmove",function(event){if(towerMapOpen)event.preventDefault();},{capture:true,passive:false});
 document.addEventListener("wheel",function(event){if(towerMapOpen)event.preventDefault();},{capture:true,passive:false});
 document.addEventListener("gesturestart",function(event){if(towerMapOpen)event.preventDefault();},{capture:true,passive:false});
 const nativeRandom=Math.random.bind(Math);
 function gameRandom(){const c=live();if(!c?.run?.dailyChallengeActive)return nativeRandom();let x=(Number(c.run.dailyChallengeSeedState)||Number(c.run.dailyChallengeSeed)||1)>>>0;x^=x<<13;x^=x>>>17;x^=x<<5;c.run.dailyChallengeSeedState=x>>>0;return (x>>>0)/4294967296;}
 window.TowerboundDailyRandom=gameRandom;
 /* Runtime style injection removed: styles are loaded once from styles.css. */
 const CHARACTER_ART_ROOT="./assets/characters/";
 const ARENA_LOCATIONS=Object.freeze([
  {from:1,to:5,chapter:1,name:"Лунный мост",src:"assets/arenas/vault-01.webp"},
  {from:6,to:10,chapter:1,name:"Часовня алых стёкол",src:"assets/arenas/vault-02.webp"},
  {from:11,to:15,chapter:1,name:"Кладбище клинков",src:"assets/arenas/vault-03.webp"},
  {from:16,to:20,chapter:1,name:"Семь печатей",src:"assets/arenas/vault-04.webp"},
  {from:21,to:25,chapter:1,name:"Двор горгулий",src:"assets/arenas/vault-05.webp"},
  {from:26,to:30,chapter:1,name:"Немая колокольня",src:"assets/arenas/vault-06.webp"},
  {from:31,to:35,chapter:1,name:"Узилище",src:"assets/arenas/vault-07.webp"},
  {from:36,to:40,chapter:1,name:"Багровый трибунал",src:"assets/arenas/vault-08.webp"},
  {from:41,to:45,chapter:1,name:"Серебряная роща",src:"assets/arenas/vault-09.webp"},
  {from:46,to:50,chapter:1,name:"Чертог Белого оленя",src:"assets/arenas/vault-10.webp"},
  {from:51,to:55,chapter:2,name:"Выжженный лес",src:"assets/arenas/vault-11.webp"},
  {from:56,to:60,chapter:2,name:"Базальтовая крепость",src:"assets/arenas/vault-12.webp"},
  {from:61,to:65,chapter:2,name:"Поле павших знамён",src:"assets/arenas/vault-13.webp"},
  {from:66,to:70,chapter:2,name:"Гнездо огнептицы",src:"assets/arenas/vault-14.webp"},
  {from:71,to:75,chapter:2,name:"Чёрная литейная",src:"assets/arenas/vault-15.webp"},
  {from:76,to:80,chapter:2,name:"Святилище феникса",src:"assets/arenas/vault-16.webp"},
  {from:81,to:85,chapter:2,name:"Пепельный карьер",src:"assets/arenas/vault-17.webp"},
  {from:86,to:90,chapter:2,name:"Огненный якорь",src:"assets/arenas/vault-18.webp"},
  {from:91,to:95,chapter:2,name:"Ущелье цепей",src:"assets/arenas/vault-19.webp"},
  {from:96,to:100,chapter:2,name:"Храм золотой кобры",src:"assets/arenas/vault-20.webp"},
  {from:101,to:105,chapter:3,name:"Затонувший погост",src:"assets/arenas/vault-21.webp"},
  {from:106,to:110,chapter:3,name:"Собор кораблекрушений",src:"assets/arenas/vault-22.webp"},
  {from:111,to:115,chapter:3,name:"Галерея медуз",src:"assets/arenas/vault-23.webp"},
  {from:116,to:120,chapter:3,name:"Изумрудный неф",src:"assets/arenas/vault-24.webp"},
  {from:121,to:125,chapter:3,name:"Кладбище кораблей",src:"assets/arenas/vault-25.webp"},
  {from:126,to:130,chapter:3,name:"Застывший прилив",src:"assets/arenas/vault-26.webp"},
  {from:131,to:135,chapter:3,name:"Архив глубин",src:"assets/arenas/vault-27.webp"},
  {from:136,to:140,chapter:3,name:"Чёрная жемчужина",src:"assets/arenas/vault-28.webp"},
  {from:141,to:145,chapter:3,name:"Акведук над бездной",src:"assets/arenas/vault-29.webp"},
  {from:146,to:150,chapter:3,name:"Пристань водолазов",src:"assets/arenas/vault-30.webp"},
  {from:151,to:155,chapter:4,name:"Мост рассвета",src:"assets/arenas/vault-31.webp"},
  {from:156,to:160,chapter:4,name:"Кузница грома",src:"assets/arenas/vault-32.webp"},
  {from:161,to:165,chapter:4,name:"Медная плавильня",src:"assets/arenas/vault-33.webp"},
  {from:166,to:170,chapter:4,name:"Часы небосвода",src:"assets/arenas/vault-34.webp"},
  {from:171,to:175,chapter:4,name:"Полярная твердыня",src:"assets/arenas/vault-35.webp"},
  {from:176,to:180,chapter:4,name:"Ледяная жеода",src:"assets/arenas/vault-36.webp"},
  {from:181,to:185,chapter:4,name:"Грозовая цитадель",src:"assets/arenas/vault-37.webp"},
  {from:186,to:190,chapter:4,name:"Хребет исполина",src:"assets/arenas/vault-38.webp"},
  {from:191,to:195,chapter:4,name:"Острова обсидиана",src:"assets/arenas/vault-39.webp"},
  {from:196,to:200,chapter:4,name:"Врата бури",src:"assets/arenas/vault-40.webp"},
  {from:201,to:205,chapter:5,name:"Кровавая луна",src:"assets/arenas/vault-41.webp"},
  {from:206,to:210,chapter:5,name:"Алтарь затмения",src:"assets/arenas/vault-42.webp"},
  {from:211,to:215,chapter:5,name:"Сумеречный бор",src:"assets/arenas/vault-43.webp"},
  {from:216,to:220,chapter:5,name:"Плачущий трон",src:"assets/arenas/vault-44.webp"},
  {from:221,to:225,chapter:5,name:"Пески забвения",src:"assets/arenas/vault-45.webp"},
  {from:226,to:230,chapter:5,name:"Гробница императора",src:"assets/arenas/vault-46.webp"},
  {from:231,to:235,chapter:5,name:"Осколки вечности",src:"assets/arenas/vault-47.webp"},
  {from:236,to:240,chapter:5,name:"Звёздная обсерватория",src:"assets/arenas/vault-48.webp"},
  {from:241,to:245,chapter:5,name:"Бесконечная лестница",src:"assets/arenas/vault-49.webp"},
  {from:246,to:250,chapter:5,name:"Сердце Башни",src:"assets/arenas/vault-50.webp"}
 ]);
 const arenaImageCache=new Map();
 function arenaLocationForStage(stage){const n=Math.max(1,Math.min(250,Number(stage)||1));return ARENA_LOCATIONS.find(item=>n>=item.from&&n<=item.to)||ARENA_LOCATIONS[0];}
 function arenaBackgroundForStage(stage){return arenaLocationForStage(stage).src;}
 window.TowerboundEventScenes210?.setLocationResolver(arenaBackgroundForStage);
 function arenaImage(src,priority){
  let image=arenaImageCache.get(src);
  if(image){arenaImageCache.delete(src);arenaImageCache.set(src,image);if(priority==="high")image.fetchPriority="high";return image;}
  image=new Image();image.decoding="async";image.fetchPriority=priority;arenaImageCache.set(src,image);
  while(arenaImageCache.size>2)arenaImageCache.delete(arenaImageCache.keys().next().value);
  image.addEventListener("error",()=>{if(arenaImageCache.get(src)===image)arenaImageCache.delete(src);},{once:true});
  image.src=src;return image;
 }
 let latestArenaBackground="";
 let scheduledArenaPrefetch="";
 function preloadNextArenaLocation(location){
  const next=ARENA_LOCATIONS[ARENA_LOCATIONS.indexOf(location)+1];
  if(!next||arenaImageCache.has(next.src)||scheduledArenaPrefetch===next.src)return;
  const connection=navigator.connection;
  if(document.hidden||navigator.onLine===false||connection?.saveData||/^(slow-)?2g$/.test(connection?.effectiveType||""))return;
  scheduledArenaPrefetch=next.src;
  const prefetch=()=>{if(scheduledArenaPrefetch===next.src)scheduledArenaPrefetch="";if(latestArenaBackground!==location.src||document.hidden||navigator.onLine===false||arenaImageCache.has(next.src))return;arenaImage(next.src,"low");};
  if(typeof requestIdleCallback==="function")requestIdleCallback(prefetch,{timeout:2500});else setTimeout(prefetch,1200);
 }
 function applyArenaBackground(arena,stage){
  if(!arena)return;
  const location=arenaLocationForStage(stage),src=location.src;latestArenaBackground=src;
  let layer=arena.querySelector(":scope > .tb-arena-bg-layer");
  if(!layer){layer=document.createElement("div");layer.className="tb-arena-bg-layer";layer.setAttribute("aria-hidden","true");arena.prepend(layer);}
  if(layer.dataset.src===src&&layer.classList.contains("is-visible"))return;
  layer.dataset.src=src;layer.classList.remove("is-visible");
  const apply=()=>{if(!layer.isConnected||layer.dataset.src!==src)return;layer.style.backgroundImage='url("'+src+'")';layer.classList.add("is-visible");arena.style.setProperty("--tb-arena-background",'url("'+src+'")');arena.style.setProperty("--tb-arena-bg",'url("'+src+'")');arena.style.backgroundColor="#101722";preloadNextArenaLocation(location);};
  const image=arenaImage(src,"high");
  image.addEventListener('load',apply,{once:true});
  image.addEventListener('error',()=>{if(!layer.isConnected||layer.dataset.src!==src)return;const fallback=ARENA_LOCATIONS[0].src;layer.style.backgroundImage='url("'+fallback+'")';layer.classList.add("is-visible");arena.style.setProperty("--tb-arena-background",'url("'+fallback+'")');arena.style.backgroundColor="#101722";}, {once:true});
  if(image.complete&&image.naturalWidth>0)apply();
 }
 const classPortraits={assassin:"hero-assassin-cutout.png",bishop:"hero-bishop-cutout.png",dragonkin:"hero-dragonkin-cutout.png",destroyer:"hero-destroyer-cutout.png",elemental:"hero-elemental-lord-cutout.png",shaman:"hero-shaman-cutout.png",duelist:"hero-duelist-cutout.png"};
 const classEmblems={assassin:"class-emblem-eye.png",bishop:"class-emblem-crossed-blades.png",dragonkin:"class-emblem-fire.png",destroyer:"class-emblem-arrows.png",elemental:"class-emblem-lightning.png",shaman:"class-emblem-elements.png",duelist:"class-emblem-crossed-blades.png"};
 const specializationFile={assassin:{bleed:"assassin-bleed.png",poison:"assassin-poison.png",execution:"assassin-destruction.png"},bishop:{exorcism:"bishop-exile.png",healing:"bishop-healing.png",buffs:"bishop-buffs.png"},dragonkin:{fire_dragon:"dragonkin-fire.png",ice_dragon:"dragonkin-ice.png",black_dragon:"dragonkin-black.png"},destroyer:{fists:"destroyer-gauntlets.png",greatsword:"destroyer-greatsword.png",wand_shield:"destroyer-wand-shield.png"},elemental:{darkness:"elemental-darkness.png",water:"elemental-water.png",earth:"elemental-earth.png"},duelist:{dual_swords:"duelist-dual-swords.png",sword_shield:"duelist-sword-shield.png",rapier:"duelist-rapier.png"},shaman:{spirits:"shaman-spirit.png",dark_gods:"shaman-dark-gods.png",nature:"shaman-nature.png"}};
 function baseArt(classId){return CHARACTER_ART_ROOT+"base/"+(classId||"assassin")+"-base.png";}
 const branchBadgeFile={assassin:{bleed:"assassin-bleed.png",poison:"assassin-poison.png",execution:"assassin-execution.png"},bishop:{exorcism:"bishop-exorcism.png",healing:"bishop-healing.png",buffs:"bishop-buffs.png"},dragonkin:{fire_dragon:"dragonkin-fire_dragon.png",ice_dragon:"dragonkin-ice_dragon.png",black_dragon:"dragonkin-black_dragon.png"},destroyer:{fists:"destroyer-fists.png",greatsword:"destroyer-greatsword.png",wand_shield:"destroyer-wand_shield.png"},elemental:{darkness:"elemental-darkness.png",water:"elemental-water.png",earth:"elemental-earth.png"},duelist:{dual_swords:"duelist-dual_swords.png",sword_shield:"duelist-sword_shield.png",rapier:"duelist-rapier.png"},shaman:{spirits:"shaman-spirits.png",dark_gods:"shaman-dark_gods.png",nature:"shaman-nature.png"}};
 function branchBadgePath(classId,branchId){const file=branchBadgeFile[classId]?.[String(branchId||"")];return file?"assets/ui/branch-badges/"+file+"?v=2":"";}
 function specializationArtPath(classId,branchId){const file=specializationFile[classId]?.[String(branchId||"")];return file?CHARACTER_ART_ROOT+"specializations/"+file:"";}
 // List only classes whose female artwork is shipped in this release.
 const FEMALE_HERO_ART_CLASSES=new Set(["assassin","bishop","dragonkin","destroyer","elemental","duelist","shaman"]);
 function femaleHeroArt(classId){return CHARACTER_ART_ROOT+"female/"+classId+".webp";}
 const FEMALE_SPECIALIZATION_ART=new Set(["assassin-bleed", "assassin-poison", "assassin-execution", "bishop-exorcism", "bishop-healing", "bishop-buffs", "dragonkin-fire_dragon", "dragonkin-ice_dragon", "dragonkin-black_dragon", "destroyer-fists", "destroyer-greatsword", "destroyer-wand_shield", "elemental-darkness", "elemental-water", "elemental-earth", "duelist-dual_swords", "duelist-sword_shield", "duelist-rapier", "shaman-spirits", "shaman-dark_gods", "shaman-nature"]);
 function femaleSpecializationArtPath(c){if(c?.gender!=="female")return"";const key=String(c.classId)+"-"+String(c.branch||"");return FEMALE_SPECIALIZATION_ART.has(key)?CHARACTER_ART_ROOT+"female/specializations/"+key+".webp":"";}
 function characterArt(c){return c?.gender==="female"&&FEMALE_HERO_ART_CLASSES.has(c.classId)?femaleSpecializationArtPath(c)||femaleHeroArt(c.classId):(c&&c.branch&&specializationArtPath(c.classId,c.branch))||baseArt(c&&c.classId);}
 function heroArtFallbackAttrs(c){return femaleSpecializationArtPath(c)?' data-hero-fallback="'+esc(femaleHeroArt(c.classId))+'" onerror="this.onerror=null;this.src=this.dataset.heroFallback"':"";}
 function characterPortrait(c){return c?.gender==="female"&&FEMALE_HERO_ART_CLASSES.has(c.classId)?CHARACTER_ART_ROOT+"female/portrait-"+c.classId+".webp":portrait(c?.classId);}
 window.TowerboundCharacterArt={fullBody:characterArt,portrait:characterPortrait,fallback:c=>femaleSpecializationArtPath(c)?femaleHeroArt(c.classId):""};
 const creationDescriptions={
  assassin:"Мастер скрытности и точечных убийств. Наносит смертоносные раны, отравляет и добивает врагов.",
  bishop:"Святой маг, изгоняющий тьму. Владеет исцелением, защитой и сильными благословениями.",
  dragonkin:"Соединяет физическую мощь с магией драконов. Повелевает огнём, льдом и тьмой.",
  destroyer:"Могучий воин. Обрушивает на врагов серии ударов, тяжёлый клинок или силу жезла со щитом.",
  elemental:"Маг контроля и первозданных стихий. Управляет тьмой, водой и камнем.",
  duelist:"Искусный фехтовальщик. Проводит быстрые комбинации, парирует удары и отвечает контратаками.",
  shaman:"Духовный воин. Призывает духов, тёмных богов и силу дикой природы."
 };
 const mobPortraits={"swamp-reaper":"enemies/swamp-reaper.png","cursed-knight":"enemies/cursed-knight.png","shadow-goblin":"enemies/shadow-goblin.png","phantom-duelist":"enemies/phantom-duelist.png","abyss-knight":"enemies/abyss-knight.png","ash-wolf":"enemies/ash-wolf.png","rune-golem":"enemies/rune-golem.png","crimson-executioner":"enemies/crimson-executioner.png","plague-witch":"enemies/plague-witch.png","ash-imp":"enemies/image_11.png","forest-horror":"enemies/forest-horror.png","bone-warden":"enemies/bone-warden.png","spider-matron":"enemies/spider-matron.png","soul-harvester":"enemies/soul-harvester.png","void-hunter":"enemies/void-hunter.png","blind-monk":"enemies/blind-monk.png","stone-minotaur":"enemies/stone-minotaur.png","cursed-alchemist":"enemies/cursed-alchemist.png","root-colossus":"enemies/root-colossus.png","grave-archer":"enemies/grave-archer.png"};
 const rolePortraits={healer:"enemies/image_17.png",poison:"enemies/image_10.png",tank:"enemies/image_8.png",normal:"enemies/image_4.png"};
 const bossPortraitsById={"abyss-queen":"bosses/abyss-queen.png","ash-patriarch":"bosses/ash-patriarch.png","bone-colossus":"bosses/bone-colossus.png","heart-of-tower":"bosses/heart-of-tower.png","ice-abbot":"bosses/ice-abbot.png","mirror-executioner":"bosses/mirror-executioner.png","root-titan":"bosses/root-titan.png","soul-devourer":"bosses/soul-devourer.png","void-hunter-boss":"bosses/void-hunter-boss.png","crimson-regent":"bosses/image_11.png"};
 const bossPortraits=Object.values(bossPortraitsById);
 const chapterBackgrounds=["image_2.jpeg","image_3.jpeg","image_4.jpeg","image_5.jpeg","image.jpeg"];
 function chapterBackgroundPath(stage){const floor=Math.max(1,Math.min(250,Number(stage)||1));return "./assets/chapters/"+chapterBackgrounds[Math.floor((floor-1)/50)];}

 const CUSTOM_ITEM_ART_ROOT="./assets/Castoms/";
 const CUSTOM_ITEM_ART=Object.freeze({
  xp:"image.jpeg",heal:"image%202.jpeg",drop:"image%203.jpeg",antidote:"image%204.jpeg",
  compass:"image%205.jpeg",talisman:"image%207.jpeg",
  coin:"image%2013.jpeg",dagger:"image%2014.jpeg",shield:"image%2015.jpeg",skull:"image%2016.jpeg",
  eye:"image%2017.jpeg",feather:"image%2018.jpeg",ring:"image%2019.jpeg",crown:"image%2020.jpeg",
  cup:"image%2021.jpeg",hammer:"image%2022.jpeg"
 });
 const NEW_ITEM_ART_ROOT="./assets/item-art/";
 const ITEM_ART_BY_ID=Object.freeze({
  xp_10:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_08_stimulant.png",
  xp_20:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_09_elixir.png",
  xp_50:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_09_elixir.png",
  xp_100:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_10_rainbow_elixir.png",
  heal_10:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_01_small_healing_potion.png",
  heal_25:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_02_healing_potion.png",
  heal_35:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_03_large_healing_potion.png",
  heal_50:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_04_healing_scroll.png",
  healing_potion:"./art/assets/equipment/equipment-potion-red.png",
  mana_potion:"./art/assets/equipment/equipment-potion-green.png",
  drop_20:NEW_ITEM_ART_ROOT+"10-materials/07-currency-treasures/C22_04_copper_coin.png",
  drop_50:NEW_ITEM_ART_ROOT+"10-materials/07-currency-treasures/C22_03_silver_coin.png",
  drop_75:NEW_ITEM_ART_ROOT+"10-materials/07-currency-treasures/C22_01_gold_coin.png",
  drop_100:NEW_ITEM_ART_ROOT+"10-materials/07-currency-treasures/C22_02_pile_of_gold_coins.png",
  pity_token:NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_16_amber.png",
  pity:NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_16_amber.png",
  antidote:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_07_antidote.png",
  map_compass:NEW_ITEM_ART_ROOT+"10-materials/05-tools/C20_11_compass.png",
  map_hint:NEW_ITEM_ART_ROOT+"10-materials/05-tools/C20_11_compass.png",
  silver_charm:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_10_ward_charm.png",
  silver_bonus:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_10_ward_charm.png",
  xp_hourglass:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_09_magic_hourglass.png",
  repair_kit:NEW_ITEM_ART_ROOT+"10-materials/05-tools/C20_14_whetstone.png",
  potion_case:NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_13_jewelry_box.png",
  potion_capacity:NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_13_jewelry_box.png",
  rescue_seal:NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_07_seal_key.png",
  one_rescue:NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_07_seal_key.png",
  stone_cache:NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_11_open_treasure_chest.png",
  extra_socket:NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_14_diamond.png",
  socket:NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_14_diamond.png",
  refine_guard:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_10_ward_charm.png",
  refine_10:NEW_ITEM_ART_ROOT+"10-materials/03-crystals/C18_02_orange_crystal.png",
  refine_20:NEW_ITEM_ART_ROOT+"10-materials/03-crystals/C18_09_rainbow_crystal.png",
  megaphone:NEW_ITEM_ART_ROOT+"10-materials/05-tools/C20_16_hand_bell.png",
  safe_refine:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_10_ward_charm.png",
  craft_material:"./assets/relics/image_6.png", // legacy fallback; semantic resolver above uses the dedicated art-inbox core

  enhancement_stone:NEW_ITEM_ART_ROOT+"10-materials/03-crystals/C18_01_red_crystal.png",
  refine_stone:NEW_ITEM_ART_ROOT+"10-materials/05-tools/C20_14_whetstone.png",
  enchant_scroll:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_06_sealing_scroll.png",
  premium_7d:NEW_ITEM_ART_ROOT+"08-equipment/03-headwear/C07_08_crown.png",
  premium_14d:NEW_ITEM_ART_ROOT+"08-equipment/03-headwear/C07_08_crown.png",
  premium_30d:NEW_ITEM_ART_ROOT+"08-equipment/03-headwear/C07_08_crown.png"
 });
 const NEW_ITEM_ART=Object.freeze({
  healingPotion:"./art/assets/equipment/equipment-potion-red.png",
  manaPotion:"./art/assets/equipment/equipment-potion-green.png",
  smallHealingPotion:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_01_small_healing_potion.png",
  largeHealingPotion:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_03_large_healing_potion.png",
  antidote:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_07_antidote.png",
  revivalPotion:NEW_ITEM_ART_ROOT+"09-consumables/01-potions/C11_16_revival_potion.png",
  craftMaterial:NEW_ITEM_ART_ROOT+"10-materials/02-monster-drops/C17_12_monster_core.png",
  refineStone:NEW_ITEM_ART_ROOT+"10-materials/05-tools/C20_14_whetstone.png",
  enchantScroll:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_06_sealing_scroll.png",
  fireScroll:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_01_fire_scroll.png",
  iceScroll:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_02_ice_scroll.png",
  thunderScroll:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_03_thunder_scroll.png",
  healingScroll:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_04_healing_scroll.png",
  removeCurseScroll:NEW_ITEM_ART_ROOT+"09-consumables/02-scrolls-mana-stones/C12_08_remove_curse_scroll.png"
 });
 function enhancementStoneArtPath(item){
  const stone=item?.stoneType||item?.stone_type||{},branch=String(stone.branch_id||stone.branchId||item?.branchId||"").toLowerCase(),classId=String(stone.class_id||stone.classId||item?.classId||"").toLowerCase();
  const color=classId==="dragonkin"?(branch==="fire_dragon"?"red":branch==="ice_dragon"?"blue":"violet"):
   classId==="assassin"?(branch==="bleed"?"red":branch==="poison"?"green":"yellow"):
   classId==="bishop"?(branch==="exorcism"?"white":branch==="healing"?"green":"yellow"):
   classId==="destroyer"?(branch==="fists"?"orange":branch==="greatsword"?"red":"indigo"):
   classId==="elemental"?(branch==="darkness"?"indigo":branch==="water"?"blue":"orange"):
   classId==="duelist"?(branch==="dual_swords"?"yellow":branch==="rapier"?"white":"blue"):
   classId==="shaman"?(branch==="spirits"?"violet":branch==="dark_gods"?"indigo":"green"):"blue";
  const files={red:"C18_01_red_crystal.png",orange:"C18_02_orange_crystal.png",yellow:"C18_03_yellow_crystal.png",green:"C18_04_green_crystal.png",blue:"C18_05_blue_crystal.png",indigo:"C18_06_indigo_crystal.png",violet:"C18_07_violet_crystal.png",white:"C18_08_white_crystal.png"};
  return NEW_ITEM_ART_ROOT+"10-materials/03-crystals/"+(files[color]||files.blue);
 }
 function newSemanticItemArtPath(item){
  const type=String(item?.type||item?.itemId||item?.id||"").toLowerCase(),value=[type,item?.name,item?.title,item?.description].filter(Boolean).join(" ").toLowerCase().replace(/[_-]/g," ");
  if(type==="chisel"||value.includes("долото")||value.includes("socket chisel"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.hammer;
  if(type==="enhancement_stone"||value.includes("камень усиления"))return enhancementStoneArtPath(item);
  if(type==="healing_potion"){
   const fraction=Number(item?.healFraction);
   if(!Number.isFinite(fraction)||fraction<=0)return NEW_ITEM_ART.healingPotion;
   if(fraction<=0.1)return NEW_ITEM_ART.smallHealingPotion;
   if(fraction<=0.25)return NEW_ITEM_ART.healingPotion;
   if(fraction<=0.35)return NEW_ITEM_ART.largeHealingPotion;
   return NEW_ITEM_ART.healingScroll;
  }
  if(type==="heal_25"||value.includes("зелье исцеления"))return NEW_ITEM_ART.healingPotion;
  if(type==="heal_10"||value.includes("малое зелье лечения"))return NEW_ITEM_ART.smallHealingPotion;
  if(type==="heal_35"||value.includes("большое зелье лечения"))return NEW_ITEM_ART.largeHealingPotion;
  if(type==="heal_50"||value.includes("свиток большого исцеления"))return NEW_ITEM_ART.healingScroll;
  if(type==="revival_potion"||value.includes("зелье воскрешения"))return NEW_ITEM_ART.revivalPotion;
  if(type==="antidote"||value.includes("противояд"))return NEW_ITEM_ART.antidote;
  if(type==="craft_material"||value.includes("материал для крафта")||value.includes("ядро монстра"))return NEW_ITEM_ART.craftMaterial;
  if(type==="refine_stone"||value.includes("камень заточки")||value.includes("точильный камень"))return NEW_ITEM_ART.refineStone;
  if(type==="enchant_scroll"||value.includes("свиток зачарования"))return NEW_ITEM_ART.enchantScroll;
  if(value.includes("свиток огня")||value.includes("fire scroll"))return NEW_ITEM_ART.fireScroll;
  if(value.includes("свиток льда")||value.includes("ice scroll"))return NEW_ITEM_ART.iceScroll;
  if(value.includes("свиток молнии")||value.includes("thunder scroll"))return NEW_ITEM_ART.thunderScroll;
  if(value.includes("свиток исцеления")||value.includes("healing scroll"))return NEW_ITEM_ART.healingScroll;
  if(value.includes("свиток снятия проклятия")||value.includes("remove curse scroll"))return NEW_ITEM_ART.removeCurseScroll;
  if(value.includes("медная руда")||value.includes("copper ore"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_01_copper_ore.png";
  if(value.includes("железная руда")||value.includes("iron ore"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_02_iron_ore.png";
  if(value.includes("серебряная руда")||value.includes("silver ore"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_03_silver_ore.png";
  if(value.includes("золотая руда")||value.includes("gold ore"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_04_gold_ore.png";
  if(value.includes("обсидиан")||value.includes("obsidian"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_06_obsidian.png";
  if(value.includes("рубин")||value.includes("ruby"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_09_ruby.png";
  if(value.includes("сапфир")||value.includes("sapphire"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_10_sapphire.png";
  if(value.includes("изумруд")||value.includes("emerald"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_11_emerald.png";
  if(value.includes("топаз")||value.includes("topaz"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_12_topaz.png";
  if(value.includes("аметист")||value.includes("amethyst"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_13_amethyst.png";
  if(value.includes("алмаз")||value.includes("diamond"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_14_diamond.png";
  if(value.includes("жемчуг")||value.includes("pearl"))return NEW_ITEM_ART_ROOT+"10-materials/01-ores-gems/C15_15_pearl.png";
  if(value.includes("медный ключ")||value.includes("copper key"))return NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_01_copper_key.png";
  if(value.includes("серебряный ключ")||value.includes("silver key"))return NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_02_silver_key.png";
  if(value.includes("золотой ключ")||value.includes("golden key"))return NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_03_golden_key.png";
  if(value.includes("кристальный ключ")||value.includes("crystal key"))return NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_05_crystal_key.png";
  if(value.includes("сундук")||value.includes("chest"))return NEW_ITEM_ART_ROOT+"10-materials/04-keys-chests/C19_10_golden_chest.png";
  if(value.includes("компас")||value.includes("compass"))return NEW_ITEM_ART_ROOT+"10-materials/05-tools/C20_11_compass.png";
  if(value.includes("монет")||value.includes("gold coin")||value.includes("silver coin"))return NEW_ITEM_ART_ROOT+"10-materials/07-currency-treasures/C22_01_gold_coin.png";
  if(value.includes("чертёж")||value.includes("чертеж")||value.includes("blueprint"))return NEW_ITEM_ART_ROOT+"10-materials/06-documents/C21_13_blueprint.png";
  return "";
 }
 function rewardPotionArt(item){try{return window.TowerboundVisual210Rewards?.potionItemArt(item)||null;}catch(_){return null;}}
 function customItemArtPath(item){
  if(Object.hasOwn(RELIC_ART_BY_ID,item?.id))return RELIC_ART_BY_ID[item.id];
  const potion=rewardPotionArt(item);if(potion)return potion;
  const semantic=newSemanticItemArtPath(item);if(semantic)return semantic;
  const ids=[item?.itemId,item?.id,item?.type,item?.effect,item?.kind].filter(Boolean).map(value=>String(value).toLowerCase());
  for(const key of ids){if(ITEM_ART_BY_ID[key])return ITEM_ART_BY_ID[key];}
  const id=String(item?.itemId||item?.id||item?.type||"").toLowerCase();
  const value=[item?.type,item?.itemId,item?.id,item?.name,item?.effect,item?.kind].filter(Boolean).join(" ").toLowerCase().replace(/[_-]/g," ");
  if(id.startsWith("premium")||value.includes("премиум")||value.includes("premium account"))return NEW_ITEM_ART_ROOT+"08-equipment/03-headwear/C07_08_crown.png";
  if(value.includes("hourglass")||value.includes("песоч"))return "./assets/relics/hourglass.png";
  if(value.includes("potion case")||value.includes("healer kit")||value.includes("футляр целителя")||value.includes("набор целителя"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.cup;
  if(value.includes("antidote")||value.includes("противояд"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.antidote;
  if(value.includes("compass")||value.includes("компас"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.compass;
  if(value.includes("talisman")||value.includes("charm")||value.includes("талисман"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.talisman;
  if(value.includes("rescue")||value.includes("спасен")||value.includes("печать спасения"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.skull;
  if(value.includes("extra socket")||value.includes("гнезд")||value.includes("socket"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.ring;
  if(value.includes("pity")||value.includes("удач")||value.includes("fortune")||value.includes("luck"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.drop;
  if(value.includes("refine guard")||value.includes("защитный оберег"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.shield;
  if(value.includes("repair")||value.includes("ремонт")||value.includes("refine")||value.includes("заточ")||value.includes("усилен")||value.includes("камень усиления")||value.includes("craft material"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.hammer;
  if(value.includes("stone cache")||value.includes("сундук камней"))return "./assets/relics/rune.png";
  if(value.includes("drop")||value.includes("зелье шанса")||value.includes("шанс дропа"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.drop;
  if(value.includes("xp")||value.includes("experience")||value.includes("опыт")||value.includes("зелье опыта"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.xp;
  if(value.includes("heal")||value.includes("healing potion")||value.includes("potion")||value.includes("зель")||value.includes("исцел"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.heal;
  if(value.includes("coin")||value.includes("монет")||value.includes("серебр"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.coin;
  if(value.includes("dagger")||value.includes("кинжал"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.dagger;
  if(value.includes("shield")||value.includes("щит"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.shield;
  if(value.includes("skull")||value.includes("череп"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.skull;
  if(value.includes("eye")||value.includes("глаз"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.eye;
  if(value.includes("feather")||value.includes("перо"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.feather;
  if(value.includes("ring")||value.includes("кольц"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.ring;
  if(value.includes("crown")||value.includes("корон"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.crown;
  if(value.includes("cup")||value.includes("chalice")||value.includes("чаш"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.cup;
  if(value.includes("hammer")||value.includes("молот"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.hammer;
  return "";
 }
 const RELIC_ART_BY_ID=Object.freeze({
  bloodstone:"./assets/relics/illustrated/bloodstone.webp",
  steel_heart:"./assets/relics/illustrated/steel_heart.webp",
  greed:"./assets/relics/illustrated/greed.webp",
  assassin_blade:"./assets/relics/illustrated/assassin_blade.webp",
  scholar_lens:"./assets/relics/illustrated/scholar_lens.webp",
  phoenix_feather:"./assets/relics/illustrated/phoenix_feather.webp",
  frost_sigil:"./assets/relics/illustrated/frost_sigil.webp",
  war_drums:"./assets/relics/illustrated/war_drums.webp",
  mirror_shard:"./assets/relics/illustrated/mirror_shard.webp",
  arcane_prism:"./assets/relics/illustrated/arcane_prism.webp",
  hunter_mark:"./assets/relics/illustrated/hunter_mark.webp",
  lucky_coin:"./assets/relics/illustrated/lucky_coin.webp",
  ancient_assassin_eye:"./assets/relics/illustrated/ancient_assassin_eye.webp",
  ancient_bishop_chalice:"./assets/relics/illustrated/ancient_bishop_chalice.webp",
  ancient_dragon_heart:"./assets/relics/illustrated/ancient_dragon_heart.webp",
  ancient_destroyer_gauntlet:"./assets/relics/illustrated/ancient_destroyer_gauntlet.webp",
  ancient_elemental_prism:"./assets/relics/illustrated/ancient_elemental_prism.webp",
  ancient_duelist_mirror:"./assets/relics/illustrated/ancient_duelist_mirror.webp",
  ancient_shaman_totem:"./assets/relics/illustrated/ancient_shaman_totem.webp",
  assassin_bleed_relic:"./assets/relics/illustrated/assassin_bleed_relic.webp",
  assassin_poison_relic:"./assets/relics/illustrated/assassin_poison_relic.webp",
  assassin_execution_relic:"./assets/relics/illustrated/assassin_execution_relic.webp",
  bishop_exorcism_relic:"./assets/relics/illustrated/bishop_exorcism_relic.webp",
  bishop_healing_relic:"./assets/relics/illustrated/bishop_healing_relic.webp",
  bishop_buffs_relic:"./assets/relics/illustrated/bishop_buffs_relic.webp",
  dragonkin_fire_relic:"./assets/relics/illustrated/dragonkin_fire_relic.webp",
  dragonkin_ice_relic:"./assets/relics/illustrated/dragonkin_ice_relic.webp",
  dragonkin_black_relic:"./assets/relics/illustrated/dragonkin_black_relic.webp",
  destroyer_fists_relic:"./assets/relics/illustrated/destroyer_fists_relic.webp",
  destroyer_greatsword_relic:"./assets/relics/illustrated/destroyer_greatsword_relic.webp",
  destroyer_wand_shield_relic:"./assets/relics/illustrated/destroyer_wand_shield_relic.webp",
  elemental_darkness_relic:"./assets/relics/illustrated/elemental_darkness_relic.webp",
  elemental_water_relic:"./assets/relics/illustrated/elemental_water_relic.webp",
  elemental_earth_relic:"./assets/relics/illustrated/elemental_earth_relic.webp",
  duelist_dual_swords_relic:"./assets/relics/illustrated/duelist_dual_swords_relic.webp",
  duelist_sword_shield_relic:"./assets/relics/illustrated/duelist_sword_shield_relic.webp",
  duelist_rapier_relic:"./assets/relics/illustrated/duelist_rapier_relic.webp",
  shaman_spirits_relic:"./assets/relics/illustrated/shaman_spirits_relic.webp",
  shaman_dark_gods_relic:"./assets/relics/illustrated/shaman_dark_gods_relic.webp",
  shaman_nature_relic:"./assets/relics/illustrated/shaman_nature_relic.webp"
 });
 function customRelicArtPath(item){
  const id=String(item?.id||"").toLowerCase();
  if(Object.hasOwn(RELIC_ART_BY_ID,id))return RELIC_ART_BY_ID[id];
  const value=[item?.id,item?.name,item?.type,item?.slot].filter(Boolean).join(" ").toLowerCase().replace(/[_-]/g," ");
  if(value.includes("heart")||value.includes("сердц"))return "./assets/relics/heart.png";
  if(value.includes("stone")||value.includes("камень")||value.includes("rune")||value.includes("руна"))return "./assets/relics/rune.png";
  if(value.includes("coin")||value.includes("монет"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.coin;
  if(value.includes("dagger")||value.includes("кинжал"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.dagger;
  if(value.includes("shield")||value.includes("щит"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.shield;
  if(value.includes("skull")||value.includes("череп"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.skull;
  if(value.includes("eye")||value.includes("глаз"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.eye;
  if(value.includes("feather")||value.includes("перо"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.feather;
  if(value.includes("ring")||value.includes("кольц"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.ring;
  if(value.includes("crown")||value.includes("корон"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.crown;
  if(value.includes("cup")||value.includes("chalice")||value.includes("чаш"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.cup;
  if(value.includes("hammer")||value.includes("молот"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.hammer;
  if(value.includes("compass")||value.includes("компас"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.compass;
  if(value.includes("talisman")||value.includes("amulet")||value.includes("талисман")||value.includes("амул"))return CUSTOM_ITEM_ART_ROOT+CUSTOM_ITEM_ART.talisman;
  return "";
 }
 function itemArtVariantLabel(item){
  const keys=[item?.itemId,item?.type,item?.effect,item?.kind,item?.id].filter(Boolean).map(value=>String(value).toLowerCase());
  const key=keys.find(value=>/^(?:xp|heal|drop)_\d+$/.test(value)||/^refine_(?:10|20)$/.test(value)||value==="safe_refine");
  if(!key)return "";
  if(key==="safe_refine")return "SAFE";
  const match=key.match(/^(?:xp|heal|drop)_(\d+)$/);
  if(match)return match[1]+"%";
  return key==="refine_10"?"+10%":"+20%";
 }
 function customItemImageHtml(path,classes,item){
  const badge=itemArtVariantLabel(item);
  return '<div class="tb-item-art-wrap"><img class="tb-custom-item-art '+(classes||'')+'" src="'+path+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/relics/rune.png&#39;">'+(badge?'<span class="tb-item-art-badge">'+badge+'</span>':'')+'</div>';
 }

 const relicArtFiles={head:"image_2.png",chest:"image_3.png",ring:"image_4.png",accessory:"image_4.png",amulet:"image_12.png",weapon:"image_10.png",hands:"image_12.png",potion:"image_5.png",scroll:"image_9.png",redGem:"image_7.png",blueGem:"image_8.png",potionStack:"image_5.png",bundle:"rune.png"};
 function relicArtPath(item,slot){
  const parts=[item?.type,item?.id,item?.name,item?.slot,slot,item?.category,item?.kind].filter(Boolean).join(" ").toLowerCase().replace(/[_-]/g," ");
  if(parts.includes("craft material")||parts.includes("material")||parts.includes("материал")||parts.includes("craft"))return "image_15.png";
  if(parts.includes("bundle")||parts.includes("cache")||parts.includes("набор")||parts.includes("сундук"))return relicArtFiles.bundle;
  if(parts.includes("amulet")||parts.includes("neck")||parts.includes("амул"))return relicArtFiles.amulet;
  if(parts.includes("shield")||slot==="offhand")return relicArtFiles.chest;
  if(parts.includes("belt")||parts.includes("пояс")||slot==="belt")return relicArtFiles.accessory;
  if(parts.includes("ring")||parts.includes("accessory")||parts.includes("кольц"))return relicArtFiles.ring;
  if(parts.includes("head")||parts.includes("helmet")||parts.includes("helm")||parts.includes("шлем")||slot==="head")return relicArtFiles.head;
  if(parts.includes("chest")||parts.includes("armor")||parts.includes("breast")||parts.includes("нагруд")||slot==="chest"||slot==="legs")return relicArtFiles.chest;
  if(parts.includes("hand")||parts.includes("glove")||parts.includes("перчат")||slot==="hands")return relicArtFiles.hands;
  if(parts.includes("weapon")||parts.includes("sword")||parts.includes("меч")||parts.includes("оруж")||slot==="weapon")return relicArtFiles.weapon;
  if(parts.includes("scroll")||parts.includes("enchant")||parts.includes("свит"))return relicArtFiles.scroll;
  if((parts.includes("red")&&parts.includes("gem"))||(parts.includes("красн")&&parts.includes("кам")))return relicArtFiles.redGem;
  if((parts.includes("blue")&&parts.includes("gem"))||(parts.includes("син")&&parts.includes("кам")))return relicArtFiles.blueGem;
  if(parts.includes("potion")||parts.includes("heal")||parts.includes("зель"))return parts.includes("stack")||parts.includes("стоп")?relicArtFiles.potionStack:relicArtFiles.potion;
  if(slot==="accessory")return relicArtFiles.accessory;
  return relicArtFiles.potionStack;
 }
 const EQUIPMENT_ART_ROOT="./assets/equipment-art/";
 const EQUIPMENT_ART_RARITY=Object.freeze({
  "обычная":"common","обычный":"common","common":"common",
  "редкая":"rare","редкий":"rare","rare":"rare",
  "эпическая":"epic","эпический":"epic","epic":"epic",
  "легендарная":"legendary","легендарный":"legendary","legendary":"legendary",
  "богоподобная":"godlike","богоподобный":"godlike","godlike":"godlike","divine":"godlike"
 });
 const EQUIPMENT_ART_CLASS_FILES=Object.freeze({
  assassin:Object.freeze(["weapon","helmet","armor","gloves","belt","boots","ring","amulet"]),
  bishop:Object.freeze(["weapon","helmet","armor","gloves","belt","boots","ring","amulet","shield"]),
  destroyer:Object.freeze(["weapon","helmet","armor","gloves","belt","boots","ring","amulet","fists","mace","shield"]),
  duelist:Object.freeze(["weapon","helmet","armor","gloves","belt","boots","ring","amulet","sword","shield"]),
  dragonkin:Object.freeze(["weapon","helmet","armor","gloves","belt","boots","ring","amulet"]),
  elemental:Object.freeze(["weapon","helmet","armor","gloves","belt","boots","ring","amulet","wand","grimoire"]),
  shaman:Object.freeze(["weapon","helmet","armor","gloves","belt","boots","ring","amulet"])
 });
 const EQUIPMENT_ART_SLOT_KEYS=Object.freeze({
  weapon:"weapon",chest:"armor",armor:"armor",head:"helmet",helmet:"helmet",
  boots:"boots",boot:"boots",legs:"boots",hands:"gloves",gloves:"gloves",
  amulet:"amulet",accessory:"amulet",ring:"ring",belt:"belt"
 });
 const EQUIPMENT_ART_BRANCH_CLASSES=Object.freeze({
  bleed:"assassin",poison:"assassin",execution:"assassin",
  exorcism:"bishop",healing:"bishop",buffs:"bishop",
  fire_dragon:"dragonkin",ice_dragon:"dragonkin",black_dragon:"dragonkin",
  fists:"destroyer",greatsword:"destroyer",wand_shield:"destroyer",
  darkness:"elemental",water:"elemental",earth:"elemental",
  dual_swords:"duelist",sword_shield:"duelist",rapier:"duelist",
  spirits:"shaman",dark_gods:"shaman",nature:"shaman"
 });
 function equipmentArtPath(item,slot){
  if(!item||item.type!=="equipment")return "";
  const numericSlots=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"];
  const suppliedSlot=slot??item.slot;
  const rawSlot=Number.isInteger(suppliedSlot)?numericSlots[suppliedSlot]:String(suppliedSlot||"").toLowerCase();
  const slotKey=rawSlot==="legs"||rawSlot==="boot"?"boots":rawSlot==="accessory"?"amulet":rawSlot;
  const uniqueId=String(item.uniqueId||"");
  const branch=String(item.branchId||item.branch||"").toLowerCase();
  const rawClass=String(item.classId||uniqueId.split(".")[0]||"").toLowerCase();
  const classAliases={mage:"elemental",draconid:"dragonkin"};
  const classId=classAliases[rawClass]||rawClass||EQUIPMENT_ART_BRANCH_CLASSES[branch]||"";
  const allowed=EQUIPMENT_ART_CLASS_FILES[classId];
  const rarityValue=String(item.rarity||item.rarityKey||"").trim().toLowerCase();
  const rarityKey=EQUIPMENT_ART_RARITY[rarityValue]||"";
  if(!allowed||!rarityKey)return "";
  const label=[item.id,item.name,item.weaponType,item.armorType].filter(Boolean).join(" ").toLowerCase();
  let artKey=EQUIPMENT_ART_SLOT_KEYS[slotKey]||"";
  if(slotKey==="offhand"){
   if(item.offhandType==="shield"||/shield|щит/.test(label))artKey="shield";
   else if(item.offhandType==="weapon"){
    artKey=classId==="duelist"?"sword":classId==="destroyer"?"fists":"weapon";
   }else if(classId==="elemental"&&item.offhandType==="focus")artKey="grimoire";
   else if(classId==="destroyer"&&branch==="greatsword")artKey="mace";
   else artKey="weapon";
  }else if(slotKey==="weapon"){
   if(classId==="destroyer"&&(branch==="fists"||/fist|gauntlet|кастет|кулак/.test(label)))artKey="fists";
   else if(classId==="destroyer"&&(branch==="greatsword"||/mace|maul|hammer|булав|молот/.test(label)))artKey="mace";
   else if(classId==="duelist"&&(branch==="dual_swords"||branch==="sword_shield"))artKey="sword";
   else if(classId==="elemental"&&(String(item.weaponType||"").toLowerCase()==="wand"||/wand|жезл/.test(label)))artKey="wand";
   else if(classId==="elemental"&&/grimoire|tome|фолиант|магическ.*книг/.test(label))artKey="grimoire";
  }
  if(!artKey)return "";
  if(!allowed.includes(artKey)){
   if(artKey==="shield"&&slotKey==="offhand")return "";
   const standardKey=EQUIPMENT_ART_SLOT_KEYS[slotKey]||"";
   if(standardKey&&allowed.includes(standardKey))artKey=standardKey;
   else if(slotKey==="offhand"&&allowed.includes("weapon"))artKey="weapon";
   else return "";
  }
  return EQUIPMENT_ART_ROOT+classId+"/"+artKey+"_"+rarityKey+".png";
 }
 function relicIconHtml(item,slot,extraClass){
  const equipmentArt=equipmentArtPath(item,slot);
  if(equipmentArt)return '<img class="tb-relic-icon tb-equipment-item-art '+(extraClass||"")+'" src="'+equipmentArt+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/relics/rune.png&#39;">';
  const itemArt=customItemArtPath(item);
  if(itemArt)return '<img class="tb-relic-icon tb-custom-item-art '+(extraClass||"")+'" src="'+itemArt+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/relics/rune.png&#39;">';
  const custom=customRelicArtPath(item);
  if(custom)return '<img class="tb-relic-icon tb-custom-item-art '+(extraClass||"")+'" src="'+custom+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/relics/rune.png&#39;">';
  const parts=[item?.type,item?.id,item?.name,item?.slot,slot,item?.category,item?.kind].filter(Boolean).join(" ").toLowerCase().replace(/[_-]/g," ");
  const kitSlots={head:"equip_helm.png",helmet:"equip_helm.png",chest:"equip_chest.png",hands:"equip_gloves.png",gloves:"equip_gloves.png",weapon:"equip_weapon.png",offhand:"equip_shield.png",shield:"equip_shield.png",belt:"equip_belt.png",boots:"equip_boots.png",boot:"equip_boots.png",feet:"equip_boots.png",amulet:"equip_amulet.png",ring:"equip_ring.png"};
  const kitName=kitSlots[slot]||(parts.includes("shield")?"equip_shield.png":parts.includes("belt")||parts.includes("пояс")?"equip_belt.png":parts.includes("boot")||parts.includes("сапог")||parts.includes("обув")?"equip_boots.png":"");
  if(kitName&&(slot==="offhand"||slot==="shield"||slot==="belt"||slot==="boots"||slot==="boot"||slot==="feet"||parts.includes("shield")||parts.includes("belt")||parts.includes("пояс")||parts.includes("boot")||parts.includes("сапог")||parts.includes("обув")))return '<img class="tb-relic-icon tb-equipment-slot-art '+(extraClass||"")+'" src="./assets/ui/kit/'+kitName+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/relics/rune.png&#39;">';
  if(!item&&slot&&kitSlots[slot])return '<img class="tb-relic-icon tb-equipment-slot-art '+(extraClass||"")+'" src="./assets/ui/kit/'+kitSlots[slot]+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/relics/rune.png&#39;">';
  let crop="";
  if(slot==="hands"||parts.includes("glove")||parts.includes("перчат"))crop="tb-relic-glove";
  else if(slot==="amulet"||parts.includes("amulet")||parts.includes("амул"))crop="tb-relic-amulet";
  else if(parts.includes("bundle")||parts.includes("cache")||parts.includes("набор")||parts.includes("сундук"))crop="tb-relic-bundle";
  if(crop)return '<span class="tb-relic-icon tb-relic-atlas '+crop+' '+(extraClass||"")+'" aria-hidden="true"></span>';
  return '<img class="tb-relic-icon '+(extraClass||"")+'" src="./assets/relics/'+relicArtPath(item,slot)+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/relics/rune.png&#39;">';
 }
 function skillSpriteClass(skill){const value=String(skill?.damage_type||skill?.element||skill?.effect_template||skill?.name||"").toLowerCase();if(value.includes("fire")||value.includes("огн"))return "skill-fire";if(value.includes("ice")||value.includes("лед")||value.includes("лёд"))return "skill-ice";if(value.includes("poison")||value.includes("яд"))return "skill-poison";if(value.includes("physical")||value.includes("strike")||value.includes("удар"))return "skill-phys";return "skill-arcane";}
 function talentSpriteClass(effect){const key=String(effect||"").toLowerCase();if(key.includes("health")||key.includes("hp")||key.includes("здоров"))return "talent-hp";if(key.includes("crit")||key.includes("critical")||key.includes("крит"))return "talent-crit";if(key.includes("defense")||key.includes("armor")||key.includes("защит"))return "talent-def";if(key.includes("speed")||key.includes("evasion")||key.includes("ловк")||key.includes("скор"))return "talent-agi";return "talent-atk";}
 function achievementSpriteClass(achievement){
  const metric=String(achievement?.metric||achievement?.id||"").toLowerCase();
  if(metric.includes("lore")||metric.includes("read"))return "achievement-compass";
  if(metric.includes("boss")||metric.includes("kill")||metric.includes("enemy"))return "achievement-skull";
  if(metric.includes("health")||metric.includes("life")||metric.includes("rescue"))return "achievement-heart";
  if(metric.includes("defense")||metric.includes("block")||metric.includes("shield"))return "achievement-shield";
  if(metric.includes("stage")||metric.includes("clear")||metric.includes("floor")||metric.includes("season"))return "achievement-trophy";
  return "achievement-star";
 }
 function inventoryIconHtml(item,equipment){
  // Equipment uses its slot-aware renderer; consumables share the exact image wrapper and tier badges used in the shop.
  if(!equipment){const custom=customItemArtPath(item);if(custom)return customItemImageHtml(custom,"tb-bag-item-art-img",item);}
  return '<div class="tb-item-art-wrap">'+relicIconHtml(item,item?.slot,"tb-bag-item-art-img")+'</div>';
 }
 const classFallback={assassin:"Ас",bishop:"Еп",dragonkin:"Др",destroyer:"Ра",elemental:"Ма",duelist:"Ду",shaman:"Ша"};
 const tabGroups=[["ГЕРОЙ",[["stats","Характеристики"],["talents","Древо талантов"]]],["КОЛОДА",[["skills","Библиотека карт"]]],["КОЛЛЕКЦИЯ",[["gear","Снаряжение"],["stash","Общий стеш"],["merchant","Торговец картами"],["relics","Реликвии"]]],["РАЗВИТИЕ",[["craft","Крафт"],["paragon","Парагон"],["speedrun","Спидран"]]]];const tabs=tabGroups.flatMap(group=>group[1]);
 const SKILL_UPGRADE_LEVELS=Object.freeze({1:1,2:20,3:50});
 let pendingSkillUpgradeId=null;
 let invDetailOpen=false,deckFilter="all",deckSort="rarity",deckSelectedCard=null,deckView="deck";
 let deckSearchHero=null,deckQuery="",deckCost="all",deckEffect="all",deckBranch="all",deckAvailability="all";
 let engine=null,balance=null,skills=[],screen="characters",activityScreen=null,activeNavSection="map",profileTab="stats",statsOverlayOpen=false,shopTab="silver",lastRenderedScreen=null,lastRenderedProfileTab=null;
 let expeditionBattleStarting=false,trainingSession=null,trainingNeedsRender=false,trainingResumePortal=null,temporaryDisplayRender=false;
 let diagnosticLocalSaveFailed=false,diagnosticBootFailed=false,diagnosticLocalWriteObserved=false,diagnosticRecoveryBusy=false;
 // This is the sole active screen renderer. Retired legacy RPG overlays are never invoked.
 let renderedEncounter=null;
 // Safari's visual viewport shrinks independently of its layout viewport as
 // browser controls appear. A native modal in the top layer also escapes the
 // RPG/profile overflow and paint clips rather than extending below them.
 let itemViewportListening=false;
 function fitItemDetailViewport(){
  const modal=root.querySelector(".tb-item-detail-overlay");if(!modal)return;
  const vp=window.visualViewport;
  const h=Number(vp?.height??window.innerHeight),w=Number(vp?.width??window.innerWidth);
  if(Number.isFinite(h)&&h>0)modal.style.setProperty("--tb-item-vv-height",Math.floor(h)+"px");
  if(Number.isFinite(w)&&w>0)modal.style.setProperty("--tb-item-vv-width",Math.floor(w)+"px");
  modal.style.setProperty("--tb-item-vv-top",(Math.max(0,Number(vp?.offsetTop)||0))+"px");
  modal.style.setProperty("--tb-item-vv-left",(Math.max(0,Number(vp?.offsetLeft)||0))+"px");
 }
 function openItemDetailModal(modal,close){
  fitItemDetailViewport();
  if(!itemViewportListening){
   itemViewportListening=true;
   window.addEventListener("resize",fitItemDetailViewport,{passive:true});
   window.visualViewport?.addEventListener("resize",fitItemDetailViewport,{passive:true});
   window.visualViewport?.addEventListener("scroll",fitItemDetailViewport,{passive:true});
  }
  modal.addEventListener("cancel",event=>{event.preventDefault();close.click();});
  if(!modal.open&&typeof modal.showModal==="function"){try{modal.showModal();}catch(_){modal.setAttribute("open","");}}
  else if(!modal.open)modal.setAttribute("open","");
  // Retain a visible close control without moving the independent content.
  close.focus?.({preventScroll:true});
 }
 // Toasts are not part of the dock; their lower edge follows the actual
 // visible floating menu rather than assuming a fixed pixel height.
 function gameToastDockOffset(bottom,rect,visible){
  const y=Number(rect?.top),h=Number(rect?.height),w=Number(rect?.width),limit=Number(bottom);
  if(!visible||!Number.isFinite(y)||!Number.isFinite(limit)||h<=0||w<=0||y>=limit)return 0;
  return Math.max(0,Math.ceil(limit-y+12));
 }
 function positionGameToast(toast=root.querySelector(".tb-toast")){
  if(!toast||toast.closest(".tb-item-detail-overlay"))return;
  const dock=document.getElementById("tbGlobalBottomNav"),rect=dock?.getBoundingClientRect(),css=dock?window.getComputedStyle(dock):null,vp=window.visualViewport;
  const bottom=Math.max(Number(window.innerHeight)||0,(Number(vp?.height)||0)+(Number(vp?.offsetTop)||0));
  const visible=!!dock&&css?.display!=="none"&&css?.visibility!=="hidden"&&Number(css?.opacity??1)>0;
  toast.style.setProperty("--tb-toast-dock-bottom",gameToastDockOffset(bottom,rect,visible)+"px");
 }
 let toastViewportListening=false;
 function syncGameToast(){
  if(!toastMessage)return;
  const host=root.querySelector(".tb-item-detail-overlay[open]")||root.querySelector(".tb-v2");if(!host)return;
  let toast=root.querySelector(".tb-toast");if(!toast){toast=document.createElement("div");toast.className="tb-toast";toast.setAttribute("role","status");toast.setAttribute("aria-live","polite");}
  if(toast.parentElement!==host)host.appendChild(toast);
  if(toast.textContent!==toastMessage)toast.textContent=toastMessage;toast.classList.add("show");positionGameToast(toast);
  if(!toastViewportListening){
   toastViewportListening=true;
   const refresh=()=>positionGameToast();
   window.addEventListener("resize",refresh,{passive:true});window.visualViewport?.addEventListener("resize",refresh,{passive:true});window.visualViewport?.addEventListener("scroll",refresh,{passive:true});
  }
 }
 function renderView(){
  if(!engine)return;
  const statsOpen=false; /* character tabs share one screen with the bottom navigation visible */
  document.documentElement.classList.toggle("tb-stats-open",statsOpen);
  document.body.classList.toggle("tb-stats-open",statsOpen);
  document.documentElement.classList.remove("tb-shop-open");
  document.body.classList.remove("tb-shop-open");
  const isBattle=screen==="battle"&&!!battle;
  document.body.classList.toggle("tb-battle-lock",isBattle);
  document.documentElement.classList.toggle("tb-battle-lock",isBattle);
  const markup=screen==="characters"?characterList():screen==="map"?mapScreen():screen==="profile"?profileScreen():isBattle?battleScreen():screen==="death"?deathScreen():characterList();
  const finalMarkup=activityScreen?activityScreenMarkup():markup;
  // Keep the mounted mesh and its animation clock during this encounter.
  const oldHero=isBattle&&battle===renderedEncounter?root.querySelector(".new-hero-stage"):null;
  renderedEncounter=isBattle?battle:null;
  // Release the previous top-layer dialog before replacing its DOM. The new
  // item content and the independent scroll position have already been read.
  const priorItemDialog=root.querySelector("dialog.tb-item-detail-overlay[open]");if(priorItemDialog?.close){try{priorItemDialog.close();}catch(_){}}
  root.innerHTML='<div class="tb-v2" data-screen="'+esc(screen)+'">'+finalMarkup+'</div>';
  // Keep the genuine modal outside animated/scrolling profile panels. A
  // transformed tab-content ancestor becomes the containing block for fixed
  // descendants (notably after scrolling to a bag item on mobile Safari).
  // Keep it inside the screen/root for the existing delegated item handlers.
  if(screen==="profile"){
   const mounted=root.querySelector(".tb-v2"),itemOverlay=mounted?.querySelector(".tb-item-detail-overlay");
   if(itemOverlay&&itemOverlay.parentElement!==mounted)mounted.appendChild(itemOverlay);
   // The dialog shell and close toolbar must not scroll with the contents.
   // Keep the existing real controls, attributes and delegated root events.
   const itemSheet=itemOverlay?.querySelector(".tb-item-detail-sheet"),close=itemSheet?.querySelector(":scope > .tb-item-detail-close");
   if(itemSheet&&close){
    const toolbar=document.createElement("div"),caption=document.createElement("b"),scroll=document.createElement("div");
    toolbar.className="tb-item-detail-toolbar";caption.textContent="ПРЕДМЕТ";close.setAttribute("aria-label","Закрыть сведения о предмете");
    toolbar.append(caption,close);scroll.className="tb-item-detail-scroll";scroll.tabIndex=0;
    scroll.setAttribute("aria-label","Сведения и управление предметом");
    while(itemSheet.firstChild)scroll.appendChild(itemSheet.firstChild);
    itemSheet.append(toolbar,scroll);
    openItemDetailModal(itemOverlay,close);
   }
  }
  const globalRefinementHistory=root.querySelector('[data-refinement-history="global"]');globalRefinementHistory?.addEventListener("toggle",()=>{if(globalRefinementHistory.isConnected)refinementHistoryOpen=globalRefinementHistory.open;});
  if(oldHero){
   const fresh=root.querySelector(".new-hero-stage");
   if(fresh&&oldHero.dataset.heroClass===fresh.dataset.heroClass&&oldHero.querySelector("img")?.src===fresh.querySelector("img")?.src){
    const bars=fresh.querySelector(".tb-arena-hero-bars");
    if(bars)oldHero.querySelector(".tb-arena-hero-bars")?.replaceWith(bars);
    // The full-body hero node keeps its animation clock; refresh its live status HUD too.
    const statuses=fresh.querySelector(".tb-hero-combat-statuses"),oldStatuses=oldHero.querySelector(".tb-hero-combat-statuses");
    if(statuses&&oldStatuses)oldStatuses.replaceWith(statuses);else if(statuses)oldHero.appendChild(statuses);else oldStatuses?.remove();
    fresh.replaceWith(oldHero);
   }
  }
  try{window.TowerboundArena?.mount(root.querySelector(".new-battle-middle"),renderedEncounter)}catch(error){console.warn("Skipped arena backdrop",error)}
  requestAnimationFrame(enforceReadableText);
  if(screen==="profile"&&profileTab==="talents")setTimeout(drawTierLinks,0);
  root.querySelectorAll(".tb-map-node").forEach(node=>{if(Number(node.dataset.stage)===selectedStage)node.classList.add("selected");});
  ensureBottomNav();
  syncGameToast();
  if(isBattle){const arena=root.querySelector(".new-battle-wrap");if(arena)applyArenaBackground(arena,battle.stage);}
  syncCardChoiceDialog();
 }
function enforceReadableText(){
  const host=root.querySelector(".tb-v2");if(!host)return;
  host.querySelectorAll("small,p,span,b,em,li,button,strong,dd,dt,label,time").forEach(el=>{
    if(el.closest("#tbGlobalBottomNav,.tb-bottom-nav,.tb-create-path-badge,.tb-tn-card-copy ul,.tb-home-stat-row,.tb-home-profile-copy,.tb-sheet-tabs,.new-hand-row")||el.children.length>2)return;
    const text=(el.textContent||"").trim();if(text.length<3)return;
    const cs=getComputedStyle(el);if(cs.display==="none"||cs.visibility==="hidden")return;
    const size=parseFloat(cs.fontSize)||0;
    const floor=el.tagName==="P"?11:(el.tagName==="SMALL"||el.tagName==="EM"?9.6:9.8);
    if(size>0&&size<floor){el.style.setProperty("font-size",floor+"px","important");if(el.tagName==="P"&&parseFloat(cs.lineHeight)<15)el.style.setProperty("line-height","1.45","important");}
  });
}
 function render(){try{if(document.body?.dataset)document.body.dataset.tbCardAppearance=engine?.activeCardAppearance?.()||"classic";if(render.audioScreen!==screen){render.audioScreen=screen;try{syncMusic();}catch(_){}}syncCombatAnimationGeneration();const result=renderWithScrollSave();try{window.TowerboundVisual210Cards?.sync(screen==="battle"?battle:null,battle?.cardBlock);}catch(_){}refreshStatusTooltip();requestAnimationFrame(flushCombatAnimations);return result;}catch(error){window.TowerboundErrorJournal?.record("UI_RENDER_FAILED",{screen,error});throw error;}}
 function renderWithScrollSave(){
  document.getElementById("tbTactics")?.close?.();
  const oldScreen=screen,oldTab=profileTab,host=root.querySelector(".tb-v2"),scrollTop=host?.scrollTop||0,pageX=window.scrollX||0,pageY=window.scrollY||0;
  const oldItem=host?.querySelector(".tb-item-detail-overlay"),oldItemScroll=oldItem?.querySelector(".tb-item-detail-scroll");
  const itemScroll=oldItemScroll?{id:oldItem.dataset.itemModalId,top:oldItemScroll.scrollTop}:null;
  const nestedScroll=[];
  if(host)host.querySelectorAll("*").forEach(el=>{
   if(el===oldItemScroll)return;
   if(el.scrollHeight<=el.clientHeight+4)return;
   if(!/(auto|scroll)/.test(window.getComputedStyle(el).overflowY))return;
   const path=[];let node=el;
   while(node&&node!==host){const parent=node.parentElement;if(!parent)break;path.unshift(Array.prototype.indexOf.call(parent.children,node));node=parent;}
   if(node===host)nestedScroll.push({path,top:el.scrollTop,left:el.scrollLeft});
  });
  const sameView=oldScreen===screen&&oldTab===profileTab;
  const restore=()=>{
   if(!sameView||oldScreen!==screen||oldTab!==profileTab)return;
   const next=root.querySelector(".tb-v2");if(!next)return;
   next.scrollTop=scrollTop;
   nestedScroll.forEach(saved=>{
    let target=next;
    for(const index of saved.path)target=target?.children?.[index];
    if(target){target.scrollTop=saved.top;target.scrollLeft=saved.left;}
   });
   const nextItem=next.querySelector(".tb-item-detail-overlay");
   if(itemScroll&&nextItem?.dataset.itemModalId===itemScroll.id){const content=nextItem.querySelector(".tb-item-detail-scroll");if(content)content.scrollTop=itemScroll.top;}
   if(screen!=="battle")window.scrollTo(pageX,pageY);
  };
  renderView();
  if(sameView){requestAnimationFrame(()=>{restore();requestAnimationFrame(restore);});}
  else{
   const resetPage=()=>{const next=root.querySelector(".tb-v2");if(next)next.scrollTop=0;window.scrollTo(0,0);};
   requestAnimationFrame(()=>{resetPage();requestAnimationFrame(resetPage);});
  }
 }


 function ensureBottomNav(){
  const host=root.querySelector(".tb-v2");if(!host)return;
  const expeditionOpen=!!document.querySelector(".tb-expedition-overlay");
  document.body.classList.toggle("tb-expedition-map-open",expeditionOpen);
  let nav=document.getElementById("tbGlobalBottomNav");
  if(!live()||host.dataset.screen==="battle"||["characters","death","battle"].includes(screen)){nav?.remove();return;}
  if(!nav){
   nav=document.createElement("nav");nav.id="tbGlobalBottomNav";nav.className="tb-bottom-nav";nav.setAttribute("aria-label","Основная навигация");
   nav.addEventListener("click",event=>{
    const button=event.target.closest("[data-action]");if(!button)return;
    const action=button.dataset.action;activeNavSection=button.dataset.navTab||activeNavSection;
    const progressionOverlay=document.getElementById("tbProgressionOverlay");if(progressionOverlay)progressionOverlay.hidden=true;
    document.getElementById("socPanel")?.remove();root.querySelector(".tb-shop-overlay")?.remove();
    document.documentElement.classList.remove("tb-shop-open");document.body.classList.remove("tb-shop-open");
    nav.querySelectorAll("[data-nav-tab]").forEach(item=>{const on=item===button;item.classList.toggle("active",on);item.setAttribute("aria-current",on?"page":"false");});
    const proxy=document.createElement("button");proxy.type="button";proxy.hidden=true;proxy.dataset.action=action;root.appendChild(proxy);proxy.click();proxy.remove();
   });
  }
  if(nav.parentElement!==document.body)document.body.appendChild(nav);
  nav.style.setProperty("display",expeditionOpen?"none":"","important");
  nav.innerHTML='<button type="button" data-action="bottom-map" data-nav-tab="map" aria-label="Карта"><span aria-hidden="true"></span><small>КАРТА</small></button><button type="button" data-action="bottom-profile" data-nav-tab="profile" aria-label="Персонаж"><span aria-hidden="true"></span><small>ПЕРСОНАЖ</small></button><button type="button" data-action="bottom-progress" data-nav-tab="progress" aria-label="Прогресс"><span aria-hidden="true"></span><small>ПРОГРЕСС</small></button><button type="button" data-action="bottom-community" data-nav-tab="community" aria-label="Сообщество"><span aria-hidden="true"></span><small>СООБЩЕСТВО</small></button><button type="button" data-action="bottom-shop" data-nav-tab="shop" aria-label="Магазин"><span aria-hidden="true"></span><small>МАГАЗИН</small></button><button type="button" data-action="bottom-account" data-nav-tab="account" aria-label="Настройки" title="НАСТРОЙКИ · АККАУНТ"><span aria-hidden="true"></span><small>НАСТРОЙКИ</small></button>';
  nav.querySelectorAll("[data-nav-tab]").forEach(button=>{const on=button.dataset.navTab===activeNavSection;button.classList.toggle("active",on);button.setAttribute("aria-current",on?"page":"false");});
 }
 function applyRelicCombatPassives(c){
  if(!battle||!c?.run?.stage)return;
  const stage=c.run.stage;
  for(const field of ["relicAttackBonus","relicBlockBonus","relicSpellPower","relicBranchSynergyBonus"])battle[field]=Math.max(0,Number(stage[field])||0);
 }
 function applyRelicOpening(c){
  const stage=c?.run?.stage;if(!battle||!stage||!battle.enemies?.length)return;
  applyRelicCombatPassives(c);
  if(stage.relicOpeningApplied)return;
  stage.relicOpeningApplied=true;
  battle.firstAttackDouble=Number(stage.relicFirstAttackMultiplier)>1&&!stage.relicFirstAttackConsumed;
  battle.cardBlock=(Number(battle.cardBlock)||0)+Math.max(0,Number(stage.relicStartingBlock)||0);
  battle.relicStartingDraw=0;drawCards(Math.max(0,Number(stage.relicStartingDraw)||0));
  const weak=Math.max(0,Number(stage.relicStartWeak)||0),damage=Math.max(0,Number(stage.relicStartDamage)||0);
  battle.actionDamageLedger={};
  for(const enemy of [...battle.enemies]){
   if(!battle||c.run.playerHp<=0)break;
   if(!enemy.alive||enemy.hp<=0)continue;
   if(weak)trackStatusValue(enemy,"weak",(Number(enemy.weak)||0)+weak,"Реликвия · морозная печать");
   // Guild score is defined by three submitted cards. Never give free score/kill outside those cards.
   if(damage&&!battle.guildRaid)applyTargetDamage(enemy,damage,"physical",{fx:"dot-bleed"});
  }
  if(!battle)return;
  battle.actionDamageLedger={};
  if(c.run.playerHp<=0){endFromDamage();return;}
  if(unrecordedDefeatedEnemies(c).length){finishCurrentEnemy();return;}
  planEnemyIntents();
 }
 function loadBattleEnemy(index){
  const c=live(),stage=c.run.stage;
  if(!battle.enemies){battle.arcaneHuntDiscount=engine.getRunModifierPlan(c.id).activeIds.includes("arcane_hunt")?1:0;battle.enemies=stage.mobs.map((mob,i)=>{const stats=engine.getEnemyStats(c.id,battle.stage,mob),hp=Math.max(1,Math.round(stats.hp*(window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.enemyHpMultiplier(balance,mob):1)));const enemy={...mob,index:i,id:"enemy-"+i,hp,maxHp:hp,alive:true,maxPhases:4,shield:0,turnsTaken:0,poison:0,bleed:0,burn:0,weak:0,vulnerable:0};if(mob.mechanic==="shield")trackStatusValue(enemy,"shield",Math.round(hp*balance.elite_mechanics.shield.absorb_fraction),statusSourceName(enemy)+" · начальный барьер");if(stage.autoReplay&&stage.killedIndices?.includes(i)){enemy.hp=0;enemy.alive=false;enemy.dead=true;}return enemy;});index=stage.targetIndex??0;}
  window.TowerboundTactics?.projectLinkedDeaths?.(stage,battle.enemies);
  if(index===undefined||index===null||!battle.enemies[index]?.alive)index=battle.enemies.findIndex(enemy=>enemy.alive&&enemy.hp>0);
  if(index<0)return;
  engine.selectTarget(c.id,index);battle.targetIndex=index;battle.enemy=battle.enemies[index];battle.enemyStats=engine.getEnemyStats(c.id,battle.stage,battle.enemy);battle.enemyMax=battle.enemy.maxHp;battle.enemyHp=battle.enemy.hp;battle.shield=battle.enemy.shield||0;battle.bossPhase=battle.enemy.type==="boss"?updateBossPhase(battle.enemy):0;planEnemyIntents();
 }
 function planTargetDamage(target,rawDamage,damageType,state,options={}){
  let multiplier=engine.damageTypeMultiplier(target,damageType||"physical");
  if(target.role==="tank"&&target.alive)multiplier*=1-balance.mobs.roles.tank.damage_reduction;
  multiplier*=window.TowerboundTactics?.damageTakenMultiplier(target,state.enemies)??1;
  // firstHitMultiplier consumes mirrorRound. It may only touch a detached target.
  const mirrorProbe={...target};
  multiplier*=window.TowerboundTactics?.firstHitMultiplier(mirrorProbe,state.round||1,!!state.actionIsPrimaryHit)??1;
  if(Number(target.vulnerable)>0)multiplier*=1.5;
  let damage=Math.max(0,Math.round(rawDamage*multiplier));
  const used=Number(state.actionDamageLedger?.[target.index])||0;
  if(target.type==="boss")damage=engine.capBossDamage(target,damage,used,options.ultimate?"ultimate":undefined);
  let shield=target.shield,plate=bossPlateState(target),armorPartDamage=0;
  if(shield>0){const absorbed=Math.min(shield,damage);
   if(plate){armorPartDamage=Math.max(0,absorbed-Math.max(0,shield-plate.armorPartHp));plate.armorPartHp=Math.max(0,plate.armorPartHp-armorPartDamage);plate.armorPartBroken=plate.armorPartHp===0;}
   shield-=absorbed;damage-=absorbed;
  }
  const dealt=Math.min(target.hp,damage),hp=Math.max(0,target.hp-damage);
  return{damage,dealt,multiplier,used,hp,shield,mirrorRound:mirrorProbe.mirrorRound,...(plate||{}),armorPartDamage};
 }
 // The plate is a tagged subset of the existing shield, not another target or HP pool.
 function bonePlateEligible(target,state){
  return target?.type==="boss"&&!state?.dailyBoss&&!state?.guildRaid&&!state?.towerFloor&&bossArchetypeForStage(state?.stage,target).id==="bone-colossus";
 }
 function bossPlateState(target){
  if(target?.type!=="boss"||!(Number(target.armorPartMax)>0))return null;
  const max=Math.min(Math.max(8,Math.round(Number(target.maxHp)*.12)),Math.max(0,Number(target.armorPartMax)||0));
  const hp=target.armorPartBroken?0:Math.min(max,Math.max(0,Number(target.shield)||0),Math.max(0,Number(target.armorPartHp)||0));
  return {armorPartMax:max,armorPartHp:hp,armorPartBroken:hp===0};
 }
 function tagPhasePlate(target,state,previous,phase,amount){
  if(previous<2&&phase>=2&&bonePlateEligible(target,state)&&target.armorPartMax==null){
   Object.assign(target,{armorPartMax:amount,armorPartHp:amount,armorPartBroken:false});
  }
 }
 function restorePhaseBarrier(target,state,previous,phase){
  const amount=Math.max(8,Math.round(target.maxHp*.12));
  target.shield=Math.max(0,Number(target.shield)||0)+amount;
  tagPhasePlate(target,state,previous,phase,amount);
 }
 function bossGuardAmount(target){return Math.max(1,Math.round(target.maxHp*.1*(bossPlateState(target)?.armorPartBroken ? .5 : 1)));}
 function applyTargetDamage(target,rawDamage,damageType,options){
  options=options||{};const shieldBefore=Math.max(0,Number(target.shield)||0),c=live(),result=planTargetDamage(target,rawDamage,damageType,battle,options),{damage,dealt,multiplier,used}=result;
  if(target.mirrorRound!==result.mirrorRound)target.mirrorRound=result.mirrorRound;
  if(target.shield!==result.shield)target.shield=result.shield;
  if(result.armorPartMax){const brokenNow=result.armorPartBroken&&!target.armorPartBroken;Object.assign(target,{armorPartMax:result.armorPartMax,armorPartHp:result.armorPartHp,armorPartBroken:result.armorPartBroken});if(brokenNow){logCombatEvent("Костяной нагрудник разрушен · следующие щиты защиты вдвое слабее","#e0cba7");showFloatingText(target,"БРОНЯ РАЗРУШЕНА","#e0cba7");}}
  target.hp=result.hp;if(dealt>0&&battle.guildRaid&&guildRaid)guildRaid.damage=Math.max(0,Number(guildRaid.damage)||0)+dealt;
  if(target.type==="boss"){battle.actionDamageLedger=battle.actionDamageLedger||{};battle.actionDamageLedger[target.index]=used+dealt;if(dealt>0)battle.bossBreak=(Number(battle.bossBreak)||0)+dealt;}
  if(dealt>0)engine.applyVampirism(c.id,dealt);
  const reflectRate=Number(target.reflectTurns)>0 ? 0.25 : (target.champion&&target.mechanic==="reflect" ? 0.15 : 0);
  if(dealt>0&&reflectRate>0){const reflected=Math.max(1,Math.round(dealt*reflectRate));damagePlayerHp(c,reflected);showPlayerDamageFlash();if(Number(target.reflectTurns)>0)target.reflectTurns=0;showFloatingText("player","-"+reflected,"#ff7b82");logCombatEvent("ОТРАЖЕНИЕ · "+reflected+" урона","#ff7b82");}
  if(dealt>0)try{
   if(typeof playSfx==="function"){playSfx(options.visualType||damageType||"physical");if(battle.animCrit)playSfx("crit");}
   window.TowerboundArena?.burst(combatActorElement(target),dealt,options.visualType||damageType,target.hp<=0,battle.fastBattle);
  }catch(error){console.warn("Skipped damage light",error)}
  if(target.index===battle.targetIndex){battle.enemyHp=target.hp;battle.shield=target.shield||0;}
  if(target.type==="boss")updateBossPhase(target);
  if(dealt>0)queueHitAnimation(target,options.visualType||damageType||"physical",options.fx);
  else if(shieldBefore>Number(result.shield||0)){if(battle)battle.animCrit=false;try{if(typeof playSfx==="function")playSfx("block");const el=combatActorElement(target);window.TowerboundAnim?.blockFx(el?.getBoundingClientRect(),battle.fastBattle);enqueueCombatPose(target,"block",{identity:animationEnemyId(target),role:target.role,type:target.type});}catch(_){}}
  return{damage,dealt,multiplier,absorbed:Math.max(0,shieldBefore-(Number(result.shield)||0)),killed:target.hp<=0,armorPartDamage:result.armorPartDamage,armorPartBroken:result.armorPartBroken};
 }
 function showEchoOfPastScreen(character,stage){
  const floor=Math.max(1,Number(stage)||0),entry=balance?.lore?.entries?.find(item=>Number(item.unlock_stage)===floor);if(!character||!entry||document.querySelector(".tb-echo-past-overlay"))return false;
  const overlay=document.createElement("div");overlay.className="tb-echo-past-overlay";overlay.dataset.stage=String(floor);overlay.setAttribute("role","presentation");
  const boss=String(character.run?.pendingEchoBossName||"Страж Башни"),bodyText="Этап "+floor+". Ты победил "+boss+". "+entry.text;
  overlay.innerHTML='<section class="tb-echo-past-card" role="dialog" aria-modal="true" aria-labelledby="tbEchoPastTitle"><div class="tb-echo-past-kicker">TOWERBOUND · ХРОНИКИ БАШНИ</div><div class="tb-echo-past-mark" aria-hidden="true">✧</div><h2 id="tbEchoPastTitle">ЭХО ПРОШЛОГО</h2><div class="tb-echo-past-stage">ЭТАП '+floor+' · '+esc(entry.title)+'</div><div class="tb-echo-past-divider"></div><p>'+esc(bodyText)+'</p><div class="tb-echo-past-reward">✦ НАГРАДА ЗА ПРОЧТЕНИЕ <b>+100 СЕРЕБРА</b></div><button type="button" data-echo-read="1">ПРОЧИТАТЬ И ЗАБРАТЬ НАГРАДУ</button></section>';
  document.body.appendChild(overlay);overlay.querySelector("[data-echo-read]")?.addEventListener("click",()=>{const c=live();if(!c)return;const lore=balance.lore.entries.find(item=>Number(item.unlock_stage)===floor);if(!lore)return;try{let xp=0;if(!(c.loreRead||[]).includes(lore.id)){const result=engine.readLore(c.id,lore.id);xp=Number(result.xp)||0;}c.echoSilverClaimed=Array.isArray(c.echoSilverClaimed)?c.echoSilverClaimed:[];if(!c.echoSilverClaimed.includes(lore.id)){c.silver=(Number(c.silver)||0)+100;c.echoSilverClaimed.push(lore.id);}c.run.pendingEchoStage=null;c.run.pendingEchoBossName=null;overlay.remove();save();render();window.TowerboundRewardFlow?.pump();notify("Эхо прочитано · +100 серебра"+(xp?" · +"+xp+" опыта":""));}catch(error){notify(error.message);}});
  return true;
 }

 function skipFloorsPowerPlan(character){
  const currentPower=Math.max(0,Number(engine.combatPower(character))||0),adjustedPower=Math.floor(currentPower*.9);
  // Calibrated to the requested progression examples: 8,000 BP ≈ floor 65; 7,200 BP ≈ floor 56.
  const stageFromPower=value=>Math.max(1,Math.min(balance.map.total_stages,Math.floor(65+(Number(value)-8000)*9/800)));
  const powerStageBeforeMargin=stageFromPower(currentPower),powerStage=stageFromPower(adjustedPower);
  const highest=Math.max(0,Number(character.progress?.highestEver)||0),bossEvery=Math.max(1,Number(balance.map?.boss_every)||10);
  const fallbackStage=Math.max(1,Math.floor((highest+1)/bossEvery)*bossEvery-(bossEvery-1));
  const cappedByRecord=powerStageBeforeMargin>highest;
  const targetStage=cappedByRecord?fallbackStage:Math.max(1,Math.min(powerStage,highest+1));
  return{currentPower,adjustedPower,powerStageBeforeMargin,powerStage,highest,fallbackStage,targetStage,cappedByRecord};
 }
 function showSkipFloorsModal(){
  const c=live();if(!c)return;if(c.run?.pendingRelicChoices?.length&&showPendingBossRelicOffer(c))return;
  /* A saved in-progress floor can be abandoned only after the player confirms the skip below. */
  if((Number(c.progress?.highestEver)||0)<10){notify("Сначала пройди первого босса на 10-м этаже");return;}
  const plan=skipFloorsPowerPlan(c),overlay=document.createElement("div");
  overlay.className="tb-skip-floors-overlay";
  overlay.innerHTML='<section class="tb-skip-floors-modal" role="dialog" aria-modal="true" aria-labelledby="tbSkipFloorsTitle"><div class="tb-eyebrow">TOWERBOUND · УСКОРЕННОЕ ВОСХОЖДЕНИЕ</div><h2 id="tbSkipFloorsTitle">Пропуск этажей</h2><p class="tb-skip-floors-intro">Сначала определяем этаж по полной боевой мощи, затем применяем запас −10%. Если полная мощь выше твоего рекорда, стартуем с начала предыдущего десятиэтажного отрезка. Подтверждение завершит текущий незаконченный забег и начнёт новый с рассчитанного этажа.</p><div class="tb-skip-floors-stats"><div><small>ТВОЯ МОЩЬ</small><b>'+plan.currentPower.toLocaleString("ru-RU")+'</b></div><div><small>С УЧЁТОМ −10%</small><b>'+plan.adjustedPower.toLocaleString("ru-RU")+'</b></div><div><small>РЕКОРД БАШНИ</small><b>'+plan.highest+'/250</b></div><div><small>ЭТАЖ БЕЗ ЗАПАСА</small><b>'+plan.powerStageBeforeMargin+'</b></div><div><small>ЭТАЖ ПО МОЩИ −10%</small><b>'+plan.powerStage+'</b></div></div>'+(plan.cappedByRecord?'<div class="tb-skip-floors-reason"><b>Мощи хватает выше рекорда</b><span>Чтобы не перескакивать непройденный босс-рубеж, вход будет с начала последнего открытого десятиэтажного отрезка.</span></div>':'<div class="tb-skip-floors-reason"><b>Этаж рассчитан по твоей мощи</b><span>Расчётный этаж находится в пределах уже открытого прогресса.</span></div>')+'<div class="tb-skip-floors-target"><small>ТЫ НАЧНЁШЬ С ЭТАЖА</small><strong>'+plan.targetStage+'</strong><span>из 250</span></div><div class="tb-skip-floors-actions"><button type="button" data-skip-floors-close>ОТМЕНА</button><button type="button" class="tb-primary" data-skip-floors-confirm>НАЧАТЬ С '+plan.targetStage+' ЭТАЖА</button></div></section>';
  document.body.appendChild(overlay);
  const close=()=>overlay.remove();
  overlay.addEventListener("click",event=>{
   if(event.target===overlay||event.target.closest("[data-skip-floors-close]")){close();return;}
   if(event.target.closest("[data-skip-floors-confirm]")){
    const current=live();if(!current){close();return;}if(current.run?.pendingRelicChoices?.length&&showPendingBossRelicOffer(current)){close();return;}
    const latest=skipFloorsPowerPlan(current);
    try{
     clearPendingTurnTimer();
     if(battle)battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;
     battle=null;
     if(current.run?.stage)current.run.stage=null;
     engine.voluntaryRestart(current.id);
     current.progress.currentStage=latest.targetStage;
     current.run.playerHp=engine.maxHp(current);
     current.run.dailyChallengeActive=false;current.run.dailyChallengeDate=null;current.run.dailyChallengeSeed=null;
     current.run.pendingTrial=null;current.run.pendingChampion=null;
     selectedStage=latest.targetStage;towerMapOpen=false;screen="map";battle=null;postBattleSummary=null;
     close();save();ensureCardDeck(current);syncEquipmentCards(current);beginStage();
     if(battle)notify("Пропуск выполнен · старт с этажа "+latest.targetStage);
    }catch(error){close();notify(error.message||"Не удалось выполнить пропуск этажей");}
   }
  });
 }

 function resetTowerFloors(){
  const c=live();if(!c)return;if(c.run?.pendingRelicChoices?.length&&showPendingBossRelicOffer(c))return;
  const best=Math.max(0,Number(c.progress?.highestEver)||0);
  const message="Начать Башню заново с 1-го этажа?\n\nТекущий забег и боевая колода будут сброшены. Твои сохранённые сборки в разделе Персонаж → Колода останутся. Перед новым боем нужно будет назначить одну из них для забега.\n\nУровень, опыт персонажа, таланты, экипировка, инвентарь и открытые карты сохранятся. Здоровье восстановится до 100%. Исторический рекорд этажей ("+best+") останется.";
  if(!window.confirm(message))return;
  try{
   clearPendingTurnTimer();
   if(battle)battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;
   battle=null;postBattleSummary=null;towerMapOpen=false;pendingSkipStage=null;
   c.run=c.run||{};c.run.stage=null;
   engine.voluntaryRestart(c.id);
   c.progress.currentStage=1;
   c.run.active=false;c.run.stage=null;c.run.experience=0;c.run.foundItemIds=[];
   c.run.snapshot=null;c.run.starterCardChoices=[];c.run.runModifierId=null;c.run.offeredModifierIds=null;
   c.run.pendingRelicChoices=null;c.run.pendingRelicOffer=null;c.run.healingPenaltyFrom=0;c.run.healingPenaltyUntil=0;
   c.run.checkpointHeals=0;c.run.campStopsUsed=[];c.run.speed2=false;
   c.run.dailyChallengeActive=false;c.run.dailyChallengeDate=null;c.run.dailyChallengeSeed=null;
   c.run.pendingTrial=null;c.run.pendingChampion=null;c.run.pendingEchoStage=null;c.run.pendingEchoBossName=null;
   c.run.mapEvents={};c.run.completedMapEvents=[];
   c.deck=[];c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=0;
   c.pendingCardReward=null;c.pendingCardRewardOffer=null;c.currentEnergy=Number(c.energy)||3;
   c.run.playerHp=engine.maxHp(c);
   selectedStage=1;screen="map";
   save();render();
  }catch(error){notify(error.message||"Не удалось сбросить этажи");}
 }

 const pendingLevelNotices=new Map(),pendingRewardReturn=new Map();
 function queueLevelUpNotice(level,points,hero=live(),before=Number(level)-1){
  if(!hero?.id)return;
  const previous=pendingLevelNotices.get(hero.id);
  pendingLevelNotices.set(hero.id,{level:Math.max(Number(level)||0,previous?.level||0),points:(previous?.points||0)+Math.max(0,Number(points)||0),milestones:[...new Set([...(previous?.milestones||[]),...Object.entries({2:"Открыты оружие, нагрудник и вторая рука",4:"Открыты шлем, сапоги и перчатки",5:"Открыта специализация",7:"Открыто Древо талантов",8:"Открыты кольцо, амулет и пояс"}).filter(([n])=>Number(before)<Number(n)&&Number(level)>=Number(n)).map(([,label])=>label)])]});
 }
 function flushLevelUpNotice(c){
  const notice=pendingLevelNotices.get(c?.id);if(!notice)return false;
  pendingLevelNotices.delete(c.id);
  showLevelUpModal(notice.level,notice.points,notice.milestones);
  return true;
 }
 function pumpRewardFlow(c=live()){
  if(!c||battle||screen!=="map")return false;
  if(document.querySelector(".tb-victory-overlay,.card-reward-overlay,.tb-relic-reward-overlay,.tb-relic-acquired-overlay,.tb-ancient-awakening-overlay,.tb-echo-past-overlay,.tb-map-event-overlay,.tb-level-up-overlay,.tb-polish-backdrop,.tb-lira-pop:not([aria-hidden=true]),.tb-starter-deck-overlay,#socPanel,#tbProgressionOverlay:not([hidden])"))return true;
  if(c.pendingCardReward?.length){showCardRewardScreen(c.pendingCardReward);return true;}
  if(c.run?.bonusReward?.choices?.length){showBonusRewardOverlay();return true;}
  if(c.run?.pendingRelicChoices?.length&&showPendingBossRelicOffer(c))return true;
  if(Number(c.run?.pendingEchoStage)>0&&showEchoOfPastScreen(c,c.run.pendingEchoStage))return true;
  flushLevelUpNotice(c);
  const after=pendingRewardReturn.get(c.id);if(after){pendingRewardReturn.delete(c.id);after();return true;}
  return false;
 }
 function showLevelUpModal(level,points,milestones=[]){
  // The actual level and talent points are already saved; this is only feedback.
  // Don't halt a turn and don't require a separate confirmation per enemy.
  notify("Уровень "+level+" · "+(points>0?"+"+points+" очк. талантов": "характеристики выросли")+(milestones.length?" · "+milestones.join(" · "):""));
  try{window.TowerboundGameAudio?.play("level");}catch(_){}
 }
function trialObjectiveOptions(){return[{id:"swift",label:"Быстрая победа",description:"Победи обоих противников не позднее 6-го раунда."},{id:"potionless",label:"Без зелий",description:"Заверши испытание, не используя лечебные зелья."},{id:"vitality",label:"Несломленный",description:"Заверши бой, сохранив не менее 50% здоровья."}];}
function buildTrialRewardChoices(c,stage){const choices=[],cards=Object.values(CARD_DATABASE||{}).filter(card=>card&&card.rarity==="rare"&&cardIsOpen(card,c)&&(!card.classId||card.classId===c.classId)&&(!card.class_id||card.class_id===c.classId));const card=cards.length?cards[Math.floor(gameRandom()*cards.length)]:null;const relics=Object.values(engine.RELICS_DATABASE||{}).filter(relic=>!(c.relics||[]).includes(relic.id)&&engine.relicEligible(relic,c));const relic=relics.length?relics[Math.floor(gameRandom()*relics.length)]:null;choices.push({id:"silver",name:"Кошель испытателя",description:"Получить серебро сразу",amount:120+Math.min(500,stage*4)});if(card)choices.push({id:"card",name:card.name||"Редкая карта",description:"Добавить редкую карту в колоду",card:JSON.parse(JSON.stringify(card))});else choices.push({id:"silver2",name:"Дополнительный кошель",description:"Получить ещё серебро",amount:180+Math.min(600,stage*5)});if(relic)choices.push({id:"relic",name:relic.name,description:"Получить постоянную реликвию",relicId:relic.id});else choices.push({id:"silver3",name:"Сундук с припасами",description:"Получить серебро",amount:220+Math.min(700,stage*6)});return choices;}
function completeMapEventStage(){const c=live(),stage=Number(selectedStage);if(!canOpenFloorEvent(c,stage))throw new Error("Сначала заверши текущее событие или бой");c.run.completedMapEvents=Array.isArray(c.run.completedMapEvents)?c.run.completedMapEvents:[];if(!c.run.completedMapEvents.includes(stage))c.run.completedMapEvents.push(stage);logExpeditionEvent("Этаж "+stage+" · особое событие завершено","#9bd49b");return c;}
function canOpenFloorEvent(c,stage){
 const run=c?.run;if(!run||battle||run.pendingTrial?.stage===stage||run.pendingChampion?.stage===stage)return false;
 if(!run.stage)return true;
 const map=run.expeditionMap,API=window.TowerboundExpeditionMap,current=map&&API?.getNode(map,map.currentNodeId);
 return !!map&&Number(map.stage)===stage&&Number(run.stage.stage)===stage&&!map.completed&&current?.status==="cleared";
}
function scheduleSecretChainEvent(character,fromStage,type){const run=character.run;run.mapEvents=run.mapEvents&&typeof run.mapEvents==="object"?run.mapEvents:{};for(let stage=Number(fromStage)+1;stage<=balance.map.total_stages;stage++){if(stage%balance.map.boss_every===0||run.completedMapEvents?.includes(stage))continue;if(!run.mapEvents[stage]){run.mapEvents[stage]=type;return stage;}}return 0;}
function mapEventArtworkMarkup(kind,stage,eventKind){
 const base='./art/assets/TowerBound_UI_Assets/v2/',art={merchant:'merchant.png',treasure:'treasure.png',chest:'treasure.png',cache:'cache.png',healing:'rest.png',rest:'rest.png',altar:'event.png',wanderer:'merchant.png',trial:'elite.png',champion:'boss.png',guardian:'boss.png',secret:'event.png',secret_cache:'cache.png',secret_boss:'boss.png',trap:'event.png',seal_portal:'event.png',destroy_portal:'event.png',event:'event.png'};
 const icon=kind==='event'?(eventKind==='healing'?'rest.png':eventKind==='trap'?'elite.png':'event.png'):(art[kind]||'event.png');
 const scene=arenaBackgroundForStage(stage),mini=window.TowerboundWorldAtmosphere?.miniature(kind,eventKind);
 return '<div class="tb-map-event-art"'+(mini?' data-tb210-world-mini="'+esc(mini.id)+'"':"")+' style="--tb-event-scene:url(\''+esc(scene)+'\')"><img src="'+esc(mini?.src||base+icon)+'" alt="" aria-hidden="true" loading="eager" decoding="async"><span class="tb-map-event-art-glint" aria-hidden="true"></span>'+(window.TowerboundEventScenes210?.markup(kind,eventKind)||"")+'</div>';
}
function showMapEventOverlay(){const c=live();if(!c)return;if(c.run.bonusReward){showBonusRewardOverlay();return;}const stage=Number(selectedStage),type=eventTypeForStage(c,stage);if(!type||!canOpenFloorEvent(c,stage)){notify("Особое событие сейчас недоступно");return;}const data={altar:["✦","Древний алтарь","Под пеплом мерцают древние руны. Алтарь предлагает силу в обмен на жертву.",[["pray","Помолиться · −10 здоровья, получить редкую карту"],["defile","Осквернить · +100 серебра и проклятие: Рана"],["leave","Уйти"]]],chest:["▣","Забытый сундук","Сундук оплетён корнями. Внутри может быть серебро или реликвия.",[["open","Открыть"],["leave","Оставить"]]],wanderer:["♙","Странник","Из тумана выходит путник и предлагает помощь… или проверяет твою решимость.",[["pay","Заплатить 50 серебра · восстановить 20% здоровья"],["attack","Атаковать · обычный бой"]]],cache:["▣","Тайник снабжения","Под обломками найден герметичный тайник. Внутри сохранились припасы и серебро.",[["take","Забрать припасы"],["leave","Уйти"]]],healing:["✚","Забытый лазарет","В стене башни скрыта лечебница. Остались целебные настои, но только на один приём.",[["rest","Восстановить 30% здоровья"],["leave","Уйти"]]],merchant:["♜","Торговец-кочевник","Редкий торговец открыл склад прямо среди руин. За 75 серебра он предложит лечебный эликсир.",[["buy","Купить лечение · 75 серебра · восстановить 35% здоровья"],["leave","Уйти"]]],trial:["⚔","Испытание Башни","За запечатанной дверью ждут два усиленных противника. Победа даст выбор редкой награды, но для получения награды нужно выполнить особое условие.",[["enter","Принять испытание · усиленные враги · выбрать награду"],["leave","Отступить · пройти этаж без испытания"]]],champion:["♛","Зал Чемпиона","В этой комнате правит чемпион Башни. Это одиночный элитный противник с особой механикой: он может призывать прислужников, отражать удары, отравлять или впадать в ярость. Победа открывает выбор редкой награды.",[["enter","Вызвать чемпиона · высокая угроза · награда на выбор"],["leave","Отступить · пропустить зал"]]],secret:["✧","Зал скрытых имён","Тайная дверь открывается только тому, кто услышит правильный ответ древнего механизма. Здесь спрятана реликвия, связанная с твоим классом.",[["memory","Память"],["silence","Тишина"],["blood","Кровь"],["leave","Отступить"]]],guardian:["♜","Древний хранитель","За печатью пробуждается древний страж. Победа над ним откроет древнюю реликвию и дополнительную добычу.",[["enter","Разбудить хранителя · опасный бой"],["leave","Не тревожить"]]],secret_cache:["▣","Забытый тайник Ордена","Знак из тайной комнаты совпадает с печатью на сундуке. Внутри лежит ключ от святилища и серебро.",[["unlock","Открыть тайник"],["leave","Оставить"]]],secret_boss:["♛","Святилище Первого Стража","Ключ открыл путь в древнее святилище. За печатью ждёт прародитель хранителей — его победа завершит тайную цепочку и откроет древнюю реликвию.",[["enter","Войти в святилище · босс повышенной угрозы"],["leave","Отступить и оставить святилище позади"]]]}[type];if(!data)return beginStage();document.querySelector(".tb-map-event-overlay")?.remove();const o=document.createElement("div");o.className="tb-map-event-overlay";o.dataset.eventStage=String(stage);o.dataset.eventType=type;o._eventCharacter=c;o._eventRun=c.run;o.innerHTML='<section class="tb-map-event-modal" role="dialog" aria-modal="true"><div class="tb-eyebrow">СЛУЧАЙНОЕ СОБЫТИЕ · ЭТАП '+stage+'</div>'+mapEventArtworkMarkup(type,stage)+'<h2>'+esc(data[1])+'</h2><p>'+esc(data[2])+'</p>'+data[3].map(x=>'<button type="button" class="tb-event-choice" data-map-event-choice="'+x[0]+'">'+esc(x[1])+'</button>').join('')+'</section>';document.body.appendChild(o);}
function resolveMapEventChoice(choice,sourceButton){const o=document.querySelector(".tb-map-event-overlay"),c=live();if(!o||!c)return;if(sourceButton&&(!sourceButton.isConnected||sourceButton.closest(".tb-map-event-overlay")!==o||o._eventCharacter!==c||o._eventRun!==c.run))return;const type=o.dataset.eventType,eventStage=Number(o.dataset.eventStage);if(eventStage!==Number(selectedStage)||eventTypeForStage(c,eventStage)!==type||!canOpenFloorEvent(c,eventStage)){o.remove();return;}if(type==="secret"){const answers={assassin:"silence",bishop:"memory",dragonkin:"blood",destroyer:"blood",elemental:"memory",duelist:"silence",shaman:"memory"};if(choice==="leave"){completeMapEventStage();o.remove();save();render();notify("Ты оставил загадку неразгаданной");return;}if(["memory","silence","blood"].includes(choice)){completeMapEventStage();const correct=answers[c.classId]===choice;if(correct){c.silver=(Number(c.silver)||0)+75;notify("Верный ответ · найден знак древнего Ордена");}else{const damage=Math.max(1,Math.round(engine.maxHp(c)*.08));c.run.playerHp=Math.max(1,c.run.playerHp-damage);notify("Ложный ответ · ловушка нанесла "+damage+" урона, но знак удалось забрать");}const cacheStage=scheduleSecretChainEvent(c,selectedStage,"secret_cache");if(cacheStage){c.run.secretQuest={phase:"cache",clueStage:Number(selectedStage),cacheStage};notify(correct?"Знак активирован · на карте появился тайник Ордена":"Знак вырвался из ловушки · ищи тайник Ордена");}else{c.silver=(Number(c.silver)||0)+250;notify("Путь к тайнику обрушился · компенсация 250 серебра");}o.remove();save();render();return;}}if(type==="secret_cache"){if(choice==="leave"){completeMapEventStage();c.run.secretQuest={...(c.run.secretQuest||{}),phase:"abandoned",abandonedAtStage:eventStage};o.remove();save();render();notify("Тайник оставлен позади · маршрут продолжается");return;}if(choice==="unlock"){completeMapEventStage();const quest=c.run.secretQuest||{};const bossStage=scheduleSecretChainEvent(c,selectedStage,"secret_boss");if(bossStage){c.run.secretQuest={...quest,phase:"boss",cacheStage:Number(selectedStage),bossStage};c.silver=(Number(c.silver)||0)+150;notify("Ключ найден · открыто святилище на этапе "+bossStage);}else{c.silver=(Number(c.silver)||0)+450;c.run.secretQuest={...quest,phase:"completed"};notify("Тайник дал всё, что мог · +450 серебра");}o.remove();save();render();return;}}if(type==="secret_boss"){if(choice==="leave"){completeMapEventStage();c.run.secretQuest={...(c.run.secretQuest||{}),phase:"abandoned",abandonedAtStage:eventStage};o.remove();save();render();notify("Святилище осталось позади · маршрут продолжается");return;}if(choice==="enter"){c.run.pendingChampion={stage:Number(selectedStage),ancientGuardian:true,secretBoss:true};o.remove();save();showExpeditionMap();return;}}if(type==="guardian"&&choice==="enter"){c.run.pendingChampion={stage:Number(selectedStage),ancientGuardian:true};o.remove();save();showExpeditionMap();return;}if(type==="guardian"&&choice==="leave"){completeMapEventStage();o.remove();save();render();notify("Хранитель остался спать");return;}if(type==="trial"&&choice==="enter"){const options=trialObjectiveOptions(),objective=options[Math.floor(gameRandom()*options.length)];c.run.pendingTrial={stage:Number(selectedStage),objective};o.remove();save();showExpeditionMap();return;}if(type==="champion"&&choice==="enter"){c.run.pendingChampion={stage:Number(selectedStage)};o.remove();save();showExpeditionMap();return;}if(type==="champion"&&choice==="leave"){c.run.completedMapEvents=Array.isArray(c.run.completedMapEvents)?c.run.completedMapEvents:[];if(!c.run.completedMapEvents.includes(Number(selectedStage)))c.run.completedMapEvents.push(Number(selectedStage));c.run.pendingChampion=null;o.remove();save();render();notify("Ты отступил из зала чемпиона · обычный этап остаётся доступен");return;}if(type==="wanderer"&&choice==="attack"){completeMapEventStage();o.remove();showExpeditionMap();return;}if(choice==="leave"){completeMapEventStage();o.remove();save();render();notify("Ты покинул место события · этап пройден");return;}try{if(type==="altar"&&choice==="pray"){const fx=captureRewardVisual(sourceButton||o);completeMapEventStage();c.run.playerHp=Math.max(1,c.run.playerHp-10);const classPool=Object.values(CARD_DATABASE).filter(x=>x&&x.rarity==="rare"&&(!x.classId||x.classId===c.classId)),pool=classPool.length?classPool:Object.values(CARD_DATABASE).filter(x=>x&&x.rarity==="rare");const card=pool[Math.floor(gameRandom()*pool.length)];if(card){const item={...JSON.parse(JSON.stringify(card)),instanceId:"event-"+Date.now()};c.deck.push(item);noteCardDiscovery(c,card.id,"altar","obtained",eventStage,item.instanceId);}o.remove();save();render();if(card)rewardVisual("altar-pray",fx);notify("−10 здоровья · редкая карта получена");return;}if(type==="altar"&&choice==="defile"){const fx=captureRewardVisual(sourceButton||o);completeMapEventStage();c.silver=(Number(c.silver)||0)+100;const w=CARD_DATABASE.curse_wound||{id:"curse_wound",name:"Проклятие: Рана",type:"curse",cost:0,description:"Проклятие. Нельзя разыграть.",effects:{unplayable:true}};c.deck.push({...JSON.parse(JSON.stringify(w)),instanceId:"event-curse-"+Date.now()});o.remove();save();render();rewardVisual("altar-defile",fx);notify("+100 серебра · проклятие добавлено");return;}if(type==="chest"&&choice==="open"){const fx=captureRewardVisual(sourceButton||o);let chestReceipt;completeMapEventStage();const relics=Object.entries(engine.RELICS_DATABASE||{}).filter(x=>!(c.relics||[]).includes(x[0]));if(relics.length&&gameRandom()<.35){const r=relics[Math.floor(gameRandom()*relics.length)];c.relics.push(r[0]);noteRelicDiscovery(c,r[0],"event",eventStage);chestReceipt={type:"relic",amount:1};notify("Найдена реликвия: "+r[1].name);}else{const gold=50+Math.floor(gameRandom()*51);c.silver=(Number(c.silver)||0)+gold;chestReceipt={type:"silver",amount:gold};notify("Найдено "+gold+" серебра");}o.remove();save();render();rewardVisual("chest",fx,chestReceipt);return;}if(type==="wanderer"&&choice==="pay"){if(Number(c.silver)<50)throw new Error("Недостаточно серебра · нужно 50");completeMapEventStage();c.silver-=50;const before=c.run.playerHp;c.run.playerHp=Math.min(engine.maxHp(c),before+Math.round(engine.maxHp(c)*.2));o.remove();save();render();notify("Странник исцелил на "+(c.run.playerHp-before)+" ОЗ");return;}if(type==="cache"&&choice==="take"){completeMapEventStage();const relics=Object.entries(engine.RELICS_DATABASE||{}).filter(x=>!(c.relics||[]).includes(x[0]));if(relics.length&&gameRandom()<.2){const r=relics[Math.floor(gameRandom()*relics.length)];c.relics.push(r[0]);noteRelicDiscovery(c,r[0],"event",eventStage);notify("В тайнике найдена реликвия: "+r[1].name);}else{const gold=80+Math.floor(gameRandom()*61);c.silver=(Number(c.silver)||0)+gold;notify("Припасы проданы за "+gold+" серебра");}o.remove();save();render();return;}if(type==="healing"&&choice==="rest"){completeMapEventStage();const before=c.run.playerHp;c.run.playerHp=Math.min(engine.maxHp(c),before+Math.round(engine.maxHp(c)*.3));o.remove();save();render();notify("Лазарет восстановил "+(c.run.playerHp-before)+" ОЗ");return;}if(type==="merchant"&&choice==="buy"){if(Number(c.silver)<75)throw new Error("Недостаточно серебра · нужно 75");completeMapEventStage();c.silver-=75;const before=c.run.playerHp;c.run.playerHp=Math.min(engine.maxHp(c),before+Math.round(engine.maxHp(c)*.35));o.remove();save();render();notify("Торговец продал эликсир · восстановлено "+(c.run.playerHp-before)+" ОЗ");return;}}catch(e){notify(e.message);}}
function showBonusRewardOverlay(){
  const c=live(),reward=c?.run?.bonusReward;if(!reward?.choices?.length)return;
  const existing=document.querySelector(".tb-map-event-overlay");if(existing?._reward===reward&&existing.dataset.rewardCharacter===String(c.id))return;if(existing)return;
  const o=document.createElement("div");o.className="tb-map-event-overlay";o._reward=reward;o.dataset.rewardCharacter=String(c.id);
  o.innerHTML='<section class="tb-map-event-modal" role="dialog" aria-modal="true"><div class="tb-eyebrow">'+(reward.champion?"НАГРАДА ЧЕМПИОНА":reward.objective?"НАГРАДА ЗА ЦЕЛЬ · "+esc(String(reward.label||"").toUpperCase()):reward.risk?"НАГРАДА ЗА РИСК · "+esc(String(reward.label||"").toUpperCase()):"НАГРАДА ЗА ИСПЫТАНИЕ")+' · ВЫБЕРИ ОДНУ</div>'+reward.choices.map(choice=>{
    const relic=engine.RELICS_DATABASE?.[choice.relicId],preview=choice.id.startsWith("silver")?"+"+Math.max(0,Number(choice.amount)||0)+" серебра":choice.card?"Энергия: "+(choice.card.costX?"X":Number(choice.card.cost)||0)+" · "+(choice.card.description||"")+(choice.card.exhaust?" · Истощение":"")+(choice.card.retain?" · Сохранение":"")+(choice.card.innate?" · Врождённая":"")+(choice.card.ethereal?" · Эфемерная":""):relic?.description||choice.description;
    const art=choice.card?'<img src="'+esc(cardArtPath(choice.card))+'" alt="" width="48" height="48" style="object-fit:contain;float:left;margin-right:8px">':relic&&typeof relicIconHtml==="function"?relicIconHtml(relic):"";
    return '<button type="button" class="tb-event-choice" data-trial-reward="'+esc(choice.id)+'">'+art+'<b>'+esc(choice.name)+'</b><br><small>'+esc(preview)+'</small></button>';
  }).join('')+'</section>';
  document.body.appendChild(o);
 }
function claimTrialReward(choiceId){
  const c=live(),choice=c?.run?.bonusReward?.choices?.find(item=>item.id===choiceId);if(!c||!choice)return;
  if(choice.id.startsWith("silver")){c.silver=(Number(c.silver)||0)+Math.max(0,Number(choice.amount)||0);notify("Награда получена · +"+choice.amount+" серебра");}
  else if(choice.id==="card"&&choice.card){const item={...JSON.parse(JSON.stringify(choice.card)),instanceId:"trial-"+Date.now()+"-"+Math.floor(gameRandom()*100000)};c.deck.push(item);noteCardDiscovery(c,item.id,"trial","obtained",c.run.bonusReward?.stage,item.instanceId);notify("Редкая карта добавлена в колоду");}
  else if(choice.id==="relic"&&choice.relicId){c.relics=Array.isArray(c.relics)?c.relics:[];if(!c.relics.includes(choice.relicId)){c.relics.push(choice.relicId);noteRelicDiscovery(c,choice.relicId,"trial",c.run.bonusReward?.stage);}notify("Реликвия получена");}
  c.run.bonusReward=null;document.querySelector(".tb-map-event-overlay")?.remove();screen="map";save();render();if(c.run.stage?.expedition&&c.run.expeditionMap&&!c.run.expeditionMap.completed&&!pendingRewardReturn.has(c.id))pendingRewardReturn.set(c.id,showExpeditionMap);window.TowerboundRewardFlow?.pump();
 }
function resolveBonusBattle(c,stage,round){
  const trial=c.run.pendingTrial&&Number(c.run.pendingTrial.stage)===stage?c.run.pendingTrial:null;
  const champion=c.run.pendingChampion&&Number(c.run.pendingChampion.stage)===stage?c.run.pendingChampion:null;
  if(!trial&&!champion)return;
  c.run.completedMapEvents=Array.isArray(c.run.completedMapEvents)?c.run.completedMapEvents:[];
  if(!champion?.portalRift&&!c.run.completedMapEvents.includes(stage))c.run.completedMapEvents.push(stage);
  if(champion){
   let choices=buildTrialRewardChoices(c,stage);
   if(champion.ancientGuardian){
    if(champion.secretBoss){c.run.secretQuest={...(c.run.secretQuest||{}),phase:"completed",completedAtStage:stage};c.silver=(Number(c.silver)||0)+250;}
    const ancientRelics={assassin:["ancient_assassin_eye","Око Безмолвной Охоты"],bishop:["ancient_bishop_chalice","Чаша Первого Света"],dragonkin:["ancient_dragon_heart","Сердце Древнего Дракона"],destroyer:["ancient_destroyer_gauntlet","Кулак Прародителя"],elemental:["ancient_elemental_prism","Призма Семи Истоков"],duelist:["ancient_duelist_mirror","Зеркало Последнего Выпада"],shaman:["ancient_shaman_totem","Тотем Корней Мира"]},ancient=ancientRelics[c.classId];
    if(ancient&&!(c.relics||[]).includes(ancient[0]))choices=[{id:"relic",name:ancient[1],description:"Гарантированная древняя реликвия твоего класса",relicId:ancient[0]},...choices.filter(choice=>choice.id!=="relic")].slice(0,3);
   }
   c.run.bonusReward={champion:true,choices};c.run.pendingChampion=null;
  }else{
   const objective=trial.objective?.id,passed=objective==="swift"?round<=6:objective==="potionless"?!battle?.trialPotionUsed:Number(c.run.playerHp)>=Math.ceil(engine.maxHp(c)*.5);
   if(passed)c.run.bonusReward={champion:false,choices:buildTrialRewardChoices(c,stage)};else notify("Условие испытания не выполнено · обычная добыча сохранена");
   c.run.pendingTrial=null;
  }
 }
 function applyTeamTactics(c,plan){
  const run=c.run.stage,stage=Number(plan.stage),T=window.TowerboundTactics;
  if(!run||run.killedIndices?.length)return;
  const trial=Number(c.run.pendingTrial?.stage)===stage,champion=Number(c.run.pendingChampion?.stage)===stage;
  if(!trial&&!champion)T?.assign(run.mobs,stage);
  // Only original naturally multi-mob manual fights; trials already contain two
  // real opponents. Never add a mob or modify a resumed snapshot/reward.
  if(!champion&&!run.autoReplay&&!run.boss&&!run.expeditionFinal&&!run.uiBattleSnapshot&&!run.temporaryEncounterType&&!c.run.dailyChallengeActive&&!guildRaid&&!dailyBossSession&&!towerFloorSession&&!trainingSession&&(!run.expedition||trial))T?.assignLinkedGroup(run.mobs,stage,run.expeditionEncounterIndex||0);
  plan.mobs=run.mobs;
 }
function applyEventEncounter(c,plan){
  const stage=Number(plan.stage),mobs=c.run.stage?.mobs;if(!mobs?.length)return;
  const trial=c.run.pendingTrial&&Number(c.run.pendingTrial.stage)===stage?c.run.pendingTrial:null;
  const active=c.run.pendingChampion&&Number(c.run.pendingChampion.stage)===stage?c.run.pendingChampion:null;
  if(active&&!trial&&!mobs[0].champion){
   const champion=c.run.stage.mobs[0],profiles=active.portalRift?[{role:"poison",mechanic:"summon",name:"Страж Разлома"}]:active.secretBoss?[{role:"tank",mechanic:"reflect",name:"Эребор, Прародитель Стражей"}]:active.ancientGuardian?[{role:"tank",mechanic:"shield",name:"Астерион, Хранитель Печатей"}]:[{role:"tank",mechanic:"shield",name:"Хранитель Железной Клятвы"},{role:"poison",mechanic:"poison",name:"Чумной Палач"},{role:"normal",mechanic:"summon",name:"Повелитель Пепельных Прислужников"},{role:"bleed",mechanic:"berserk",name:"Кровавый Берсерк"},{role:"normal",mechanic:"teleport",name:"Призрачный Дуэлянт"},{role:"tank",mechanic:"reflect",name:"Зеркальный Страж"}],profile=profiles[Math.floor(gameRandom()*profiles.length)];c.run.stage.mobs=c.run.stage.mobs.slice(0,1);c.run.stage.count=1;plan.count=1;champion.type="elite";champion.role=profile.role;champion.mechanic=profile.mechanic;champion.name=profile.name;champion.champion=true;champion.trialHpMultiplier=active.secretBoss?2.25:1.65;champion.trialDamageMultiplier=active.secretBoss?1.5:1.28;plan.mobs=c.run.stage.mobs;
  }
  if(trial){
   const encounter=c.run.stage,opponents=encounter.mobs.slice(0,2);
   // Ordinary expedition encounters contain one mob, but a trial explicitly
   // promises two. Restore the second from this floor's original mob templates.
   if(opponents.length===1&&encounter.expedition){
    const templates=encounter.expeditionMobTemplates||[],template=templates[(Number(encounter.expeditionEncounterIndex)||1)%Math.max(1,templates.length)]||templates[0]||opponents[0];
    opponents.push(JSON.parse(JSON.stringify(template)));
   }
   encounter.mobs=opponents;encounter.count=opponents.length;plan.count=opponents.length;
   opponents.forEach((mob,index)=>{mob.index=index;mob.type=index===0?"elite":"normal";if(mob.role==="boss")mob.role="normal";mob.mechanic=index===0?"berserk":null;mob.trialHpMultiplier=index===0?.72:1.8;mob.trialDamageMultiplier=index===0?1.08:1.35;});
   plan.mobs=opponents;
  }
 }
function captureTemporaryCombat(c){
  const copy=value=>value===undefined?undefined:JSON.parse(JSON.stringify(value));
  const keys=["combo","rage","charges","faith","totem","magicCharge","element"];
  return{originalRun:copy(c.run),originalDeck:copy(c.deck||[]),originalHand:copy(c.hand||[]),originalDiscard:copy(c.discard||[]),originalExhaust:copy(c.exhaustPile||[]),originalEnergy:c.currentEnergy,originalResource:c.resource,originalResources:Object.fromEntries(keys.filter(k=>c[k]!==undefined).map(k=>[k,copy(c[k])])),originalStage:selectedStage};
 }
 function restoreTemporaryCombat(c,s){
  if(!c||!s)return;c.run=s.originalRun;c.deck=s.originalDeck;c.hand=s.originalHand;c.discard=s.originalDiscard;c.exhaustPile=s.originalExhaust;c.currentEnergy=s.originalEnergy;c.resource=s.originalResource;
  for(const [k,v] of Object.entries(s.originalResources||{}))c[k]=v;
  // Temporary guild/daily boss stages must never leak into the normal expedition save.
  // Otherwise Continue can reopen the retired boss arena instead of the route map.
  const temporaryType=c.run?.stage?.temporaryEncounterType;
  if(temporaryType==="guildRaid"||temporaryType==="dailyBoss"||temporaryType==="tower"){
   c.run.stage=null;c.run.active=true;
  }
 }
 // Training never mutates the engine registered on window or its persistent state.
 function canStartTraining(){return !!live()&&!trainingSession&&!battle&&!guildRaid&&!dailyBossSession&&!towerFloorSession&&!expeditionBattleStarting&&screen!=="battle"&&!live().pendingCardReward?.length&&!live().run?.pendingRelicChoices?.length;}
 function bossRematchPlan(c,floor){
  if(!c||live()!==c||!canStartTraining()||!Number.isInteger(floor))return null;
  const row=engine.getBossRematchCatalog?.(c.id)?.find(item=>item.floor===floor&&item.eligible);
  return row?{characterId:c.id,floor:row.floor,bossId:row.bossId,bossName:row.bossName,hpMultiplier:1.15,damageMultiplier:1.10}:null;
 }
 function bossRematchPlanMatches(a,b){return !!a&&!!b&&["characterId","floor","bossId","bossName","hpMultiplier","damageMultiplier"].every(key=>a[key]===b[key]);}
 function startBossRematch(floor){
  const plan=bossRematchPlan(live(),floor);return !!plan&&startTraining("boss",floor,{rematch:plan});
 }
 function bossRematchMarkup(c){
  const rows=engine.getBossRematchCatalog?.(c.id)||[],eligible=rows.filter(row=>row.eligible);
  return '<details class="tb-rematch-gallery"><summary>РЕВАНШИ БОССОВ · '+eligible.filter(row=>row.victory).length+' / '+eligible.length+'</summary><p>Боссы с подтверждённой прошлой победой. Реванш: +15% здоровья и +10% урона цели. За победу — только отметка в архиве, без опыта, добычи или расхода ресурсов героя.</p><div data-boss-rematch-form><label>Противник <select name="rematch" aria-label="Босс для реванша"><option value="">Выбери босса</option>'+rows.map(row=>'<option value="'+row.floor+'" '+(row.eligible?'':'disabled')+'>'+row.floor+' · '+esc(row.bossName)+' · '+(row.victory?'✓ Реванш пройден':row.eligible?'Доступен':'Нет подтверждённой победы')+'</option>').join("")+'</select></label><button type="button" class="tb-primary" data-boss-rematch-start '+(eligible.length?'':'disabled')+'>НАЧАТЬ РЕВАНШ</button></div></details>';
 }
 // Commit only a verified final practice victory after the original engine is restored.
 // A cosmetic receipt never invokes the ordinary loot, XP, rating or progress paths.
 function commitBossRematchVictory(session){
  const c=live(),plan=session?.rematch;
  if(!session?.rematchVerified||!plan||engine!==session.originalEngine||c!==session.rematchHero||c?.id!==plan.characterId)return "none";
  const catalog=engine.getBossRematchCatalog?.(c.id)||[],row=catalog.find(item=>item.floor===plan.floor&&item.bossId===plan.bossId&&item.eligible);
  if(!row)return "none";if(row.victory)return "already";
  const had=Object.prototype.hasOwnProperty.call(c,"bossRematchVictories"),previous=c.bossRematchVictories;
  const receipts=catalog.filter(item=>item.victory).map(item=>({floor:item.floor,bossId:item.bossId}));receipts.push({floor:row.floor,bossId:row.bossId});receipts.sort((a,b)=>a.floor-b.floor);
  c.bossRematchVictories={version:1,classId:c.classId,receipts};
  if(window.__TB_BALANCE_TEST_MODE)return "recorded";
  try{
   if(window.TowerboundSaveManager?.save(engine.state)!==true)throw new Error("Не удалось сохранить отметку");
   diagnosticLocalWriteObserved=true;diagnosticLocalSaveFailed=false;
  }catch(error){if(had)c.bossRematchVictories=previous;else delete c.bossRematchVictories;diagnosticLocalSaveFailed=true;window.TowerboundErrorJournal?.record("LOCAL_WRITE_FAILED",{screen,error});return "failed";}
  try{window.TowerboundCloud?.queueSave?.();}catch(error){window.TowerboundErrorJournal?.record("CLOUD_SAVE_FAILED",{screen,error});}
  return "recorded";
 }
 function openTrainingSetup(){
  if(!canStartTraining()){notify("Заверши текущий бой или получи награды перед тренировкой");return false;}
  document.getElementById("tbTrainingSetup")?.remove();
  const panel=document.createElement("dialog");panel.id="tbTrainingSetup";panel.className="tb-training-setup";panel.setAttribute("aria-labelledby","tbTrainingTitle");
  const current=Math.max(1,Math.min(250,Number(live().progress?.currentStage)||1));
  panel.innerHTML='<header><h2 id="tbTrainingTitle">Тренировочная арена</h2><button type="button" data-training-close aria-label="Закрыть">×</button></header><p>Бой без опыта, добычи, расхода ресурсов героя и изменения прогресса. Используется копия колоды и снаряжения.</p><form><label>Противник <select name="kind"><option value="normal">Обычный</option><option value="elite">Элита</option><option value="boss">Босс</option></select></label><label>Уровень этажа <input name="floor" type="number" min="1" max="250" step="1" value="'+current+'" required></label><button type="submit" class="tb-primary">НАЧАТЬ ТРЕНИРОВКУ</button></form>'+bossRematchMarkup(live());
  document.body.appendChild(panel);
  const close=()=>{try{panel.close?.();}catch(_){}panel.remove();};
  panel.querySelector("[data-training-close]").addEventListener("click",close);
  panel.addEventListener("cancel",event=>{event.preventDefault();close();});
  panel.querySelector("form").addEventListener("submit",event=>{event.preventDefault();const form=event.currentTarget,kind=form.elements.kind.value,floor=Number(form.elements.floor.value);close();startTraining(kind,floor);});
  panel.querySelector("[data-boss-rematch-start]")?.addEventListener("click",()=>{const floor=Number(panel.querySelector("select[name=rematch]")?.value);if(!bossRematchPlan(live(),floor))return;close();startBossRematch(floor);});
  if(panel.showModal)panel.showModal();else panel.setAttribute("open","");
  return true;
 }
 // The optional portal echo is available only at the actual unresolved source node.
 function portalChallengePlan(c,map,node){
  const run=c?.run,API=window.TowerboundExpeditionMap,floor=Number(map?.stage);
  if(!c||live()!==c||trainingSession||battle||guildRaid||dailyBossSession||towerFloorSession||expeditionBattleStarting||!["map","battle"].includes(screen)||c.pendingCardReward?.length||run?.pendingRelicChoices?.length||!run?.active||run.expeditionMap!==map||!node||API?.getNode(map,map.currentNodeId)!==node||node.status!=="current"||node.type!=="event"||!["seal_portal","destroy_portal"].includes(node.eventKind)||!Number.isInteger(floor)||floor<1||floor>Math.min(250,Number(balance.map.total_stages)||250)||Number(c.progress?.currentStage)!==floor||run.pendingTrial||run.pendingChampion||run.bonusReward||run.dailyChallengeActive||run.stage?.autoReplay||run.stage?.temporaryEncounterType||run.stage?.uiBattleSnapshot||isPendingPortalCombat(c,map,node))return null;
  return {characterId:c.id,runId:String(run.id||"run"),mapSeed:map.seed,nodeId:node.id,stage:floor,roundLimit:3,kind:"elite"};
 }
 function portalPlanMatches(a,b){return !!a&&!!b&&["characterId","runId","mapSeed","nodeId","stage","roundLimit","kind"].every(key=>a[key]===b[key]);}
 function startTemporaryPortal(nodeId){
  const c=live(),map=c?.run?.expeditionMap,node=map&&window.TowerboundExpeditionMap?.getNode(map,map.currentNodeId),plan=portalChallengePlan(c,map,node);
  if(!plan||plan.nodeId!==nodeId)return false;
  document.querySelector(".tb-map-event-overlay")?.remove();document.querySelector(".tb-expedition-overlay")?.remove();document.body.classList.remove("tb-expedition-map-open");
  const nav=document.getElementById("tbGlobalBottomNav");if(nav)nav.style.display="";
  selectedStage=plan.stage;screen="map";
  if(startTraining("elite",plan.stage,{portal:plan}))return true;
  if(!trainingSession)renderTrainingReturn(plan);return false;
 }
 // Build the ordinary UI on a disposable display clone: mapScreen otherwise
 // rolls new floor events and may save them while merely returning from practice.
 function renderTrainingReturn(portal=null){
  const real=engine;temporaryDisplayRender=true;
  try{
   const display=window.TowerboundReworkCore.createEngine(balance,{state:JSON.parse(JSON.stringify(real.state)),random:()=>.999999});
   window.TowerboundProgression?.decoratePracticeEngine?.(display);registerLoadoutCardRules(display);engine=display;render();
  }finally{engine=real;temporaryDisplayRender=false;}
  if(portal){
   const c=live(),map=c?.run?.expeditionMap,node=map&&window.TowerboundExpeditionMap?.getNode(map,map.currentNodeId);
   if(portalPlanMatches(portal,portalChallengePlan(c,map,node)))renderExpeditionMap();
  }
 }
 function startTraining(kind,floor,options={}){
  const portal=options.portal||null,rematch=options.rematch||null;
  if(rematch&&(portal||kind!=="boss"||floor!==rematch.floor||!bossRematchPlanMatches(rematch,bossRematchPlan(live(),floor))))return false;
  if(portal){const c=live(),map=c?.run?.expeditionMap,node=map&&window.TowerboundExpeditionMap?.getNode(map,map.currentNodeId);if(kind!=="elite"||floor!==portal.stage||!portalPlanMatches(portal,portalChallengePlan(c,map,node)))return false;}

  if(!canStartTraining()||!["normal","elite","boss"].includes(kind)||!Number.isInteger(floor)||floor<1||floor>250)return false;
  const originalEngine=engine,session={originalEngine,selectedId,selectedStage,screen,profileTab,activeNavSection,statsOverlayOpen,activityScreen,postBattleSummary,routeChoice,kind,floor,portal,rematch,rematchHero:rematch?live():null,rematchVerified:false,finishing:false};
  try{
   const practice=window.TowerboundReworkCore.createEngine(balance,{state:JSON.parse(JSON.stringify(originalEngine.state)),random:nativeRandom});
   window.TowerboundProgression?.decoratePracticeEngine?.(practice);registerLoadoutCardRules(practice);
   trainingSession=session;engine=practice;document.body.classList.add("tb-training-active");
   const c=live(),wasActive=!!c.run?.active;
   // All deck preparation below happens on the copy, including archive and card upgrades.
   if(!wasActive){
    const equipped=equippedCardDeckState(c);
    if(equipped.valid){
     c.deck=equipped.deck.cards.map(createCardInstance).filter(Boolean);c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;
    }
   }
   c.progress.currentStage=floor;c.progress.highestEver=Math.max(floor-1,Number(c.progress.highestEver)||0);
   // No saved expedition, daily/seasonal attempt, checkpoint, or potion cooldown in this practice fight.
   c.run={active:true,id:"training",stage:null,experience:0,foundItemIds:[],playerHp:engine.maxHp(c),lastPotionStage:null,speed2:false,difficulty:c.difficulty||balance.difficulty.default,buffs:{}};
   c.resource=Math.max(0,Number(c.resourceMax)||0);
   const plan=engine.beginStage(c.id,floor),template=JSON.parse(JSON.stringify((rematch?plan.mobs?.find(mob=>mob.type==="boss"):plan.mobs?.[0])||{}));
   const mob={...template,index:0,type:kind,role:kind==="boss"?"boss":"normal",name:rematch?rematch.bossName:portal?"Эхо Разлома":kind==="boss"?"Тренировочный босс":kind==="elite"?"Тренировочная элита":"Тренировочный противник"};
   delete mob.tactic;delete mob.champion;delete mob.trialHpMultiplier;delete mob.trialDamageMultiplier;
   if(rematch){mob.trialHpMultiplier=rematch.hpMultiplier;mob.trialDamageMultiplier=rematch.damageMultiplier;}
   if(kind==="elite")mob.mechanic=template.mechanic||balance.map.elite_mechanics?.[0]||null;else mob.mechanic=null;
   c.run.stage={...c.run.stage,mobs:[mob],count:1,boss:kind==="boss",killedIndices:[],enemyIndex:0,targetIndex:0,temporaryEncounterType:"training"};
   selectedStage=floor;activityScreen=null;postBattleSummary=null;routeChoice="standard";
   battle={characterId:c.id,stage:floor,count:1,training:true,ancientSetPieces:Math.max(0,Math.min(4,Number(c.run.stage.relicSetPieces)||0)),enemies:null,targetIndex:0,enemy:null,enemyHp:0,enemyMax:0,shield:0,actor:{type:"player",id:"player",name:c.name},isPlayerTurn:true,playerTurnCount:0,round:1,cardsPlayedThisTurn:0,cardBlock:0,busy:false,paused:false,isCardAnimating:false,enemyQueueToken:0,enemyQueueState:null,actionDamageLedger:{},combatLog:[],comboProgress:{},bossDeadlineTurns:null};
   resetCardBattle(c);prepareEquipmentEnergyForBattle(c);drawCards(5);loadBattleEnemy();
   if(!battle?.enemies?.length)throw new Error("Не удалось создать тренировочного противника");
   screen="battle";applyRelicOpening(c);render();notify(rematch?"Реванш · +15% ОЗ и +10% урона босса":portal?"ЭХО РАЗЛОМА · 3 раунда, без наград и изменений героя":"Тренировка · без наград и изменений героя");return true;
  }catch(error){
   if(trainingSession===session)finishTraining("abort");
   notify(error.message||"Не удалось начать тренировку");return false;
  }
 }
 function finishTraining(result,options={}){
  const session=trainingSession;if(!session||session.finishing)return false;session.finishing=true;
  clearPendingTurnTimer();
  // Defensive explicit discard of any accepted practice card; callbacks must never run on the next hero/battle.
  if(pendingCardTimer!==null){clearTimeout(pendingCardTimer);pendingCardTimer=null;}pendingCardAction=null;
  stopBattleStatusLoop();if(battle)battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;
  cardDragState=null;battle=null;trainingSession=null;engine=session.originalEngine;
  selectedId=session.selectedId;selectedStage=session.selectedStage;screen=session.screen;profileTab=session.profileTab;activeNavSection=session.activeNavSection;statsOverlayOpen=session.statsOverlayOpen;activityScreen=session.activityScreen;postBattleSummary=session.postBattleSummary;routeChoice=session.routeChoice;
  document.body.classList.remove("tb-training-active");
  for(const selector of ["#tbTrainingSetup","#tbTactics",".tb-card-inspect-overlay",".tb-status-tooltip-overlay",".tb-deck-viewer-overlay","#tbBattleSettings",".tb-battle-settings-backdrop"]){const el=document.querySelector(selector);if(el){try{el.close?.();}catch(_){}el.remove();}}
  const rematchResult=session.rematch&&result==="win"&&!options.silent?commitBossRematchVictory(session):"none";
  if(!options.silent){renderTrainingReturn(session.portal);if(session.rematch){notify(rematchResult==="recorded"?"Реванш завершён · отметка о победе сохранена":rematchResult==="already"?"Реванш завершён · победа уже отмечена":rematchResult==="failed"?"Победа в реванше · не удалось сохранить отметку":result==="loss"?"Реванш завершён · поражение, герой не изменён":"Реванш прерван · герой не изменён");return true;}notify(session.portal?(result==="win"?"Эхо Разлома побеждено · настоящий портал ждёт решения":result==="timeout"?"Эхо рассеялось · три раунда истекли":result==="loss"?"Эхо оказалось сильнее · герой не изменён":"Испытание прервано · герой не изменён"):(result==="win"?"Тренировка завершена · победа, герой не изменён":result==="loss"?"Тренировка завершена · поражение, герой не изменён":"Тренировка прервана · герой не изменён"));}
  return true;
 }
 function setupTemporaryBossBattle(c,plan,o){
  const stage=Math.max(1,Number(plan.stage)||Number(c.progress?.currentStage)||1),template=Array.isArray(plan.mobs)&&plan.mobs.length?plan.mobs[0]:{id:"temporary-boss",role:"normal"};
  const mob=JSON.parse(JSON.stringify(template));mob.type=o.mobType||"boss";mob.role="normal";mob.name=String(o.name||"Страж Башни");delete mob.trialHpMultiplier;delete mob.trialDamageMultiplier;
  const base=engine.getEnemyStats(c.id,stage,mob,{ignoreRunModifiers:true}),hp=Math.max(1,Math.floor(Number(o.hp)||2400)),damage=Math.max(1,Number(o.damage)||1);
  mob.trialHpMultiplier=hp/Math.max(1,Number(base.hp)||1);mob.trialDamageMultiplier=damage/Math.max(1,Number(base.damage)||1);
  c.run.stage={...plan,stage,mobs:[mob],count:1,killedIndices:[],targetIndex:0,enemyIndex:0,potionUsedTargets:[],potionSlotUsed:false,temporaryEncounterType:o.guildRaid?"guildRaid":o.dailyBoss?"dailyBoss":o.towerFloor?"tower":null,temporaryBossNoPotion:o.towerFloor?o.bossNoPotion===true:false,...(o.challenge?{endlessChallengeMode:o.challenge}:{})};
  c.run.dailyChallengeActive=false;
  battle={characterId:c.id,stage,count:1,ancientSetPieces:Math.max(0,Math.min(4,Number(c.run.stage.relicSetPieces)||0)),enemies:null,targetIndex:0,enemy:null,enemyHp:0,enemyMax:0,shield:0,actor:{type:"player",id:"player",name:c.name},isPlayerTurn:true,playerTurnCount:0,round:1,cardsPlayedThisTurn:0,cardBlock:0,busy:false,paused:false,isCardAnimating:false,enemyQueueToken:0,enemyQueueState:null,actionDamageLedger:{},combatLog:[],comboProgress:{},bossDeadlineTurns:null,guildRaid:!!o.guildRaid,dailyBoss:!!o.dailyBoss};
  resetCardBattle(c);prepareEquipmentEnergyForBattle(c);drawCards(5);loadBattleEnemy(0);
  if(!battle?.enemies?.length)throw new Error("Не удалось создать арену босса");
  battle.enemyMax=hp;battle.enemyHp=hp;battle.enemies[0].maxHp=hp;battle.enemies[0].hp=hp;battle.enemyStats=engine.getEnemyStats(c.id,stage,mob);battle.enemy=battle.enemies[0];battle.bossDeadlineTurns=null;battle.towerFloor=o.towerFloor||null;battle.endlessChallenge=o.challenge||null;screen="battle";applyRelicOpening(c);
 }
 function finishDailyBoss(won){
  if(!dailyBossSession||!battle?.dailyBoss||dailyBossSession.finishing)return;const s=dailyBossSession,c=live();if(!c)return;s.finishing=true;
  let result=null,error=null;try{result=engine.completeDailyBoss(c.id,!!won);if(won&&Number(s.config?.xp_reward)>0)engine.awardXp(c,Number(s.config.xp_reward));}catch(e){error=e;}
  stopBattleStatusLoop();clearPendingTurnTimer();clearTimeout(pendingTimer);pendingTimer=null;battle=null;dailyBossSession=null;restoreTemporaryCombat(c,s);selectedStage=s.originalStage||c.progress.currentStage||1;screen="map";save();render();
  if(error){notify("Не удалось завершить дневного босса · "+(error.message||"ошибка"));return;}
  if(won){const r=result?.reward||{};notify("Дневной босс повержен · +"+Number(s.config?.xp_reward||0)+" опыта · +"+Number(r.silver||0)+" серебра · +"+Number(r.diamonds||0)+" алмазов");}else notify("Дневной босс не побеждён · попытка на сегодня использована");
 }
 function startDailyBoss(){
  const c=live();if(!c){notify("Сначала выбери персонажа");return;}if(battle||screen==="battle"||guildRaid||dailyBossSession){notify("Сначала заверши текущий бой и вернись на карту");return;}
  if(!prepareBattleDeckForNewRun(c))return;
  const s=captureTemporaryCombat(c);let config=null;try{const stage=Math.max(1,Number(c.progress?.currentStage)||1),plan=engine.beginStage(c.id,stage);config=engine.startDailyBoss(c.id,"silver");dailyBossSession={...s,config};setupTemporaryBossBattle(c,plan,{dailyBoss:true,name:config?.name||"Страж Дня",hp:config?.health||2400,damage:config?.attack||38});save();render();notify("Дневной босс · попытка началась");}
  catch(e){if(config){if(config.currency==="diamonds")engine.state.account.diamonds+=Number(config.cost)||0;else c.silver=(Number(c.silver)||0)+(Number(config.cost)||0);if(c.daily?.boss)c.daily.boss={date:c.daily.date,progress:c.daily.progress||{},claimed:c.daily.claimed||[],boss:{started:false,completed:false}};}restoreTemporaryCombat(c,s);dailyBossSession=null;battle=null;screen="map";save();render();notify(e.message||"Не удалось начать бой с дневным боссом");}
 }
 let towerFloorSession=null; function startChallengeTowerFloor(info){
  const original=engine,c=live();if(!c||!["iron","fury"].includes(info.challenge)||!Number.isSafeInteger(info.floor)||info.floor<1||c.level<50||!Number.isSafeInteger(info.hp)||!Number.isSafeInteger(info.damage)||info.hp<1||info.damage<1||battle||trainingSession||guildRaid||dailyBossSession||towerFloorSession||expeditionBattleStarting||screen==="battle"||c.pendingCardReward?.length||c.run?.pendingRelicChoices?.length||c.run?.bonusReward)return false;
  const session={challengeOriginalEngine:original,info,originalStage:selectedStage,originalScreen:screen,originalProfileTab:profileTab,originalNav:activeNavSection,originalActivity:activityScreen,originalStatsOverlay:statsOverlayOpen,originalPostBattle:postBattleSummary,originalRoute:routeChoice,finishing:false};
  try{
   const practice=window.TowerboundReworkCore.createEngine(balance,{state:JSON.parse(JSON.stringify(original.state)),random:nativeRandom});
   window.TowerboundProgression?.decoratePracticeEngine?.(practice);registerLoadoutCardRules(practice);engine=practice;towerFloorSession=session;
   if(!prepareBattleDeckForNewRun(live()))throw new Error("Сначала выбери сохранённую колоду");
   const hero=live(),stage=Math.max(1,Number(hero.progress?.currentStage)||1),plan=engine.beginStage(hero.id,stage);
   hero.run.playerHp=Math.max(1,Math.min(engine.maxHp(hero),Math.round(Number(info.playerHp)||engine.maxHp(hero))));
   setupTemporaryBossBattle(hero,plan,{towerFloor:info.floor,mobType:["boss","elite"].includes(info.kind)?info.kind:"normal",name:info.name,hp:info.hp,damage:info.damage,bossNoPotion:true,challenge:info.challenge});
   render();notify("Испытание · только рекорд и титулы, без зелий");return true;
  }catch(error){engine=original;towerFloorSession=null;stopBattleStatusLoop();clearPendingTurnTimer();battle=null;selectedStage=session.originalStage;screen=session.originalScreen;profileTab=session.originalProfileTab;activeNavSection=session.originalNav;activityScreen=session.originalActivity;statsOverlayOpen=session.originalStatsOverlay;postBattleSummary=session.originalPostBattle;routeChoice=session.originalRoute;renderTrainingReturn();notify(error.message||"Не удалось начать испытание");return false;}
 }
 function finishChallengeTowerFloor(won,options={}){
  const s=towerFloorSession;if(!s?.challengeOriginalEngine||s.finishing)return false;s.finishing=true;
  const hpLeft=Math.max(0,Math.round(Number(live()?.run?.playerHp)||0));
  stopBattleStatusLoop();clearPendingTurnTimer();clearTimeout(pendingTimer);pendingTimer=null;
  if(pendingCardTimer!==null){clearTimeout(pendingCardTimer);pendingCardTimer=null;}pendingCardAction=null;cardDragState=null;
  if(battle)battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;
  battle=null;engine=s.challengeOriginalEngine;towerFloorSession=null;selectedStage=s.originalStage;screen=s.originalScreen;profileTab=s.originalProfileTab;activeNavSection=s.originalNav;activityScreen=s.originalActivity;statsOverlayOpen=s.originalStatsOverlay;postBattleSummary=s.originalPostBattle;routeChoice=s.originalRoute;
  if(!options.silent)renderTrainingReturn();
  if(!options.skipResult){const api=window.TowerboundEndgame;if(options.abort)api?.towerFloorAbort?.(hpLeft,s.info.attempt);else api?.towerFloorResult?.(!!won,hpLeft,s.info.attempt);}
  return true;
 }

 function startTowerFloor(info){
  if(info?.challenge)return startChallengeTowerFloor(info);
  const c=live();if(!c){notify("Сначала выбери персонажа");return false;}if(battle||screen==="battle"||guildRaid||dailyBossSession||towerFloorSession){notify("Сначала заверши текущий бой и вернись на карту");return false;}
  if(!prepareBattleDeckForNewRun(c))return false;
  const s=captureTemporaryCombat(c);
  try{const stage=Math.max(1,Number(c.progress?.currentStage)||1),plan=engine.beginStage(c.id,stage);towerFloorSession={...s,info,finishing:false};
   c.run.playerHp=Math.max(1,Math.min(engine.maxHp(c),Math.round(Number(info.playerHp)||engine.maxHp(c))));
   const kind=info.kind==="boss"||info.kind==="elite"?info.kind:"normal";
   setupTemporaryBossBattle(c,plan,{towerFloor:info.floor,mobType:kind,name:info.name,hp:info.hp,damage:info.damage,bossNoPotion:info.bossNoPotion===true});
   save();render();notify("Этаж "+info.floor+" башни · бой начался");return true;}
  catch(e){restoreTemporaryCombat(c,s);towerFloorSession=null;battle=null;screen="map";save();render();notify(e.message||"Не удалось начать бой на этаже башни");return false;}
 }
 function finishTowerFloor(won,options={}){
   if(towerFloorSession?.challengeOriginalEngine)return finishChallengeTowerFloor(won,options);
   if(!towerFloorSession||towerFloorSession.finishing)return;const s=towerFloorSession,c=live();if(!c)return;s.finishing=true;
   const hpLeft=Math.max(0,Math.round(Number(c.run?.playerHp)||0));
   stopBattleStatusLoop();clearPendingTurnTimer();clearTimeout(pendingTimer);pendingTimer=null;battle=null;towerFloorSession=null;restoreTemporaryCombat(c,s);
   const endgame=window.TowerboundEndgame;
   if(options.abort){selectedStage=s.originalStage||c.progress.currentStage||1;screen="map";save();render();endgame?.towerFloorAbort?.(hpLeft,s.info?.attempt);return;}
   let godlikeDrop=null;
   if(won&&Number(s.info?.floor)>=300&&engine.rollEndlessEquipmentDrop){try{godlikeDrop=engine.rollEndlessEquipmentDrop(c.id,s.info.floor,s.info.kind||"normal");}catch(dropError){console.error("[Towerbound] endless equipment drop failed",dropError);}}
   selectedStage=s.originalStage||c.progress.currentStage||1;screen="map";save();render();
   if(godlikeDrop)notify("Богоподобный предмет найден: "+String(godlikeDrop.name||"снаряжение"));
   endgame?.towerFloorResult?.(!!won,hpLeft,s.info?.attempt);
  }
  function canStartGuildRaid(){const c=live();return!!c&&!battle&&screen!=="battle"&&!dailyBossSession&&!guildRaid;}
 function startGuildRaid(info,onFinish){
  const c=live();if(!canStartGuildRaid())throw new Error("Сначала заверши текущий бой и вернись на карту");if(!prepareBattleDeckForNewRun(c))return false;const s=captureTemporaryCombat(c),b=info?.boss&&typeof info.boss==="object"?info.boss:(info||{});
  try{const stage=Math.max(1,Number(c.progress?.currentStage)||1),plan=engine.beginStage(c.id,stage),maxHp=Math.max(1,Number(b.max_hp??b.maxHp??info?.boss_max_hp??info?.max_hp)||50000000),hp=Math.max(1,Math.min(maxHp,Number(b.hp??b.current_hp??info?.boss_hp??info?.hp)||maxHp));guildRaid={...s,cards:[],damage:0,onFinish};setupTemporaryBossBattle(c,plan,{guildRaid:true,name:b.boss_name||b.name||info?.boss_name||"Древний Пожиратель",hp,damage:1});save();render();return true;}
  catch(e){restoreTemporaryCombat(c,s);guildRaid=null;battle=null;screen="map";throw e;}
 }
 function finishGuildRaid(){
  if(!guildRaid||!battle?.guildRaid||guildRaid.finishing)return;if(guildRaid.cards.length!==3){notify("Нужно разыграть ровно 3 карты");return;}
  guildRaid.finishing=true;const s=guildRaid,c=live(),target=(battle.enemies||[]).find(x=>x.index===battle.targetIndex&&x.alive&&x.hp>0);
  if(target)for(const [k,type] of [["poison","dark"],["bleed","physical"],["burn","fire"]]){const tick=Math.max(0,Number(target[k])||0);if(tick>0){applyTargetDamage(target,tick,type,{fx:"dot-"+({poison:"poison",bleed:"bleed",burn:"fire"})[k]});if(!battle)return;target[k]=0;}}
  const payload={damage:Math.max(0,Math.floor(Number(s.damage)||0)),cardIds:s.cards.slice(0,3)};
  stopBattleStatusLoop();clearPendingTurnTimer();clearTimeout(pendingTimer);pendingTimer=null;battle=null;guildRaid=null;restoreTemporaryCombat(c,s);selectedStage=s.originalStage||c.progress.currentStage||1;screen="map";save();render();
  Promise.resolve().then(()=>s.onFinish?.(payload)).catch(e=>notify(e?.message||"Не удалось отправить результат рейда"));
 }
function advancePastCompletedEvent(){
  const c=live();if(!c||battle||!c.run.completedMapEvents?.includes(Number(selectedStage))||Number(c.progress.currentStage)<=Number(selectedStage))return;
  selectedStage=c.progress.currentStage;render();
 }
const BLOCKADE_LABEL="Прорыв блокады",BLOCKADE_DESCRIPTION="Выживи 3 полных раунда или победи всех врагов. За прорыв без убийств добычи нет.";
function blockadeForNode(c,map,node,alreadyAssigned=false){
 const run=c?.run,stage=Number(map?.stage),API=window.TowerboundExpeditionMap;
 if(!run||!API?.blockadeAvailable?.(map,node)||(!alreadyAssigned&&eventTypeForStage(c,stage))||run.pendingTrial||run.pendingChampion||run.dailyChallengeActive||run.stage?.temporaryEncounterType||guildRaid||dailyBossSession||towerFloorSession)return null;
 return {id:"blockade",label:BLOCKADE_LABEL,description:BLOCKADE_DESCRIPTION,limit:3,mapSeed:String(map.seed),nodeId:node.id};
}
function finishBlockade(){
 const c=live(),map=c?.run?.expeditionMap,stage=c?.run?.stage,API=window.TowerboundExpeditionMap,goal=battle?.alternativeWin,node=map&&API?.getNode(map,map.currentNodeId);
 if(!battle||battle.finishingEnemy||battle.guildRaid||battle.dailyBoss||battle.towerFloor||!stage?.expedition||stage.expeditionFinal||stage.encounterResolution||!goal||goal.id!=="blockade"||goal.limit!==3||Number(battle.playerTurnCount)<goal.limit||Number(c.run.playerHp)<=0||Number(stage.stage)!==Number(map?.stage)||Number(battle.stage)!==Number(stage.stage)||node?.status!=="current"||goal.mapSeed!==String(map.seed)||goal.nodeId!==node.id||!blockadeForNode(c,map,node,true)||!(battle.enemies||[]).some(e=>e.alive&&e.hp>0))return false;
 // Clearing the route node is the victory, not killing/simulating the remaining enemies.
 // Persist both the completion marker and the cleared node before opening any overlay.
 livingTrialReceipt(c,map,node,battle,livingCombatContext(c,map,node),true,false,Number(map.stage)>Number(c.progress.highestEver||0));
 if(!completeLivingCurrentNode(c,map,"blockade_survived"))return false;
 battle.finishingEnemy=true;battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;stopBattleStatusLoop();clearPendingTurnTimer();
 stage.encounterResolution={kind:"blockade",rounds:3,mapSeed:goal.mapSeed,nodeId:goal.nodeId};delete stage.uiBattleSnapshot;
 // One genuine committed blockade medal proof; never backfill old stages.
 if(node.status==="cleared"&&!trainingSession&&!stage.autoReplay&&!stage.temporaryEncounterType&&!c.run.dailyChallengeActive){
  if(c.unusualAchievements===undefined)c.unusualAchievements={};
  if(c.unusualAchievements&&typeof c.unusualAchievements==="object"&&!Array.isArray(c.unusualAchievements)&&!c.unusualAchievements.blockade)c.unusualAchievements.blockade={version:1,kind:"blockade",stage:Number(stage.stage),rounds:3,mapSeed:String(goal.mapSeed),nodeId:String(goal.nodeId)};
 }

 battle=null;screen="map";save();render();notify("Блокада прорвана · путь открыт");
 showVictoryScreen({eyebrow:"БЛОКАДА ПРОРВАНА",title:"Путь открыт · 3 раунда пережиты",xp:0,silver:0,loot:[]},()=>showExpeditionMap());
 return true;
}
// Roadmap 36: deterministic chapter terrain, with paired tradeoffs on opening only.
 const CHAPTER_ENVIRONMENTS=Object.freeze({
  ash_wind:{id:"ash_wind",label:"Пепельный ветер",icon:"♨",handDelta:1,energyDelta:-1,description:"+1 карта / −1 энергия на первом ходу"},
  flooded_hall:{id:"flooded_hall",label:"Затопленный зал",icon:"≈",handDelta:-1,energyDelta:1,description:"−1 карта / +1 энергия на первом ходу"}
 });
 function chapterEnvironmentForNode(c,map,node){
  const run=c?.run,floor=Number(map?.stage),chapterId=Number(map?.biome?.chapterId),bossEvery=Math.max(1,Number(balance?.map?.boss_every)||10);
  if(!run||!node||node.status==="cleared"||node.type!=="battle"||!["standard","danger"].includes(node.routeId)||!Number.isInteger(floor)||floor%bossEvery===0||window.TowerboundObjectives?.objectiveAvailable(floor)||window.TowerboundExpeditionMap?.blockadeAvailable(map,node)||run.pendingTrial||run.pendingChampion||run.dailyChallengeActive||run.stage?.autoReplay||run.stage?.temporaryEncounterType||eventTypeForStage(c,floor)||trainingSession||guildRaid||dailyBossSession||towerFloorSession)return null;
  const id=chapterId===2&&floor>=51&&floor<=100&&node.terrain==="ash"?"ash_wind":chapterId===3&&floor>=101&&floor<=150&&node.terrain==="marsh"?"flooded_hall":null;
  return id?{...CHAPTER_ENVIRONMENTS[id],chapterId,floor,mapSeed:String(map.seed),nodeId:node.id}:null;
 }
 function assignChapterEnvironment(c,map,node){
  const env=chapterEnvironmentForNode(c,map,node),stage=c?.run?.stage;
  if(!stage)return;
  stage.chapterEnvironment=env&&stage.expedition&&!stage.expeditionFinal&&Number(stage.stage)===env.floor?{id:env.id,chapterId:env.chapterId,floor:env.floor,mapSeed:env.mapSeed,nodeId:env.nodeId,encounterIndex:Number(stage.expeditionEncounterIndex)||0,applied:false}:null;
 }
 function chapterOpeningDraw(c){
  const stage=c?.run?.stage,map=c?.run?.expeditionMap,marker=stage?.chapterEnvironment,node=map&&window.TowerboundExpeditionMap?.getNode(map,map.currentNodeId);
  if(!marker||marker.applied||!stage.expedition||stage.expeditionFinal||stage.boss||stage.mobs?.some(m=>m.type!=="normal")||battle?.guildRaid||battle?.dailyBoss||battle?.towerFloor||node?.status!=="current")return 5;
  const env=chapterEnvironmentForNode(c,map,node);
  if(!env||marker.id!==env.id||marker.chapterId!==env.chapterId||marker.floor!==env.floor||Number(stage.stage)!==env.floor||marker.mapSeed!==env.mapSeed||marker.nodeId!==env.nodeId||marker.encounterIndex!==Number(stage.expeditionEncounterIndex)||marker.encounterIndex<1)return 5;
  marker.applied=true;
  const draw=5+env.handDelta,energy=Number(c.currentEnergy)+env.energyDelta,relicDraw=Math.max(0,Number(stage.relicStartingDraw)||0);
  // Both sides must be possible before changing either; preserve earned extra relic cards.
  const possible=Number.isFinite(energy)&&energy>=1&&energy<=Math.max(5,currentEnergyLimit(c))&&c.deck.length>=draw+relicDraw&&draw+relicDraw<=10;
  battle.chapterEnvironment={...marker,active:possible,openingHand:possible?draw:5,openingEnergy:possible?energy:c.currentEnergy};
  if(!possible){logCombatEvent(env.label+" · условие не применено","#c9ad8b");return 5;}
  c.currentEnergy=energy;
  battle.energyCapacity=Math.max(currentEnergyLimit(c),energy);
  logCombatEvent(env.label+" · "+env.description,"#b8d5d6");
  return draw;
 }
 function chapterEnvironmentMarkup(){
  const env=battle?.chapterEnvironment,profile=env&&CHAPTER_ENVIRONMENTS[env.id];if(!profile||Number(battle.round)!==1)return "";
  const label=env.active?profile.description+" · "+env.openingHand+" базовых карт, "+env.openingEnergy+" энергии":"Без эффекта · условия не выполнены";
  return '<span class="tb-fight-objective tb-chapter-environment" data-chapter-environment="'+esc(env.id)+'" aria-label="'+esc(profile.label+" · "+label)+'" title="'+esc(profile.label+" · "+label)+'"><b>'+profile.icon+' '+esc(profile.label)+'</b><small>'+esc(env.active?profile.description:"Без эффекта")+'</small></span>';
 }
// Roadmap 35: a single, deterministic optional environmental defense action.
 // The stage record is authoritative, independent of DOM and card piles.
 function arenaObjectContext(c){
  const run=c?.run,stage=run?.stage,map=run?.expeditionMap,API=window.TowerboundExpeditionMap,node=map&&API?.getNode(map,map.currentNodeId),floor=Number(stage?.stage),bossEvery=Math.max(1,Number(balance?.map?.boss_every)||10);
  if(!c||!battle||battle.characterId!==c.id||!stage?.expedition||stage.expeditionFinal||stage.boss||stage.autoReplay||stage.temporaryEncounterType||!map||Number(map.stage)!==floor||floor<6||floor%bossEvery===0||floor%3===0||node?.status!=="current"||node.type!=="battle"||!["standard","danger"].includes(node.routeId)||API.blockadeAvailable(map,node)||battle.alternativeWin||battle.objective||battle.prisonerRescue||battle.chapterEnvironment||run.pendingTrial||run.pendingChampion||run.dailyChallengeActive||eventTypeForStage(c,floor)||trainingSession||guildRaid||dailyBossSession||towerFloorSession||battle.guildRaid||battle.dailyBoss||battle.towerFloor||stage.mobs?.some(m=>m.type!=="normal"))return null;
  let hash=2166136261;for(const letter of String(map.seed)+":arena-object:"+node.id){hash^=letter.charCodeAt(0);hash=Math.imul(hash,16777619);}
  if((hash>>>0)%8!==0)return null;
  const encounterIndex=Number(stage.expeditionEncounterIndex)||0;
  if(!encounterIndex)return null;
  return {stage,id:JSON.stringify([c.id,run.id||"run",floor,map.seed,node.id,encounterIndex]),mapSeed:map.seed,nodeId:node.id,encounterIndex};
 }
 function assignArenaObject(c,plan){
  const ctx=arenaObjectContext(c);if(!ctx||Number(plan?.stage)!==Number(ctx.stage.stage))return null;
  if(ctx.stage.arenaObject)return currentArenaObject(c);
  ctx.stage.arenaObject={id:ctx.id,kind:"guard_crystal",mapSeed:ctx.mapSeed,nodeId:ctx.nodeId,encounterIndex:ctx.encounterIndex,cost:1,used:false};
  return ctx.stage.arenaObject;
 }
 function currentArenaObject(c=live()){
  const ctx=arenaObjectContext(c),o=ctx?.stage.arenaObject;
  return o&&o.id===ctx.id&&o.mapSeed===ctx.mapSeed&&o.nodeId===ctx.nodeId&&o.encounterIndex===ctx.encounterIndex&&o.kind==="guard_crystal"&&o.cost===1&&typeof o.used==="boolean"?o:null;
 }
 function arenaObjectCard(){return{id:"arena_guard_crystal",name:"Защитный кристалл",classId:"common",type:"skill",cost:1,arenaObjectAction:true,effects:{block:6}};}
 function previewArenaObject(c=live(),allowAnimation=false){
  const o=currentArenaObject(c);if(!o||o.used)return null;
  const card=arenaObjectCard(),price=tacticalPrice(card,c,battle),block=previewArmor(c,cardEffects(card),engine.getCombatStats(c),undefined,battle,readTreeCache(c));
  const lock=screen!=="battle"||battle.actor?.type!=="player"||!battle.isPlayerTurn||battle.paused||battle.busy||(!allowAnimation&&battle.isCardAnimating)||battle.enemyQueueState||battle.pendingCardChoice?"Доступен в свой ход":(Number(battle.cardsPlayedThisTurn)||0)>=20?"Лимит действий за ход":Number(c.run.playerHp)<=0||!(battle.enemies||[]).some(e=>e.alive&&e.hp>0)?"Бой завершён":Number(c.currentEnergy)<price.cost?"Недостаточно энергии":"";
  return{id:o.id,cost:price.cost,block,lock};
 }
 function activateArenaObject(id,hapticTicket=null){
  const plan=previewArenaObject();if(!plan||plan.id!==id||plan.lock)return false;
  return playCard(-1,hapticTicket,"default",null,id);
 }
 function resolveArenaObject(id){
  const c=live(),plan=previewArenaObject(c,true),o=currentArenaObject(c);
  if(!plan||plan.id!==id||plan.lock||!o)return false;
  // Same accepted card-action transaction/armor formula, but never a collected card
  // or a trigger of hidden class, card discount, combo, or reward mechanics.
  c.currentEnergy-=plan.cost;o.used=true;battle.cardsPlayedThisTurn=(Number(battle.cardsPlayedThisTurn)||0)+1;
  battle.cardBlock=(Number(battle.cardBlock)||0)+plan.block;
  showFloatingText("player","ЩИТ +"+plan.block,"#78c9ff");pulseCombatActor("player","armor");playSfx("block");
  logCombatEvent("Защитный кристалл · +"+plan.block+" брони","#78c9ff");
  return true;
 }
 function arenaObjectMarkup(c){
  const o=currentArenaObject(c);if(!o)return "";
  const p=previewArenaObject(c),label=o.used?"Кристалл исчерпан":p?"Защитный кристалл · 1 энергия · +"+p.block+" брони"+(p.lock?" · "+p.lock:""):"Защитный кристалл";
  return '<button type="button" class="tb-arena-object'+(o.used?' is-used':'')+'" data-arena-object="'+esc(o.id)+'" aria-label="'+esc(label)+'" title="'+esc(label)+'" '+(!p||p.lock?'disabled':'')+'><span class="tb-crystal-glyph" aria-hidden="true">◆</span><span class="tb-crystal-copy">'+(o.used?'Исчерпан':'Кристалл')+'<small>'+(o.used?'—':'1 энергия · +'+p.block+' щит')+'</small></span></button>';
 }
function rollBattleObjective(c,plan,path){
  const O=window.TowerboundObjectives;if(!O||!battle||c.run.stage?.autoReplay)return;
  const stage=Number(plan.stage);
  battle.path=path?{id:path.id,label:path.label,reward:!!path.reward}:null;
  const map=c.run.expeditionMap,node=map&&window.TowerboundExpeditionMap?.getNode(map,map.currentNodeId);
  if(c.run.stage?.expedition&&!c.run.stage.expeditionFinal&&node?.status==="current"&&Number(map.stage)===stage&&!battle.guildRaid&&!battle.dailyBoss&&!battle.towerFloor)battle.alternativeWin=blockadeForNode(c,map,node);
  const activeOath=map?.living?.combat?.oath,routeGoal=map?.living?.combat?.flight?.goal;
  const eliteEncounter=(plan.mobs||c.run.stage?.mobs||[]).some(mob=>mob?.type==="elite");
  if(!routeGoal&&!(activeOath&&!activeOath.failed)&&eliteEncounter&&!c.run.pendingTrial&&!c.run.pendingChampion&&!battle.guildRaid&&gameRandom()<0.2){
   battle.objective={id:"rescue",label:"Спасти пленника",limit:5,description:"Победи элитного противника за 5 раундов, чтобы освободить пленника."};battle.prisonerRescue=true;notify("В зале пленник в цепях! Победи элиту за 5 раундов, чтобы спасти его.");
  }else if(!routeGoal&&!(activeOath&&!activeOath.failed)&&O.objectiveAvailable(stage)&&!c.run.pendingTrial&&!c.run.pendingChampion&&!eventTypeForStage(c,stage)&&!battle.guildRaid){
   const encounter=battle.enemies||plan.mobs||c.run.stage?.mobs||[],deck=[...(c.deck||[]),...(c.hand||[]),...(c.discard||[])];
   battle.objective=O.roll(stage,encounter.length||1,gameRandom,{summoner:encounter.some(enemy=>enemy.tactic==="summoner"),canBlock:deck.filter(card=>Number(cardEffects(card).block)>0).length>=2});
  }
  battle.objectiveStats={hpStart:Number(c.run.playerHp)||0,damageTaken:0,cardsPlayed:0,potionUsed:false,summons:0,fullBlocks:0};battle.cardFloorBefore=cardUnlockFloor(c);assignArenaObject(c,plan);
 }
function objectiveStatsNow(c){const stats=battle?.objectiveStats||{};return{round:Number(battle?.round)||1,hpStart:stats.hpStart,damageTaken:stats.damageTaken,summons:stats.summons||0,fullBlocks:stats.fullBlocks||0,hpNow:Number(c?.run?.playerHp)||0,maxHp:engine.maxHp(c),cardsPlayed:stats.cardsPlayed||0,potionUsed:!!stats.potionUsed};}
function damagePlayerHp(c,amount){
  const before=Math.max(0,Number(c?.run?.playerHp)||0),after=Math.max(0,before-Math.max(0,Number(amount)||0));
  c.run.playerHp=after;
  if(battle?.objectiveStats)battle.objectiveStats=window.TowerboundCombatDepth.recordDamage(battle.objectiveStats,before,after);
  if(before>after&&battle?.actor?.type==="enemy"&&window.TowerboundHaptics)tactileFeedback("hit");
  return before-after;
 }
function announceCardUnlocks(c){
  const U=window.TowerboundCardUnlocks;if(!U||!battle||!Number.isFinite(Number(battle.cardFloorBefore)))return;
  const classId=cardClassFor(c),pool=Object.values(CARD_DATABASE).filter(card=>(card.classId==="common"||card.classId===classId)&&(!card.branchId||(!!c.branch&&card.branchId===c.branch))&&card.type!=="curse"&&card.type!=="status"&&!card.effects?.unplayable);
  const fresh=U.newlyUnlocked(pool,battle.cardFloorBefore,cardUnlockFloor(c));
  if(fresh.length){const text="Новые карты в наградах: "+fresh.length;notify(text);logExpeditionEvent(text,"#9fe3ff");}
 }
function resolveBattleObjective(c,stage){
  const O=window.TowerboundObjectives;if(!O||!battle)return;
  if(battle.prisonerRescue){const failed=O.failed(battle.objective,objectiveStatsNow(c));battle.livingRescueResult=failed?'lost':'saved';c.run.liraRescueOutcome={id:Date.now(),result:battle.livingRescueResult,stage:Number(stage)||Number(battle.stage)||1};}
  if(c.run.bonusReward)return;
  if(battle.objective?.livingRoute&&!battle.prisonerRescue)return;
  if(battle.objective){
   if(O.failed(battle.objective,objectiveStatsNow(c))){notify("Цель не выполнена · "+battle.objective.label);}
   else{const full=buildTrialRewardChoices(c,stage);c.run.bonusReward={champion:false,objective:true,label:battle.objective.label,choices:battle.path?.reward?full:O.objectiveChoices(full)};notify("Цель выполнена · "+battle.objective.label);return;}
  }
  if(battle.path?.reward)c.run.bonusReward={champion:false,risk:true,label:battle.path.label,choices:buildTrialRewardChoices(c,stage)};
 }
// Living combat policy is seeded by the actual expedition encounter, never UI animation.
const LT_ADVENTURE_FEATURES=["burden","burden-delivery","debt","hunt","cursed","guide","blacksmith","riddle","lore","class","lira","rival"];
function livingCombatContext(c,map,node,stage=c?.run?.stage){
 const API=window.TowerboundExpeditionMap;
 return {mapSeed:map?.seed,floor:Number(map?.stage),nodeId:node?.id,encounterIndex:Number(stage?.expeditionEncounterIndex),expedition:stage?.expedition===true,final:stage?.expeditionFinal===true,temporary:!!stage?.temporaryEncounterType,guild:!!guildRaid,daily:!!dailyBossSession||!!c?.run?.dailyChallengeActive,endless:!!towerFloorSession||!!trainingSession,autoReplay:!!stage?.autoReplay,champion:!!c?.run?.pendingChampion,portal:node?.type==="event"&&node?.eventKind==="destroy_portal",trial:!!c?.run?.pendingTrial,blockade:!!blockadeForNode(c,map,node),branchEligible:!!API?.livingVictoryTarget?.(map,node),canBlock:[...(c?.deck||[]),...(c?.hand||[]),...(c?.discard||[])].filter(card=>Number(cardEffects(card).block)>0).length>=2,canRescue:node?.type==="elite"&&!node.secretFloor&&!c?.run?.pendingChampion&&!c?.run?.pendingTrial,firstClear:Number(map?.stage)>Number(c?.progress?.highestEver||0)};
}
function adventureContext(c){return {classId:c?.classId,silver:Number(c?.silver)||0,hp:Number(c?.run?.playerHp)||0,maxHp:engine.maxHp(c),loreIds:window.TowerboundLivingAdventures?.getLoreFragments?.(c).map(f=>f.id)||[],features:LT_ADVENTURE_FEATURES};}
function ensureLivingTrials(c,map){
 if(!c||map?.living?.version!==1||c.run.expeditionMap!==map||trainingSession||guildRaid||dailyBossSession||towerFloorSession||c.run.stage?.temporaryEncounterType)return false;
 const C=window.TowerboundLivingCombatRules,A=window.TowerboundLivingAdventures;
 const old=map.living.combat;C?.ensure?.(map);const changed=!old&&!!map.living.combat;
 const a=A?.ensure?.(map,{questEnabled:true});return changed||!!a?.changed;
}
function prepareLivingTrials(c,plan){
 const API=window.TowerboundExpeditionMap,C=window.TowerboundLivingCombatRules,A=window.TowerboundLivingAdventures,map=c?.run?.expeditionMap,stage=c?.run?.stage,node=API?.getNode(map,map?.currentNodeId);
 if(!C||!node||!map?.living||!stage?.expedition||stage.temporaryEncounterType||!map.living.combat)return null;
 const ctx=livingCombatContext(c,map,node,stage);
 const flight=C.beginEncounter(map,node,ctx);if(!flight){C.invalidateOath(map,node,ctx);return null;}
 const effects=C.openingEffects(map,node,ctx),adventure=A?.battlePlan?.(map,node);
 const signature=String(map.seed)+":"+node.id+":"+ctx.encounterIndex;
 if(stage.livingPreparationKey!==signature){
  for(const mob of stage.mobs||[]){
   if(adventure){mob.trialHpMultiplier=(Number(mob.trialHpMultiplier)||1)*adventure.hpMultiplier;mob.trialDamageMultiplier=(Number(mob.trialDamageMultiplier)||1)*adventure.damageMultiplier;}
   if(ctx.final&&effects?.guardianHpMultiplier<1)mob.trialHpMultiplier=(Number(mob.trialHpMultiplier)||1)*effects.guardianHpMultiplier;
   if(!ctx.final&&(node.livingWorld==="reflection"||node.livingWorld==="both"&&map.living.world==="reflection")){const echo=C.planEcho(map,node,mob,ctx);if(echo){mob.tactic=echo.tactic;mob.livingEcho=true;}}
  }
  stage.livingPreparationKey=signature;
 }
 plan.mobs=stage.mobs;
 return {ctx,flight,effects,adventure,map,node};
}
function applyLivingTrialOpening(c,prepared){
 if(!prepared||!battle)return;
 const {effects,adventure,map,node,ctx,flight}=prepared,C=window.TowerboundLivingCombatRules;
 if(effects){battle.cardBlock+=Number(effects.block)||0;if(effects.draw)drawCards(effects.draw);battle.strength=(Number(battle.strength)||0)+(Number(effects.strength)||0);battle.dexterity=(Number(battle.dexterity)||0)+(Number(effects.dexterity)||0);if(effects.weak&&battle.enemy)trackStatusValue(battle.enemy,"weak",(Number(battle.enemy.weak)||0)+effects.weak,"Святилище");C.markOpeningApplied(map,node,ctx);}
 if(adventure?.openingBlock)battle.cardBlock+=adventure.openingBlock;
 if(flight.goal){
  const g=flight.goal,limit=({swift:3,potionless:0,guard_master:1,vitality:20,rescue:5})[g.id];
  battle.objective={...g,limit,basis:g.id==="vitality"?"start":undefined,livingRoute:true};
  battle.prisonerRescue=g.id==="rescue";
 }
 if(flight.goal)logCombatEvent("Цель пути · "+flight.goal.description,"#e6b978");
 if(adventure?.sources?.length)logCombatEvent("Последствия маршрута: "+adventure.sources.map(x=>({artifact:"ноша",debt:"долг",pursuer:"преследователь","smith-guard":"подготовка","smith-edge":"заточка","lira-deal":"сделка"}[x]||"испытание")).join(", "),"#d3a1de");
 if(effects?.guardianHpMultiplier<1)logCombatEvent("Печати ослабили хранителя · здоровье −"+Math.round((1-effects.guardianHpMultiplier)*100)+"%","#e6b978");
 if((battle.enemies||[]).some(x=>x.livingEcho))logCombatEvent("Эхо отражения · новая тактика противника","#d3a1de");
 if(effects?.weak)planEnemyIntents();
}
function livingTrialReceipt(c,map,node,verifiedBattle,ctx,won,stageComplete,firstClear){
 const C=window.TowerboundLivingCombatRules;if(!C||!map?.living?.combat||!node||!ctx||!verifiedBattle)return null;
 return C.settleBattle(map,node,{...ctx,won,stageComplete,firstClear,round:Number(verifiedBattle.round),objectiveStats:verifiedBattle.objectiveStats,prisonerRescue:verifiedBattle.prisonerRescue===true,objectiveId:verifiedBattle.objective?.id,rescueOutcome:verifiedBattle.livingRescueResult||null});
}
function beginExpeditionBattle(plan){
  const c=live();if(!c||!plan||expeditionBattleStarting)return;
  expeditionBattleStarting=true;
  // Remove modal layers in the click task, then give the browser a paint opportunity
  // before replacing the map with the battle. A single RAF that both removes the overlay
  // and renders the arena can be composited as one frame on mobile Safari, leaving a stale
  // event layer over a correctly-created battle until refresh.
  document.querySelector(".tb-map-event-overlay")?.remove();
  document.querySelector(".tb-expedition-overlay")?.remove();
  document.body.classList.remove("tb-expedition-map-open");
  const globalNav=document.getElementById("tbGlobalBottomNav");
  if(globalNav)globalNav.style.display="";
  const start=()=>{
   try{
    const current=live();if(!current||current.id!==c.id)return;
    clearPendingTurnTimer();
    // Event-combat nodes are launched from a modal stacked above the expedition map.
    // Close both layers before painting the battle; otherwise the map can remain above
    // the arena on mobile Safari until a refresh makes the battle visible.
    document.querySelector(".tb-map-event-overlay")?.remove();
    document.querySelector(".tb-expedition-overlay")?.remove();
    document.body.classList.remove("tb-expedition-map-open");
    const globalNav=document.getElementById("tbGlobalBottomNav");
    if(globalNav)globalNav.style.display="";
    applyEventEncounter(current,plan);applyTeamTactics(current,plan);
    const livingPrep=prepareLivingTrials(current,plan);
    battle={characterId:current.id,stage:plan.stage,count:plan.count||1,ancientSetPieces:Math.max(0,Math.min(4,Number(current.run.stage?.relicSetPieces)||0)),enemies:null,targetIndex:0,enemy:null,enemyHp:0,enemyMax:0,shield:0,actor:{type:"player",id:"player",name:current.name},isPlayerTurn:true,playerTurnCount:0,round:1,cardsPlayedThisTurn:0,cardBlock:0,busy:false,paused:false,isCardAnimating:false,enemyQueueToken:0,enemyQueueState:null,actionDamageLedger:{},combatLog:[],comboProgress:{},bossDeadlineTurns:null};
    resetCardBattle(current);prepareEquipmentEnergyForBattle(current);drawCards(chapterOpeningDraw(current));loadBattleEnemy();rollBattleObjective(current,plan,null);applyLivingTrialOpening(current,livingPrep);screen="battle";applyRelicOpening(current);noteSelectedDeckDiscoveries(current,plan.stage);save();render();
   }catch(error){
    battle=null;screen="map";
    try{render();}catch(renderError){console.error("[Towerbound] expedition fallback render failed",renderError);}
    notify(error?.message||"Не удалось открыть новый бой");
    console.error("[Towerbound] expedition encounter failed",error);
   }finally{expeditionBattleStarting=false;}
  };
  // Wait one full frame after closing the modal so its removal can be painted before
  // the battle DOM is mounted. Keep a timer fallback for browsers that skip RAF in overlays.
  let startDispatched=false;
  const dispatchStart=()=>{if(startDispatched)return;startDispatched=true;clearTimeout(startFallback);start();};
  const startFallback=setTimeout(dispatchStart,180);
  if(typeof requestAnimationFrame==="function"){
   requestAnimationFrame(()=>requestAnimationFrame(dispatchStart));
  }else dispatchStart();
 }
 function isPendingPortalCombat(c,map,node){
  return node?.type==="event"&&node.eventKind==="destroy_portal"&&c.run.pendingChampion?.portalRift===true&&Number(c.run.pendingChampion.stage)===Number(map.stage)&&!!c.run.stage?.expedition;
 }
 function showExpeditionMap(){
  const c=live(),API=window.TowerboundExpeditionMap;if(!c||!API){notify("Карта экспедиции пока недоступна");return;}
  if(autoReplayDead(c)){stopAutoReplay();battle=null;screen="death";save();render();return;}
  if(!battle&&screen==="map"&&pumpRewardFlow(c))return;
  if(c.run.stage?.autoReplay){if(!battle&&!restoreSavedBattle(c)){beginStage();return;}if(battle?.characterId===c.id){battle.paused=false;screen="battle";render();if(battle.actor?.type==="enemy"&&battle.enemyQueueState)resumeEnemyTurnQueue(250);return;}}
  if(!prepareBattleDeckForNewRun(c,true))return;
  try{
   let run=c.run;
   // An unfinished encounter is authoritative. Selecting another unlocked
   // floor must not replace the live expedition map or discard its receipts.
   const activeFloor=Number(run.stage?.stage);
   if(Number.isInteger(activeFloor)&&activeFloor>0&&Number(selectedStage)!==activeFloor){
    selectedStage=activeFloor;
    notify("Сначала заверши текущий этаж "+activeFloor+" · маршрут сохранён");
   }
   const previousAttempts=run.expeditionMapAttempts||{};
   run.expeditionMapAttempts=previousAttempts;
   let map=run.expeditionMap;
   if(map&&Number(map.stage)===Number(selectedStage)&&map.completed&&!run.stage&&(Number(c.progress?.currentStage||0)>Number(selectedStage)||(Number(selectedStage)===Number(balance.map.total_stages)&&Number(c.progress?.highestEver||0)>=Number(selectedStage)))){
    const key=String(selectedStage);
    run.expeditionMapAttempts[key]=Math.max(0,Number(run.expeditionMapAttempts[key])||0)+1;
   }
   if(!run.stage){
    const current=map&&API.getNode(map,map.currentNodeId);
    if(current?.status==="current"&&current.secretFloor&&API.validSecretFloorNode(map,current)&&engine.hasSecretFloorReceipt(c.id,Number(map.stage))){completeLivingCurrentNode(c,map);}
    else if(current?.status==="current"&&["battle","elite","boss"].includes(current.type)){
     current.status="locked";
     const previous=current.secretFloor?API.getNode(map,current.secretFrom):current.layer===0?map.start:current.type==="boss"?(map.nodes.find(node=>node.routeId===map.selectedRouteId&&node.next.includes("boss"))||map.start):map.nodes.find(node=>node.routeId===current.routeId&&node.layer===current.layer-1);
     const history=map.living?.path,prior=Array.isArray(history)&&history.at(-1)===current.id?API.getNode(map,history.at(-2)):null;
     if(prior?.status==="cleared"){history.pop();map.currentNodeId=prior.id;}else map.currentNodeId=previous?.id||"start";
     map.completed=false;
    }
    engine.beginStage(c.id,selectedStage);
    // beginStage may replace the run object when it opens a fresh run; keep writes on the live object.
    run=c.run;run.expeditionMapAttempts=run.expeditionMapAttempts||previousAttempts;map=run.expeditionMap;
    // Keep the map seed and all room actions tied to the floor the engine
    // actually opened, even if a future engine entry point redirects it.
    selectedStage=Number(run.stage?.stage)||selectedStage;
   }
   const current=map&&API.getNode(map,map.currentNodeId);
   if(!battle&&run.stage&&Number(map?.stage)===Number(selectedStage)&&current?.status==="current"&&current.secretFloor&&API.validSecretFloorNode(map,current)&&engine.hasSecretFloorReceipt(c.id,Number(map.stage))){
    // A prior receipt is authoritative even if the UI was interrupted before the
    // side node was cleared. Never open a second fight or grant another reward.
    completeLivingCurrentNode(c,map);delete run.stage.uiBattleSnapshot;save();renderExpeditionMap();return;
   }
   if(run.stage&&Number(map?.stage)===Number(selectedStage)&&current?.status==="current"&&(["battle","elite","boss"].includes(current.type)||isPendingPortalCombat(c,map,current))){
    if(battle&&battle.characterId===c.id){battle.paused=false;screen="battle";render();if(battle.actor?.type==="enemy"&&battle.enemyQueueState)resumeEnemyTurnQueue(250);return;}
    if(restoreSavedBattle(c)){screen="battle";render();if(battle?.actor?.type==="enemy"&&battle.enemyQueueState)resumeEnemyTurnQueue(250);return;}
    run=c.run;map=run.expeditionMap;
    if(run.stage&&current.status==="current"){
     const final=current.type==="boss",actualBoss=final&&Number(map.stage)%Math.max(1,Number(balance.map.boss_every)||10)===0,kind=actualBoss?"boss":final||current.type==="elite"||isPendingPortalCombat(c,map,current)?"elite":"normal";
     const exhausted=(run.stage.mobs||[]).length>0&&(run.stage.killedIndices||[]).length>=(run.stage.mobs||[]).length;
     const plan=!run.stage.expedition||!!run.stage.expeditionFinal!==final||exhausted||(current.secretFloor&&run.stage.secretFloorNodeId!==current.id)?engine.setExpeditionEncounter(c.id,kind,final,actualBoss):run.stage;
     beginExpeditionBattle(plan);return;
    }
   }
   const attempt=Math.max(0,Number(run.expeditionMapAttempts[String(selectedStage)])||0);
   const mapSeed=String(c.id)+":"+selectedStage+":"+String(run.id||"run")+":attempt:"+attempt;
   if(!map||map.version!==API.VERSION||map.seed!==mapSeed||Number(map.stage)!==Number(selectedStage)){
    map=API.createMap(selectedStage,mapSeed,{bossEvery:Number(balance.map.boss_every)||10,attempt,chapters:balance.chapters?.chapters,secretFloorAvailable:!trainingSession&&!guildRaid&&!dailyBossSession&&!towerFloorSession&&engine.canUseSecretFloor(c.id,Number(selectedStage))});
    run.expeditionMap=map;
   }
   save();renderExpeditionMap();
  }catch(error){notify(error.message||"Не удалось открыть карту этажа");}
 }
 // Run-local evolution profile; never use a temporary hero or a prior run's receipts.
 function livingEvolutionProfile(c,map,create=false){
  const E=window.TowerboundLivingEvolution;
  if(!E||!c?.run||c.run.expeditionMap!==map||map?.living?.version!==1||trainingSession||guildRaid||dailyBossSession||towerFloorSession||c.run.stage?.temporaryEncounterType)return null;
  const key=String(c.run.id||c.run.startedAt||"legacy"),existing=c.run.livingEvolutionProfile;
  if(existing?.runId===key&&existing.data&&typeof existing.data==="object")return {data:existing.data,created:false};
  if(!create)return null;
  c.run.livingEvolutionProfile={runId:key,data:E.createProfile()};
  return {data:c.run.livingEvolutionProfile.data,created:true};
 }
 function ensureLivingEvolution(c,map){
  const E=window.TowerboundLivingEvolution;if(!E)return false;
  try{const profile=livingEvolutionProfile(c,map,true);if(!profile)return false;
   const first=E.ensure(map,profile.data),front=E.frontier(map,profile.data);
   return !!(profile.created||first?.changed||front?.changed);
  }catch(error){console.warn("[TowerBound] route evolution initialization failed",error);return false;}
 }
 function completeLivingCurrentNode(c,map,outcome="completed",detail={}){
  const API=window.TowerboundExpeditionMap,E=window.TowerboundLivingEvolution,node=API?.getNode(map,map?.currentNodeId);
  if(!API||!node)return null;
  const pending=node.status==="current",done=API.completeCurrentNode(map);
  if(!done||!pending||done.status!=="cleared"||!E)return done;
  const A=window.TowerboundLivingAdventures;
  if(A&&map.living?.adventures&&map===c?.run?.expeditionMap&&!trainingSession&&!guildRaid&&!dailyBossSession&&!towerFloorSession&&!c.run.stage?.temporaryEncounterType){
   const normalized=["merchant_bought","event_investigated","left","merchant_left","event_left","blockade_completed"].includes(outcome)||outcome==="specialization_blessed"?"completed":outcome;
   const result=A.complete(map,done,{outcome:normalized,prisonerRescued:detail.prisonerRescued===true});
   for(const notice of result?.notices||[])logExpeditionEvent(notice,"#d3a1de");
  }
  try{const profile=livingEvolutionProfile(c,map,true);if(profile){
   const previous=new Set(map.living.evolution?.notices||[]);
   const result=E.complete(map,done.id,profile.data,{outcome,world:map.living.world});
   for(const notice of result?.notices||[]){if(result?.changed&&typeof notice==="string"&&!previous.has(notice))logExpeditionEvent(notice,"#dbc58c");}
  }}catch(error){console.warn("[TowerBound] route evolution receipt failed",error);}
  if(outcome==="portal_sealed"&&window.TowerboundLivingCombatRules?.recordPreparation?.(map,done,{kind:"seal",outcome:"portal_sealed",actual:true}))logExpeditionEvent("Печать хранителя ослаблена · −5% здоровья финальной цели","#dbc58c");
  return done;
 }
 // Preview selection is presentation-only. Only the existing expedition entry
 // handler commits the chosen node, preserving event and encounter receipts.
 let livingPreview=null;
 function renderLivingExpeditionMap(c,map,specialEventReady,existingOverlay=null,previewOnly=false){
  const API=window.TowerboundExpeditionMap,V=window.TowerboundLivingTowerView;
  const current=API.getNode(map,map.currentNodeId),choices=API.availableNodes(map).filter(n=>!n.secretFloor||engine.canUseSecretFloor(c.id,Number(map.stage)));
  const world=map.living.world;
  if(!livingPreview||livingPreview.map!==map||livingPreview.world!==world||!choices.some(n=>n.id===livingPreview.id)){
   const preferred=choices.find(n=>n.livingVictory)||choices.find(n=>n.routeId==="standard")||choices[0];
   livingPreview={map,world,id:preferred?.id||null};
  }
  const selected=choices.find(n=>n.id===livingPreview.id)||null;
  const route=(map.living.path||["start"]).map(id=>API.getNode(map,id)).filter(Boolean);
  const location=arenaLocationForStage(map.stage);
  const gate=engine.gateAt?.(map.stage);
  const C=window.TowerboundLivingCombatRules,A=window.TowerboundLivingAdventures,trialState=map.living.combat;
  const plannedGoal=selected&&trialState?C?.previewGoal?.(map,selected,livingCombatContext(c,map,selected)):null;
  const goal=plannedGoal?"Цель: "+plannedGoal.description+" — открыть тайник":!trialState&&selected&&API.livingVictoryTarget(map,selected)&&!blockadeForNode(c,map,selected)?"Цель: победить за 3 раунда — открыть тайник":null;
  const trials=trialState?{oath:trialState.oath,options:C.oathOptions(map,livingCombatContext(c,map,current)),adventures:A?.describe?.(map,choices,adventureContext(c)),ritual:selected?.type==="boss"?engine.livingRitualOffer?.(c.id):null}:null;
  const env=selected&&chapterEnvironmentForNode(c,map,selected),detail=selected&&blockadeForNode(c,map,selected)?BLOCKADE_DESCRIPTION:env?env.label+" · "+env.description:selected?.secretFloor?"Тайный зал: один элитный бой вместо обычного события":null;
  const mark=map.living.victoryFork&&current?.id===map.living.victoryFork.nodeId&&current?.status==="cleared";
  const chapter=Number(map.biome?.chapterId);
  const explorationNames={1:"Порог печатей",2:"Пепельные руины",3:"Залы собора",4:"Кузнечный зал",5:"Владения бездны"};
  const background=mark?"assets/ui/sections/reward-treasure-chest.jpg":world==="reflection"?"assets/ui/asset-polish/events/portal.webp":chapter===4?"assets/ui/sections/forge-lava-hall.jpg":map.biome?.background||location.src;
  let intelligence=null;try{const profile=livingEvolutionProfile(c,map);if(profile)intelligence=window.TowerboundLivingEvolution.describe(map,choices,profile.data);}catch(error){console.warn("[TowerBound] route intelligence unavailable",error);}
  const html=V.render({map,current,choices,selected,portrait:characterPortrait(c),background,location:explorationNames[chapter]||location.name,route,goal,detail,intelligence,trials,special:specialEventReady,canSwitch:current?.status==="cleared"&&!map.completed,bossName:gate?.name||"Врата",hp:Number(c.run.playerHp),maxHp:engine.maxHp(c)});
  if(existingOverlay?.isConnected){
   const parsed=document.createElement("template");parsed.innerHTML=html;
   const next=parsed.content.firstElementChild;
   if(previewOnly){
    // Browsing a choice must not replace already decoded backgrounds, cards,
    // or the full-screen surface. This avoids extra compositor layers on iOS.
    for(const card of existingOverlay.querySelectorAll(".tb-lt-card")){
     const picked=card.dataset.livingChoice===selected?.id;card.classList.toggle("selected",picked);card.setAttribute("aria-pressed",String(picked));
     const ref=[...next.querySelectorAll(".tb-lt-card")].find(x=>x.dataset.livingChoice===card.dataset.livingChoice);
     if(ref)card.querySelector("em").textContent=ref.querySelector("em").textContent;
    }
    for(const selector of [".tb-lt-route",".tb-lt-intelligence",".tb-lt-trials",".tb-lt-goal",".tb-lt-enter",".tb-lt-footer>small"]){
     const from=next.querySelector(selector),to=existingOverlay.querySelector(selector);
     if(from&&to){to.innerHTML=from.innerHTML;if(selector===".tb-lt-enter"){const id=from.getAttribute("data-expedition-node");if(id)to.setAttribute("data-expedition-node",id);else to.removeAttribute("data-expedition-node");to.disabled=from.disabled;}}
    }
   }else{
    const y=existingOverlay.querySelector(".tb-lt-content")?.scrollTop||0;
    existingOverlay.replaceChildren(next);
    const content=existingOverlay.querySelector(".tb-lt-content");if(content)content.scrollTop=y;
   }
   return;
  }
  const overlay=document.createElement("div");overlay.className="tb-expedition-overlay tb-living-tower";
  overlay.innerHTML=html;
  overlay.addEventListener("click",event=>{
   const button=event.target?.closest?.("button[data-living-choice],button[data-living-world],button[data-living-oath],button[data-living-ritual]");
   if(!button||button.disabled||!overlay.isConnected||live()!==c||c.run.expeditionMap!==map||document.querySelector(".tb-map-event-overlay,.tb-rest-node-overlay,.tb-victory-overlay"))return;
   event.preventDefault();event.stopPropagation();
   if(button.hasAttribute("data-living-ritual")){
    if(livingPreview?.id!=="boss"||trainingSession||guildRaid||dailyBossSession||towerFloorSession||battle)return;
    const offer=engine.livingRitualOffer?.(c.id);if(!offer)return;
    const result=engine.completeLivingRitual?.(c.id);if(!result)return;
    const conclusions=window.TowerboundLivingAdventures?.finishFloor?.(map,false)||[];
    overlay.remove();document.body.classList.remove("tb-expedition-map-open");document.getElementById("tbGlobalBottomNav")?.style.removeProperty("display");livingPreview=null;selectedStage=c.progress.currentStage;screen="map";save();render();
    logExpeditionEvent("Ритуал двух рун · этаж "+offer.floor+" завершён без убийства хранителя","#d9c28d");
    showVictoryScreen({eyebrow:"ЭТАЖ "+offer.floor+" ПРОЙДЕН",title:"Печать снята ритуалом",xp:result.xp,silver:result.silver,loot:result.loot,routeNotices:conclusions},()=>{});return;
   }else if(button.dataset.livingChoice){
    if(!API.availableNodes(map).some(n=>n.id===button.dataset.livingChoice&&(!n.secretFloor||engine.canUseSecretFloor(c.id,Number(map.stage)))))return;
    livingPreview={map,world:map.living.world,id:button.dataset.livingChoice};
   }else if(button.dataset.livingOath){
    const C=window.TowerboundLivingCombatRules,current=API.getNode(map,map.currentNodeId);
    if(!C?.selectOath(map,button.dataset.livingOath,livingCombatContext(c,map,current)))return;
    save();
   }else if(API.setLivingWorld(map,button.dataset.livingWorld)){livingPreview=null;save();}else return;
   renderLivingExpeditionMap(c,map,specialEventReady,overlay,!!button.dataset.livingChoice);
  });
  mountExpeditionOverlay(c,map,overlay);
 }
 function mountExpeditionOverlay(c,map,overlay){
  const API=window.TowerboundExpeditionMap;
  document.body.appendChild(overlay);
  document.body.classList.add("tb-expedition-map-open");
  document.getElementById("tbGlobalBottomNav")?.style.setProperty("display","none","important");
  if(pendingRestNode()&&!document.querySelector(".tb-rest-node-overlay"))showRestNodeOverlay("home");
  const pendingNode=API?.getNode?.(map,map.currentNodeId);
  // A passage carries no reward. Recovery is safe and idempotent.
  if(pendingNode?.status==="current"&&pendingNode.type==="passage"){completeLivingCurrentNode(c,map);save();renderExpeditionMap();return;}
  if(pendingNode?.status==="current"&&["treasure","cache","merchant"].includes(pendingNode.type)&&!document.querySelector(".tb-map-event-overlay"))showExpeditionNodeOverlay(pendingNode);
  if(pendingNode?.status==="current"&&pendingNode.type==="event"&&!document.querySelector(".tb-map-event-overlay")&&!isPendingPortalCombat(c,map,pendingNode))showExpeditionNodeOverlay(pendingNode);
 }
 function renderExpeditionMap(){
  const c=live(),API=window.TowerboundExpeditionMap,map=c?.run?.expeditionMap;if(!c||!API||!map)return;
  document.querySelector(".tb-expedition-overlay")?.remove();
  const specialEventReady=!!(eventTypeForStage(c,Number(map.stage))&&canOpenFloorEvent(c,Number(map.stage))&&!c.run.completedMapEvents?.includes(Number(map.stage)));
  if(window.TowerboundLivingTowerView&&API.enableLiving){
   if(API.enableLiving(map))save();
   if(map.living?.version===1){const evolutionChanged=ensureLivingEvolution(c,map),trialChanged=ensureLivingTrials(c,map);if(evolutionChanged||trialChanged)save();renderLivingExpeditionMap(c,map,specialEventReady);return;}
  }
  const assetBase="./art/assets/TowerBound_UI_Assets/";const v2=assetBase+"v2/";
  const width=640,height=Math.round(width*(1055/917)),positions=new Map(),available=new Set(API.availableNodes(map).filter(node=>!node.secretFloor||engine.canUseSecretFloor(c.id,Number(map.stage))).map(node=>node.id));
  const all=[map.start,...map.nodes,map.boss],discovered=new Set(map.discovered||["start",...available]);
  all.forEach(node=>{
   const p=node.position||{x:0.5,y:node.id==="start"?0.035:node.id==="boss"?0.965:(Number(node.layer)+1)/(map.eventCount+1)};
   const rawY=Math.max(0.12,Math.min(0.88,Number(p.y)||0.5));
   const y=node.id==="start"?0.055:node.id==="boss"?0.91:0.2+((rawY-0.12)/0.76)*0.64;
   positions.set(node.id,{x:Math.max(0.14,Math.min(0.86,p.x))*width,y:y*height});
  });
  const visible=all.filter(node=>discovered.has(node.id));
  const furthest=Math.max(0.08,...visible.map(node=>(positions.get(node.id).y/height)));
  const fogTop=Math.max(13,Math.min(91,Math.round((furthest*100)+7)));
  const seedValue=Array.from(String(map.seed||"")).reduce((value,char)=>((value*31)+char.charCodeAt(0))>>>0,17);
  const terrainMarkup=visible.filter(node=>node.type!=="start"&&node.type!=="boss").map((node,index)=>{
   const pos=positions.get(node.id),kind=node.terrain||["forest","ridge","marsh","ruins","ash"][(seedValue+index*11)%5],x=pos.x,y=pos.y+20;
   const glyphs={
    forest:'<path class="tb-atlas-glyph" d="M-25 7l10-19 10 19h-6l8 12h-24l8-12z M13 9l8-15 8 15h-5l6 9H12l6-9z"/>',
    ridge:'<path class="tb-atlas-glyph" d="M-38 12L-17-17 1 8 15-12 38 12 M-25 12l10-13 9 13"/>',
    marsh:'<path class="tb-atlas-glyph" d="M-38-2c12-15 23 14 36 0s25-14 40 0 M-31 12c12-14 23 14 36 0s25-14 34 0"/>',
    ruins:'<path class="tb-atlas-glyph" d="M-29 13V-9h9v22 M-7 13V-17h10v30 M17 13V-6h9v19 M-32-9h14 M-10-17H6 M14-6h14"/>',
    ash:'<path class="tb-atlas-glyph" d="M-38 11l13-21 10 12 13-21 12 21 9-11 19 20 M-19 13l8-7 8 7"/>',
    frost:'<path class="tb-atlas-glyph" d="M0-22v44 M-19-11l38 22 M-19 11l38-22 M-7-18l7 7 7-7 M-7 18l7-7 7 7"/>'
   }[kind]||'<path class="tb-atlas-glyph" d="M-28 10L0-16 28 10 M-18 10V-2h36v12"/>';
   return '<g class="tb-atlas-terrain tb-atlas-'+esc(kind)+'" transform="translate('+x+' '+y+')"><path class="tb-atlas-patch" d="M-48 1C-42-18-17-25 2-18S43-16 48 2 23 24 1 19-43 22-48 1Z"/>'+glyphs+'</g>';
  }).join("");
  const lines=[];
  visible.forEach(node=>(node.next||[]).forEach(id=>{
   if(!discovered.has(id))return;
   const a=positions.get(node.id),b=positions.get(id);if(!a||!b)return;
   const bend=(b.x-a.x)*0.22,curveX=(a.x+b.x)/2+bend,curveY=(a.y+b.y)/2;
   const d="M "+a.x+" "+a.y+" Q "+curveX+" "+curveY+" "+b.x+" "+b.y;
   const target=map.nodes.find(n=>n.id===id)||(id==="boss"?map.boss:null),passed=st=>st==="cleared"||st==="current",live=available.has(id)&&(node.status==="current"||node.status==="cleared"||node.id==="start"),done=passed(node.status)&&passed(target&&target.status)||(node.id==="start"&&passed(target&&target.status)),routeClass="is-route-"+String(target?.routeId||node.routeId||"standard");
   lines.push('<path class="tb-atlas-road-bed" d="'+d+'"/><path class="tb-atlas-road '+routeClass+" "+(live?'is-live':done?'is-done':'is-locked')+'" d="'+d+'"/><path class="tb-atlas-road-core '+routeClass+" "+(live?'is-live':done?'is-done':'is-locked')+'" d="'+d+'"/>');
  }));
  const ghostLines=[];
  all.forEach(node=>{
   const a=positions.get(node.id);

   (node.next||[]).forEach(id=>{
    const target=API.getNode(map,id);if((node.secretFloor&&!discovered.has(node.id))||(target?.secretFloor&&!discovered.has(id)))return;
    if(discovered.has(node.id)&&discovered.has(id))return;
    const b=positions.get(id);if(!a||!b)return;
    const bend=(b.x-a.x)*0.22;
    ghostLines.push('<path class="tb-atlas-ghost-road" d="M '+a.x+' '+a.y+' Q '+((a.x+b.x)/2+bend)+' '+((a.y+b.y)/2)+' '+b.x+' '+b.y+'"/>');
   });
  });
  const nodeIconArt={start:assetBase+"nodes/types/selected_marker.png",boss:v2+"boss.png",battle:v2+"battle.png",elite:v2+"elite.png",treasure:v2+"treasure.png",cache:v2+"cache.png",rest:v2+"rest.png",event:v2+"event.png",merchant:v2+"merchant.png",passage:v2+"passage.png"};
  const ghostNodeMarkup=all.filter(node=>!node.secretFloor&&!discovered.has(node.id)&&node.type!=="boss"&&positions.has(node.id)).map(node=>{const pos=positions.get(node.id),src=nodeIconArt[node.type]||nodeIconArt.event;return '<span class="tb-expedition-node-ghost is-'+esc(node.type)+'" style="left:'+((pos.x/width)*100)+'%;top:'+((pos.y/height)*100)+'%"><img src="'+esc(src)+'" alt="" aria-hidden="true" loading="lazy" decoding="async"></span>';}).join("");
  const bossPos=positions.get("boss"),bossGhost=(bossPos&&!discovered.has("boss"))?'<div class="tb-expedition-boss-ghost" style="left:'+((bossPos.x/width)*100)+'%;top:'+((bossPos.y/height)*100)+'%"><img src="'+v2+'boss.png" alt="" aria-hidden="true"></div>':"";
  const laneDefs=[["swift","route_fast.png","Быстрый путь"],["standard","route_normal.png","Обычный путь"],["danger","route_dangerous.png","Опасный путь"]],laneTags=laneDefs.map(([id,file,label])=>{
   const first=map.nodes.filter(n=>n.routeId===id).sort((a,b)=>(a.layer||0)-(b.layer||0))[0];if(!first)return"";
   const pos=positions.get(first.id);return '<span class="tb-expedition-lane-tag is-'+id+'" style="left:'+((pos.x/width)*100)+'%;top:'+(Math.max(0.1,(pos.y/height)-0.075)*100)+'%"><img src="'+v2+file+'" alt="'+label+'"></span>';
  }).join("");
  const embers=Array.from({length:14},(_,i)=>'<i class="tb-expedition-ember" style="left:'+((seedValue*(i+3)*7)%100)+'%;animation-delay:'+(-(i*1.7)).toFixed(1)+'s;animation-duration:'+(9+((seedValue+i*13)%9))+'s"></i>').join("");
  const symbols={passage:"»",battle:"⚔",elite:"♛",treasure:"◆",rest:"✚",event:"?",merchant:"♜",cache:"◇",boss:"☠",start:"✦"};
  const nodeLabels={start:"Вход",passage:"Проход",battle:"Бой",elite:"Элита",treasure:"Клад",rest:"Привал",event:"Событие",merchant:"Торговец",cache:"Тайник",boss:"Босс"};
  let worldMechanisms=0,worldBarriers=0;
  const buttons=visible.map(node=>{
   const pos=positions.get(node.id),enabled=available.has(node.id),status=node.status||"locked";
   const labelSide=node.routeId==="swift"?"left":node.routeId==="danger"?"right":"left";
   const gate=node.type==="boss"?engine.gateAt?.(map.stage):null;
   const availableClass=enabled?" is-available":"",blockade=node.status!=="cleared"&&blockadeForNode(c,map,node),env=enabled&&!blockade?chapterEnvironmentForNode(c,map,node):null,nodeTitle=gate?"Босс · "+gate.name+" · "+gate.phases[0]:blockade?BLOCKADE_LABEL+" · "+BLOCKADE_DESCRIPTION:env?node.label+" · "+env.label+" · "+env.description:node.label;
   const secretTag=node.secretFloor?'<span class="tb-blockade-map-tag" style="position:absolute;z-index:2;bottom:-2px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:1px 5px;border:1px solid #b69156;border-radius:4px;background:#1a110b;color:#f1d4a9;font:700 9px/1.3 Georgia,serif">ТАЙНЫЙ ЭТАЖ</span>':"";
   const blockadeTag=blockade?'<span class="tb-blockade-map-tag" style="position:absolute;z-index:2;bottom:-2px;left:50%;transform:translateX(-50%);white-space:nowrap;padding:1px 5px;border:1px solid #b69156;border-radius:4px;background:#1a110b;color:#f1d4a9;font:700 9px/1.3 Georgia,serif">БЛОКАДА · 3</span>':"";
   const envTag=env?'<span class="tb-chapter-map-tag" data-chapter-environment-warning="'+esc(env.id)+'">'+artPolishLabel(env.icon)+' '+esc(env.handDelta>0?"+1 К / −1 Э":"−1 К / +1 Э")+'</span>':"";
   const decorate=window.TowerboundWorldAtmosphere;
   const mechanism=enabled&&(node.type==="passage"||node.type==="boss")&&worldMechanisms++<1,barrier=!enabled&&status==="locked"&&node.type==="passage"&&worldBarriers++<2;
   const worldNode=decorate?.nodeMarkup(node.type,status,enabled,node.eventKind,mechanism,barrier)||"";
   return '<button type="button" class="tb-expedition-node is-'+esc(status)+' is-'+esc(node.type)+availableClass+'" data-route="'+esc(node.routeId||"boss")+'" data-lane="'+esc(node.routeId||"center")+'" title="'+esc(nodeTitle)+'" aria-label="'+esc(nodeTitle)+'" data-expedition-node="'+esc(node.id)+'" data-label-side="'+labelSide+'" '+(enabled?"":"disabled")+' style="left:'+((pos.x/width)*100)+'%;top:'+((pos.y/height)*100)+'%"><span class="tb-node-glyph">'+('<img class="tb-node-art" '+(gate?'style="max-height:clamp(55px,10dvh,112px)!important;object-fit:contain!important"':'')+' src="'+esc(gate?wardenArt(gate.id):nodeIconArt[node.type]||nodeIconArt.event)+'" alt="" loading="lazy" decoding="async">')+worldNode+'</span><small class="tb-node-accessible-label">'+(node.secretFloor?'Тайный этаж':nodeLabels[node.type])+'</small>'+blockadeTag+envTag+secretTag+'</button>';
  }).join("");
  const overlay=document.createElement("div");overlay.className="tb-expedition-overlay";
  overlay.innerHTML=`
<section class="tb-expedition-book tb-expedition-reference" role="dialog" aria-modal="true" aria-label="Карта этажа">
  <header class="tb-expedition-header">
    <div class="tb-expedition-brand"><img src="${v2}wordmark.png" alt="TowerBound Relic Arena"></div>
    <div class="tb-expedition-toprow">
      <button type="button" class="tb-expedition-back" data-action="expedition-back" aria-label="Вернуться к этажам"><img src="${v2}back.png" alt="Этажи"></button>
      <div class="tb-expedition-heading">
        <div class="tb-expedition-ribbon"><img src="${v2}ribbon.png" alt=""><span>БАШНЯ · ЭТАЖ ${Number(map.stage)}</span></div>
        <h2>${esc(map.biome?.label||"Путь испытаний")}</h2>
        <p>${esc(map.biome?.subtitle||"Выберите следующий участок пути")}</p>
        ${[...new Set(visible.filter(node=>available.has(node.id)).map(node=>chapterEnvironmentForNode(c,map,node)?.id).filter(Boolean))].map(id=>'<p class="tb-chapter-map-note">'+esc(CHAPTER_ENVIRONMENTS[id].label+" · "+CHAPTER_ENVIRONMENTS[id].description)+'</p>').join("")}
        ${visible.some(node=>node.secretFloor&&available.has(node.id))?'<p>ТАЙНЫЙ ЭТАЖ · один элитный бой вместо обычного узла, обычная награда элиты, затем возврат на основной путь.</p>':""}
        ${visible.some(node=>available.has(node.id)&&blockadeForNode(c,map,node))?'<p>БЛОКАДА · выживи 3 раунда или победи врагов</p>':""}
      </div>
      <span class="tb-expedition-floor-badge" aria-label="Этаж ${Number(map.stage)}"><img src="${v2}medal.png" alt=""><b>${Number(map.stage)}</b></span>
    </div>
  </header>
  ${specialEventReady?`<button type="button" class="tb-expedition-special-event" data-action="map-floor-event" aria-label="Открыть особое событие этажа"><img src="${assetBase}banners/special_floor_event_banner.png" alt="Особое событие этажа · Открыть"></button>`:""}
  <div class="tb-expedition-scroll">
    <div class="tb-expedition-graph" data-biome="${esc(map.biome?.id||"tower")}">
      <svg viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" aria-hidden="true">
        <defs>
          <linearGradient id="tbAtlasDarken" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#041017" stop-opacity=".16"/><stop offset=".55" stop-color="#061017" stop-opacity=".04"/><stop offset="1" stop-color="#080c12" stop-opacity=".62"/></linearGradient>
          <radialGradient id="tbAtlasVignette"><stop offset=".5" stop-color="#061017" stop-opacity="0"/><stop offset="1" stop-color="#020609" stop-opacity=".62"/></radialGradient>
        </defs>
        <rect width="${width}" height="${height}" fill="#07131a"/>
        ${map.biome?.background?`<image href="./${esc(map.biome.background)}" x="0" y="0" width="${width}" height="${height}" preserveAspectRatio="xMidYMid slice" opacity=".92"/>`:""}
        <rect width="${width}" height="${height}" fill="url(#tbAtlasDarken)"/><rect width="${width}" height="${height}" fill="url(#tbAtlasVignette)"/>
        <g class="tb-atlas-landscape">${terrainMarkup}</g><g class="tb-atlas-ghosts">${ghostLines.join("")}</g><g class="tb-atlas-routes">${lines.join("")}</g>
      </svg>
      <img class="tb-expedition-frame" src="${assetBase}map_frame/map_ornamental_border.png" alt="" aria-hidden="true">
      <div class="tb-expedition-embers" aria-hidden="true">${embers}</div>
      ${window.TowerboundWorldAtmosphere?.mapMarkup(arenaLocationForStage(map.stage),map.biome)||""}
      ${laneTags}${bossGhost}${ghostNodeMarkup}${buttons}
      <div class="tb-expedition-fog" style="top:${fogTop}%" aria-hidden="true"></div>
    </div>
  </div>
  <div class="tb-expedition-legend" aria-label="Обозначения типов событий"><img src="${v2}legend.png" alt="Бой, элита, клад, тайник, привал, событие, торговец, проход"></div>
  <footer class="tb-expedition-footer">
    <img class="tb-expedition-footer-art" src="${assetBase}footer/floor_progress_footer.png" alt="" aria-hidden="true">
    <span class="tb-expedition-progress-copy">Открыто: ${visible.filter(node=>node.type!=="start"&&node.type!=="boss").length} / ${map.nodes.length} событий</span>
    <b class="tb-expedition-boss-copy">${esc(map.boss.label||"Финальное сражение")}</b>
  </footer>
</section>`;
  mountExpeditionOverlay(c,map,overlay);
 }
 function pendingRestNode(){const c=live(),map=c?.run?.expeditionMap,node=map&&window.TowerboundExpeditionMap?.getNode?.(map,map.currentNodeId);return node&&node.type==="rest"&&node.status==="current"?node:null;}
 function finishRestNode(message,includeHealth){
  const c=live(),API=window.TowerboundExpeditionMap,map=c?.run?.expeditionMap;if(!c||!API||!map)return;
  completeLivingCurrentNode(c,map,includeHealth===true?"rest_healed":"rest_forged");engine.syncCheckpointSnapshot?.(c.id,{includeHealth:includeHealth===true});save();document.querySelector(".tb-camp-overlay")?.remove();renderExpeditionMap();notify(message);
 }
 function attachLivingAdventureChoices(c,map,node,overlay,rest=false){
  const A=window.TowerboundLivingAdventures,C=window.TowerboundLivingCombatRules;
  if(!map?.living?.adventures||!A||!node||node.status!=="current")return;
  const offer=A.offer(map,node,adventureContext(c)),modal=overlay.querySelector("section");if(!modal)return;
  const prep=map.living.combat,ambush=rest&&C&&prep&&!node.secretFloor&&!prep.pending?.ambush&&!prep.flight&&!prep.preparations.some(r=>r.nodeId===node.id);
  const shrine=rest&&C&&prep&&!node.secretFloor&&!prep.pending?.shrine&&!prep.flight&&!prep.preparations.some(r=>r.nodeId===node.id)?C.planShrine(c.classId,c.branch):null;
  if(offer||ambush||shrine){
   const panel=document.createElement("div");panel.className="tb-living-adventure-panel";
   if(offer)panel.dataset.story=offer.kind;
   panel.innerHTML=(offer?'<h3>'+esc(offer.title)+'</h3><p>'+esc(offer.description)+'</p>'+offer.choices.map(choice=>'<button type="button" class="tb-event-choice" data-living-adventure-action="'+esc(choice.id)+'" '+(Number(c.silver)<Number(choice.cost)?"disabled":"")+'>'+esc(choice.label)+(choice.cost?" · "+Number(choice.cost)+" серебра":"")+(choice.detail?" · "+esc(choice.detail):"")+'</button>').join(""):"")+
    (ambush&&shrine?.effect!=="block"?'<button type="button" class="tb-event-choice" data-living-adventure-action="prepare-ambush">Подготовить засаду · +6 блока в следующем бою</button>':"")+
    (shrine?'<button type="button" class="tb-event-choice" data-living-adventure-action="specialization-shrine">Святилище специализации · '+esc(shrine.label)+'</button>':"");
   modal.appendChild(panel);
   overlay.addEventListener("click",event=>{
    const b=event.target?.closest?.("button[data-living-adventure-action]");if(!b||b.disabled||!overlay.isConnected||live()!==c||c.run.expeditionMap!==map||window.TowerboundExpeditionMap.getNode(map,map.currentNodeId)!==node||node.status!=="current")return;
    event.preventDefault();event.stopPropagation();
    const action=b.dataset.livingAdventureAction;
    if(action==="prepare-ambush"){
     const p=map.living.combat;
     if(!rest||node.type!=="rest"||node.secretFloor||!p||p.pending?.ambush||p.flight||p.preparations.some(r=>r.nodeId===node.id))return;
     if(!completeLivingCurrentNode(c,map))return;
     const made=C.recordPreparation(map,node,{kind:"ambush",outcome:"ambush_prepared",actual:true});
     save();overlay.remove();renderExpeditionMap();notify(made?"Засада подготовлена · +6 блока в следующем бою":"Привал завершён");return;
    }
    if(action==="specialization-shrine"){
     const p=map.living.combat,boon=C.planShrine(c.classId,c.branch);
     if(!rest||node.type!=="rest"||node.secretFloor||!p||!boon||p.pending?.shrine||p.flight||p.preparations.some(r=>r.nodeId===node.id))return;
     if(!completeLivingCurrentNode(c,map,"specialization_blessed"))return;
     const made=C.recordPreparation(map,node,{kind:"shrine",outcome:"specialization_blessed",actual:true,classId:c.classId,specId:c.branch});
     save();overlay.remove();renderExpeditionMap();notify(made?"Святилище · "+boon.label:"Привал завершён");return;
    }
    let reward=null;
    const result=A.resolve(map,node,action,adventureContext(c),effects=>{
     const delta=Number(effects.silverDelta)||0,h=effects.health;
     if(!Number.isSafeInteger(delta)||Number(c.silver)+delta<0||h&&(h.before!==Math.floor(Number(c.run.playerHp))||h.after<1||h.after>engine.maxHp(c)))return false;
     if(effects.grantReward&&!["cache","treasure"].includes(effects.grantReward))return false;
     if(effects.loreFragment&&!A.recordLoreFragment(c,effects.loreFragment))return false;
     if(effects.grantReward)reward=engine.grantExpeditionReward(c.id,offer.kind==="burden-delivery"?"hidden-cache":effects.grantReward);
     c.silver=(Number(c.silver)||0)+delta;if(h)c.run.playerHp=h.after;
     return true;
    });
    if(!result.ok){notify(result.reason==="insufficient-silver"?"Не хватает серебра":"Выбор больше недоступен");return;}
    const effect=result.effects,outcome=effect.grantReward===node.type&&["treasure","cache"].includes(node.type)?node.type+"_claimed":"adventure_settled";
    if(!completeLivingCurrentNode(c,map,outcome))return;
    if(outcome==="treasure_claimed")recordLiraRouteReceipt(c,map,node,outcome);
    const details=[result.details];if(effect.loreFragment)details.push(effect.loreFragment.text,"Фрагмент добавлен в летопись героя");if(effect.silverDelta)details.push("Серебро "+(effect.silverDelta>0?"+":"")+effect.silverDelta);
    if(effect.health?.amount)details.push("Здоровье "+(effect.health.kind==="heal"?"+":"−")+effect.health.amount);
    if(reward){details.push("Опыт +"+reward.xp+" · серебро +"+reward.silver);reward.loot?.forEach(item=>details.push("Добыча: "+String(item.name||item.type)+(Number(item.quantity)>1?" ×"+Number(item.quantity):"")));}
    save();
    let resultOverlay=overlay;
    if(rest){overlay.remove();resultOverlay=document.createElement("div");resultOverlay.className="tb-map-event-overlay";resultOverlay._eventCharacter=c;resultOverlay._eventMap=map;resultOverlay._eventRun=c.run;resultOverlay.dataset.expeditionNodeId=node.id;document.body.appendChild(resultOverlay);}
    showExpeditionNodeResult(resultOverlay,result.title,details);
   });
  }
 }
 function showRestNodeOverlay(view){
  const c=live();if(!c||!pendingRestNode())return;
  document.querySelector(".tb-camp-overlay")?.remove();
  const overlay=document.createElement("div");overlay.className="tb-camp-overlay tb-rest-node-overlay";
  stripBattleTemporaryCards(c);
  const maximum=engine.maxHp(c),healAmount=Math.max(1,Math.round(maximum*.2)),removable=collectDeckCards(c).filter(entry=>canRemoveRunCard(c,entry));
  if(view==="remove"){
   const grid=removable.map(entry=>'<button type="button" class="tb-camp-option tb-run-card-remove" data-node-remove="'+esc(entry.key)+'"><b>'+esc(entry.card.name||entry.card.id)+'</b><small>'+esc(["curse","status"].includes(entry.card.type)?"Проклятие · удалить из забега":"Лишняя карта · удалить из этого забега")+'</small></button>').join("");
   overlay.innerHTML='<section class="tb-camp-modal tb-camp-forge" role="dialog" aria-modal="true" aria-label="Очистить колоду"><div class="tb-camp-eyebrow">ПРИВАЛ</div><h2>Очистить колоду забега</h2><p>Убери одну лишнюю карту или проклятие. Базовые 15 и карты снаряжения защищены, сохранённая сборка не меняется. Это использует привал.</p><div class="tb-camp-options">'+(grid||'<p>Нечего удалять.</p>')+'</div><button type="button" data-node-rest-back>‹ Назад</button></section>';
  }else if(view==="forge"){
   const cards=collectDeckCards(c).filter(entry=>!entry.card.isUpgraded&&!["curse","status"].includes(entry.card.type));
   const grid=cards.map(entry=>{const card=entry.card;return '<button type="button" class="tb-camp-upgrade-card v2-card '+esc(card.type||"skill")+' rarity-'+esc(card.rarity||"common")+'" data-node-upgrade="'+esc(entry.key)+'"><img class="tb-camp-card-art" src="'+esc(cardArtPath(card))+'" loading="lazy" decoding="async" alt=""><span class="card-cost">'+((card.costX||card.isXCost)?"X":Number(card.cost)||0)+'</span><b class="card-name">'+esc(card.name||card.id)+'</b><small class="card-desc">'+esc(card.description||"")+'</small>'+(window.TowerboundCardGallery210?.comparison(card,campCardUpgrade(card))||"")+'</button>';}).join("");
   overlay.innerHTML='<section class="tb-camp-modal tb-camp-forge" role="dialog" aria-modal="true" aria-label="Кузница"><div class="tb-camp-eyebrow">ПРИВАЛ</div><h2>Кузница карт</h2><p>Выбери одну неулучшенную карту: её эффекты станут сильнее.</p>'+(grid?'<div class="tb-camp-card-grid">'+grid+'</div>':'<p class="tb-camp-empty">Нет карт, которые можно улучшить.</p>')+'<button type="button" data-node-rest-back>‹ Назад</button></section>';
  }else{
   overlay.innerHTML='<section class="tb-camp-modal" role="dialog" aria-modal="true" aria-label="Привал"><div class="tb-camp-eyebrow">БЕЗОПАСНОЕ МЕСТО</div>'+(window.TowerboundEventScenes210?.markup("rest")||"")+'<h2>Привал</h2><p>Выбери одно: восстановить силы, улучшить или очистить колоду.</p><div class="tb-camp-options"><button type="button" class="tb-camp-option" data-node-rest-heal><span>🔥</span><b>Отдохнуть</b><small>+'+healAmount+' ОЗ (20% здоровья)</small></button><button type="button" class="tb-camp-option" data-node-rest-forge><span>⚒</span><b>Закалить карту</b><small>Улучшить одну карту в колоде</small></button>'+(removable.length?'<button type="button" class="tb-camp-option" data-node-rest-remove><b>Очистить колоду</b><small>Убрать одну лишнюю карту или проклятие · '+removable.length+' доступно</small></button>':'')+'</div></section>';
  }
  if(view!=="forge"&&view!=="remove")attachLivingAdventureChoices(c,c.run.expeditionMap,pendingRestNode(),overlay,true);
  document.body.appendChild(overlay);
 }
 function showExpeditionNodeOverlay(node){
  const c=live(),map=c?.run?.expeditionMap;if(!c||!map||!node)return;
  document.querySelector(".tb-map-event-overlay")?.remove();
  const overlay=document.createElement("div");overlay.className="tb-map-event-overlay";
  overlay.dataset.expeditionNodeId=String(node.id);overlay.dataset.expeditionNodeType=String(node.type);overlay.dataset.expeditionNodeState="offer";overlay._eventCharacter=c;overlay._eventMap=map;overlay._eventRun=c.run;
  const stage=Math.max(1,Number(map.stage)||Number(selectedStage)||1);
  let title="",description="",choices="";
  if(node.type==="treasure"){
   title="Клад Башни";
   description="Среди обломков скрыт клад. Можно забрать содержимое или оставить его и продолжить путь.";
   choices='<button type="button" class="tb-event-choice" data-expedition-node-action="claim">Открыть клад · забрать награду</button><button type="button" class="tb-event-choice" data-expedition-node-action="leave">Оставить клад</button>';
  }else if(node.type==="cache"){
   title=node.livingVictory||node.livingAdventure?"Скрытый тайник":"Тайник снабжения";
   description=node.livingVictory||node.livingAdventure?"Гарантированно 6 ядер монстра, повышенные серебро и опыт. Без дополнительного боя.":"За осыпавшейся кладкой спрятаны припасы. Можно забрать содержимое или не задерживаться.";
   choices='<button type="button" class="tb-event-choice" data-expedition-node-action="claim">Забрать припасы</button><button type="button" class="tb-event-choice" data-expedition-node-action="leave">Оставить тайник</button>';
  }else if(node.type==="merchant"){
   const price=Math.max(35,Math.round(35+stage*2)),maximum=engine.maxHp(c),hp=Math.max(0,Number(c.run.playerHp)||0),silver=Math.max(0,Number(c.silver)||0);
   title="Торговец-кочевник";
   description="Торговец предлагает лечебные эликсиры. У тебя "+silver+" серебра; здоровье "+hp+" / "+maximum+". Выбери покупку или уйди без сделки.";
   choices='<button type="button" class="tb-event-choice" data-expedition-node-action="merchant-small">Малый эликсир · '+price+' серебра · до 25% здоровья</button><button type="button" class="tb-event-choice" data-expedition-node-action="merchant-large">Большой эликсир · '+(price*2)+' серебра · до 50% здоровья</button><button type="button" class="tb-event-choice" data-expedition-node-action="leave">Уйти без покупки</button>';
  }else if(node.type==="event"){
   const eventKind=node.eventKind||"trap";
   if(eventKind==="healing"){title="Целебный источник";description="В трещине скалы бьёт древний источник. Его энергия может восстановить часть здоровья.";choices='<button type="button" class="tb-event-choice" data-expedition-node-action="investigate">Восстановить здоровье</button><button type="button" class="tb-event-choice" data-expedition-node-action="leave">Пройти мимо</button>';}
   else if(eventKind==="trap"){title="Древняя ловушка";description="Под руинами скрыт механизм. Он может ранить героя, если попытаться пройти дальше.";choices='<button type="button" class="tb-event-choice" data-expedition-node-action="investigate">Преодолеть ловушку</button><button type="button" class="tb-event-choice" data-expedition-node-action="leave">Обойти стороной</button>';}
   else if(eventKind==="seal_portal"){title="Разлом Бездны";description="Нестабильный портал разрывает ткань мира. Запечатай его, пока изнутри не хлынули твари.";choices='<button type="button" class="tb-event-choice" data-expedition-node-action="seal-portal">Запечатать портал</button><button type="button" class="tb-event-choice" data-expedition-node-action="leave">Отступить</button>';}
   else{title="Осквернённый портал";description="Из портала доносятся рёв и лязг. Его можно разрушить, но страж разлома не позволит сделать это без боя.";choices='<button type="button" class="tb-event-choice" data-expedition-node-action="destroy-portal">Разрушить портал · вступить в бой</button><button type="button" class="tb-event-choice" data-expedition-node-action="leave">Отступить</button>';}
  }else return;
  if(portalChallengePlan(c,map,node)){description+=" Можно войти в Эхо Разлома на 3 раунда: без наград и изменения здоровья, ресурсов или пути героя.";choices+='<button type="button" class="tb-event-choice" data-expedition-node-action="temporary-portal">Эхо Разлома · испытание на 3 раунда</button>';}
  overlay.innerHTML='<section class="tb-map-event-modal" role="dialog" aria-modal="true"><div class="tb-eyebrow">ЭКСПЕДИЦИЯ · ЭТАЖ '+stage+'</div>'+mapEventArtworkMarkup(node.type,stage,node.eventKind)+'<h2>'+esc(title)+'</h2><p>'+esc(description)+'</p>'+choices+'</section>';
  attachLivingAdventureChoices(c,map,node,overlay,false);
  document.body.appendChild(overlay);
}
function showExpeditionNodeResult(overlay,title,details){
  if(!overlay)return;
  overlay.dataset.expeditionNodeState="result";
  overlay.dataset.livingResult="true";
  overlay.innerHTML='<section class="tb-map-event-modal" role="dialog" aria-modal="true"><div class="tb-eyebrow">РЕЗУЛЬТАТ ВЗАИМОДЕЙСТВИЯ</div>'+(window.TowerboundEventScenes210?.seal()||"")+'<h2>'+esc(title)+'</h2>'+details.map(line=>'<p>'+esc(line)+'</p>').join("")+'<button type="button" class="tb-event-choice" data-expedition-node-action="continue">Продолжить путь</button></section>';
}
// Actual settlement receipts, bounded on the hero rather than transient DOM.
function recordLiraRouteReceipt(c,map,node,outcome){
 if(!c||!map||!node||trainingSession||dailyBossSession||guildRaid||towerFloorSession)return false;
 const runId=String(c.run?.id||c.run?.startedAt||'legacy'),stage=Math.max(1,Number(map.stage)||Number(selectedStage)||1);
 const allowed=new Set(['treasure_claimed','treasure_left','portal_sealed','portal_destroy_started','portal_destroyed','portal_left']);
 if(!allowed.has(outcome))return false;
 const receipts=Array.isArray(c.liraRouteReceipts)?c.liraRouteReceipts:[],key=runId+':'+stage+':'+String(node.id)+':'+outcome;
 if(receipts.some(r=>r?.key===key))return false;
 const seq=Math.max(0,Number(c.liraRouteReceiptSeq)||0,...receipts.map(r=>Number(r?.seq)||0))+1;
 if(!Number.isSafeInteger(seq))return false;
 c.liraRouteReceiptSeq=seq;c.liraRouteReceipts=[...receipts,{seq,key,stage,nodeId:String(node.id),outcome,at:Date.now()}].slice(-40);return true;
}
function completeExpeditionSettlement(c,map,node,outcome,evolutionOutcome=outcome||"completed"){
 const API=window.TowerboundExpeditionMap;
 if(!API||!node||node.status!=='current'||API.getNode(map,map.currentNodeId)!==node)return false;
 const done=completeLivingCurrentNode(c,map,evolutionOutcome);
 if(!done||node.status!=='cleared')return false;
 if(outcome)recordLiraRouteReceipt(c,map,node,outcome);
 return true;
}
function completePortalVictoryNode(c,map,verifiedBattle=null){
 const API=window.TowerboundExpeditionMap,node=API?.getNode(map,map?.currentNodeId);
 if(node?.type==='event'&&node.eventKind==='destroy_portal'){
  if(verifiedBattle)livingTrialReceipt(c,map,node,verifiedBattle,livingCombatContext(c,map,node),true,false,Number(map.stage)>Number(c.progress.highestEver||0));
  return completeExpeditionSettlement(c,map,node,'portal_destroyed');
 }
 if(verifiedBattle&&node&&c.run.stage?.expedition&&!c.run.stage.expeditionFinal&&!c.run.stage.temporaryEncounterType&&!verifiedBattle.alternativeWin&&verifiedBattle.characterId===c.id&&Number(verifiedBattle.stage)===Number(map.stage)){
  const combat=map.living?.combat,receipt=combat?livingTrialReceipt(c,map,node,verifiedBattle,livingCombatContext(c,map,node),true,false,Number(map.stage)>Number(c.progress.highestEver||0)):null;
  const opened=combat?receipt?.goalWon&&API?.recordLivingGoal?.(map,node.id,receipt):API?.recordLivingVictory?.(map,node.id,Number(verifiedBattle.round));
  if(opened)logExpeditionEvent("Цель боя выполнена · открылся тайный путь","#9bd49b");else if(receipt?.goalId)logExpeditionEvent(receipt.goalWon?"Цель боя выполнена, но тайный путь уже недоступен":"Цель пути не выполнена: "+(window.TowerboundLivingCombatRules?.GOALS?.[receipt.goalId]?.label||"испытание"),"#e6b978");
 }
 return !!completeLivingCurrentNode(c,map,verifiedBattle?"battle_won":"completed",{prisonerRescued:verifiedBattle?.prisonerRescue===true&&verifiedBattle?.livingRescueResult==="saved"&&!verifiedBattle.alternativeWin&&verifiedBattle.characterId===c.id&&Number(verifiedBattle.stage)===Number(map.stage)&&c.run.stage?.expedition===true&&!c.run.stage?.temporaryEncounterType});
}
function resolveExpeditionNodeAction(action,sourceButton){
  const overlay=document.querySelector(".tb-map-event-overlay"),c=live(),API=window.TowerboundExpeditionMap,map=c?.run?.expeditionMap;
  if(!overlay||!c||!API||!map)return;
  if(sourceButton&&(!sourceButton.isConnected||sourceButton.closest(".tb-map-event-overlay")!==overlay||overlay._eventCharacter!==c||overlay._eventMap!==map||overlay._eventRun!==c.run))return;
  const node=API.getNode(map,map.currentNodeId);
  if(action==="continue"){if(overlay.dataset.expeditionNodeState!=="result")return;overlay.remove();renderExpeditionMap();return;}
  if(!node||node.id!==overlay.dataset.expeditionNodeId||node.status!=="current"){overlay.remove();renderExpeditionMap();return;}
  if(action==="temporary-portal"){if(overlay.dataset.expeditionNodeState==="offer")startTemporaryPortal(node.id);return;}
  if(action==="leave"){
   const outcome=node.type==="treasure"?"treasure_left":node.type==="event"&&["seal_portal","destroy_portal"].includes(node.eventKind)?"portal_left":null;if(!completeExpeditionSettlement(c,map,node,outcome,outcome||"left"))return;save();
   const title=node.type==="treasure"?"Клад оставлен":node.type==="cache"?"Тайник оставлен":node.type==="event"?"Событие пройдено мимо":"Торговец не дождался сделки";
   showExpeditionNodeResult(overlay,title,["Ты решил не забирать награду. Маршрут продолжается."]);return;
  }
  try{
   if(node.type==="event"&&action==="investigate"&&["trap","healing"].includes(node.eventKind||"trap")){
    const maximum=engine.maxHp(c),before=Math.max(0,Number(c.run.playerHp)||0),eventKind=node.eventKind||"trap";let title,line;
    if(eventKind==="healing"){const after=Math.min(maximum,before+Math.max(1,Math.round(maximum*.2)));c.run.playerHp=after;title="Целебный источник";line=after>before?"Источник восстановил "+(after-before)+" здоровья":"Здоровье уже полное · источник не понадобился";}
    else{const damage=Math.max(1,Math.round(maximum*.1)),after=Math.max(1,before-damage);c.run.playerHp=after;title="Ловушка преодолена";line="Механизм нанёс "+(before-after)+" урона, но ты выбрался из руин";}
    if(!completeExpeditionSettlement(c,map,node,null,"event_investigated"))return;save();showExpeditionNodeResult(overlay,title,[line]);return;
   }
   if(node.type==="event"&&action==="seal-portal"&&node.eventKind==="seal_portal"){
    if(!completeExpeditionSettlement(c,map,node,"portal_sealed"))return;const silver=60+Math.floor(gameRandom()*41);c.silver=(Number(c.silver)||0)+silver;save();showExpeditionNodeResult(overlay,"Портал запечатан",["Разлом схлопнулся и больше не угрожает Башне.","Найдено серебра: +"+silver]);rewardVisual("portal",captureRewardVisual(overlay.querySelector(".tb210-event-result-seal")));return;
   }
   if(node.type==="event"&&action==="destroy-portal"&&node.eventKind==="destroy_portal"){
    c.run.pendingChampion={stage:Number(map.stage)||Number(selectedStage),portalRift:true};
    const plan=engine.setExpeditionEncounter(c.id,"elite",false,false);if(!plan)return;recordLiraRouteReceipt(c,map,node,"portal_destroy_started");save();overlay.remove();beginExpeditionBattle(plan);return;
   }
   if((node.type==="treasure"||node.type==="cache")&&action==="claim"){
    const reward=engine.grantExpeditionReward(c.id,node.type==="cache"&&(node.livingVictory||node.livingAdventure)?"hidden-cache":node.type);
    if(!completeExpeditionSettlement(c,map,node,node.type==="treasure"?"treasure_claimed":null,node.type==="treasure"?"treasure_claimed":"cache_claimed"))return;save();
    const label=node.type==="treasure"?"Содержимое клада":"Содержимое тайника";
    const details=["Получено опыта: +"+(Number(reward.xp)||0),"Получено серебра: +"+(Number(reward.silver)||0)];
    const loot=Array.isArray(reward.loot)?reward.loot:[];
    if(loot.length){
     loot.forEach(item=>{const extra=[item.rarity,item.slot,item.itemLevel?"ур. "+item.itemLevel:"",item.type==="equipment"?(item.disposition==="equipped"?"Надето автоматически":item.disposition==="salvaged"?"Разобрано":live()&&!engine.equipmentSlotAvailable(live(),item)?"В рюкзаке · слот с "+engine.equipmentSlotUnlockLevel(item)+" ур.":"В рюкзаке"):""].filter(Boolean).join(" · ");details.push((item.type==="craft_material"?"Материалы: ":"Снаряжение: ")+String(item.name||item.type||"Предмет")+(Number(item.quantity)>1?" ×"+Number(item.quantity):"")+(extra?" · "+extra:""));});
    }else details.push("Снаряжение: в этот раз ничего не найдено.");
    showExpeditionNodeResult(overlay,label,details);rewardVisual("expedition-chest",captureRewardVisual(overlay.querySelector(".tb210-event-result-seal")),reward);return;
   }
   if(node.type==="merchant"&&(action==="merchant-small"||action==="merchant-large")){
    const stage=Math.max(1,Number(map.stage)||Number(selectedStage)||1),basePrice=Math.max(35,Math.round(35+stage*2)),large=action==="merchant-large",price=basePrice*(large?2:1);
    const wallet=Math.max(0,Number(c.silver)||0),maximum=engine.maxHp(c),before=Math.max(0,Number(c.run.playerHp)||0);
    if(before>=maximum){notify("Здоровье уже полностью восстановлено. Покупка не требуется.");return;}
    if(wallet<price){notify("Не хватает серебра: нужно "+price+", у тебя "+wallet+".");return;}
    const after=Math.min(maximum,before+Math.max(1,Math.round(maximum*(large ? 0.5 : 0.25))));
    c.silver=wallet-price;c.run.playerHp=after;if(!completeExpeditionSettlement(c,map,node,null,"merchant_bought"))return;save();
    showExpeditionNodeResult(overlay,large?"Большой эликсир куплен":"Малый эликсир куплен",["Потрачено серебра: −"+price,"Восстановлено здоровья: +"+(after-before)+" ОЗ","Осталось серебра: "+c.silver]);return;
   }
  }catch(error){notify(error.message||"Не удалось завершить взаимодействие");}
}
function selectExpeditionNode(id){
  const c=live(),API=window.TowerboundExpeditionMap,map=c?.run?.expeditionMap;if(!c||!API||!map)return;
  try{
   const candidate=API.getNode(map,id);if(candidate?.secretFloor&&(!API.validSecretFloorNode(map,candidate)||trainingSession||guildRaid||dailyBossSession||towerFloorSession||!engine.canUseSecretFloor(c.id,Number(map.stage)))){notify("Тайный зал уже пройден или сейчас недоступен");return;}
   const node=API.selectNode(map,id);if(window.TowerboundLivingCombatRules?.markRouteChoice?.(map,node))logExpeditionEvent("Клятва сорвана: на пути недостаточно боёв","#e6b978");if(node.layer===0){map.selectedRouteId=node.routeId;if(c.run.stage)c.run.stage.expeditionRoute=node.routeId;}else if(node.routeId==="danger"){map.selectedRouteId="danger";if(c.run.stage)c.run.stage.expeditionRoute="danger";}save();
   if(node.type==="battle"||node.type==="elite"||node.type==="boss"){
    if(!c.run.stage&&!prepareBattleDeckForNewRun(c))return;
    if(!c.run.stage)engine.beginStage(c.id,selectedStage);
    const isFinalEncounter=node.type==="boss",isBossFloor=isFinalEncounter&&Number(map.stage)%Math.max(1,Number(balance.map.boss_every)||10)===0,encounterKind=isFinalEncounter?(isBossFloor?"boss":"elite"):node.type==="elite"?"elite":"normal",plan=engine.setExpeditionEncounter(c.id,encounterKind,isFinalEncounter,isBossFloor);
    assignChapterEnvironment(c,map,node);save();
    // Living Tower is already a fullscreen surface. Never mount another full
    // map just to remove it in the same event before creating the arena.
    if(!map.living)renderExpeditionMap();
    document.querySelector(".tb-expedition-overlay")?.remove();
    beginExpeditionBattle(plan);return;
   }
   if(["treasure","cache","merchant","event"].includes(node.type)){showExpeditionNodeOverlay(node);return;}
   let message="";
   if(node.type==="passage"){
    message="Тихий проход · без боя, опыта и добычи";
   }else if(node.type==="rest"){
    showRestNodeOverlay("home");return;
   }else{
    const reward=engine.grantExpeditionReward(c.id,node.type);
    message=(node.type==="treasure"?"Сокровище":node.type==="cache"?"Тайник":"Случайная встреча")+" · +"+reward.xp+" опыта · +"+reward.silver+" серебра";
   }
   completeLivingCurrentNode(c,map);save();renderExpeditionMap();notify(message);
  }catch(error){notify(error.message||"Не удалось пройти эту точку");}
}
let autoReplaySession=null,autoReplayTimer=null;
function autoReplayDead(c){return !!c?.run&&(!!c.run.autoReplayDeathPending||!!c.run.active&&!(Number(c.run.playerHp)>0));}
function stopAutoReplay(){if(autoReplayTimer!==null)clearTimeout(autoReplayTimer);autoReplayTimer=null;autoReplaySession=null;}
function activeAutoReplay(c=live()){
 return !!autoReplaySession&&!!c&&c.id===autoReplaySession.characterId&&String(c.run.id||"run")===autoReplaySession.runId;
}
function autoReplayOverlayOpen(){return !!battle?.pendingCardChoice||!!document.querySelector('.tb-lira-pop:not([aria-hidden="true"]),.tb-level-up-overlay,.tb-status-tooltip-overlay,.tb-map-event-overlay,.tb-victory-overlay');}
function queueAutoReplayStep(delay=120){
 if(autoReplayTimer!==null)clearTimeout(autoReplayTimer);const session=autoReplaySession;
 if(!activeAutoReplay()||!battle||!live()?.run?.stage?.autoReplay||screen!=="battle")return;
 const expected=battle;autoReplayTimer=setTimeout(()=>{
  autoReplayTimer=null;if(session!==autoReplaySession)return;
  if(battle!==expected||!activeAutoReplay()||screen!=="battle"||document.hidden||battle.paused||autoReplayOverlayOpen()){stopAutoReplay();render();return;}
  if(Number(battle.playerTurnCount)>=120){stopAutoReplay();save();render();notify("Лимит 120 раундов · продолжи этот бой вручную");return;}
  if(battle.busy||battle.isCardAnimating||battle.enemyQueueState||battle.actor?.type!=="player"){queueAutoReplayStep();return;}
  try{const action=chooseAutoReplayAction();if(!action||!dispatchAutoReplayAction(action)){stopAutoReplay();save();render();notify("Автобой приостановлен · продолжи вручную");return;}}
  catch(error){stopAutoReplay();save();render();notify(error.message||"Автобой приостановлен");return;}
  if(battle===expected&&session===autoReplaySession)queueAutoReplayStep();
 },delay);
}
function chooseAutoReplayAction(){
 const c=live(),b=battle,alive=b.enemies.filter(e=>e.alive&&e.hp>0),score=e=>window.TowerboundCombatDepth?.autoTargetScore(e)??e.hp/Math.max(1,e.maxHp);
 if(!alive.length)return null;
 const target=alive.slice().sort((a,b)=>score(a)-score(b)||a.index-b.index)[0];
 if(b.targetIndex!==target.index)return{type:"target",index:target.index};
 const last=Number(c.run.lastPotionStage),potReady=c.run.lastPotionStage==null||last>Number(c.progress.currentStage)||Number(c.progress.currentStage)-last>=5;
 if(Number(c.run.playerHp)<engine.maxHp(c)*.38&&potReady&&!b.potionUsedThisTurn&&balance.difficulty.modes[c.difficulty||balance.difficulty.default]?.potion_belt){const pot=c.bag.find(item=>item.type==="healing_potion"&&Number(item.quantity)>0);if(pot)return{type:"potion",id:pot.id};}
 if(c.classId==="shaman"&&Number(c.totem)>=3&&!b.shamanFreeMode&&c.hand.some(card=>!tacticalLock(card,c,cardEffects(card))&&Number(card.cost)>0))return{type:"totem"};
 const incoming=alive.reduce((sum,e)=>sum+Math.max(0,Number(e.intent?.damage)||0),0),needed=Math.max(0,incoming-(Number(b.cardBlock)||0));
 let best=null;
 for(const [index,card] of c.hand.entries())for(const option of cardChoiceOptions(card,c,target,b)){
  const outcome=previewCardOutcome(card,target,null,false,option.id);if(!outcome||outcome.lock||outcome.deadFromCost)continue;
  const effects=outcome.effects,damage=Object.values(outcome.byTarget||{}).reduce((sum,row)=>sum+Math.max(0,Number(row.damage)||0),0),usefulBlock=Math.min(needed,Math.max(0,Number(outcome.block)||0));
  // Policy ranks previews; it never implements or commits combat damage/energy/effects.
  const interruptionValue=outcome.reaction?.active?Math.max(0,Math.min(12,Number(outcome.reaction.preventedValue)||0)):0;
  const value=interruptionValue+damage+usefulBlock*(c.run.playerHp<engine.maxHp(c)*.5?1.5:.65)+Math.min(engine.cardHealAmount(c,effects.heal),engine.maxHp(c)-c.run.playerHp)*1.8+Math.max(0,Number(effects.poison)||0)*3+Math.max(0,Number(effects.bleed)||0)*2+Math.max(0,Number(effects.burn)||0)*2+Math.max(0,Number(effects.stun)||0)*Math.max(2,needed*.35)+Math.max(0,Number(effects.draw)||0)*2+Math.max(0,Number(effects.energy)||0)*4+Math.max(0,Number(effects.strength)||0)*3+Math.max(0,Number(effects.dexterity)||0)*2+Math.max(0,Number(effects.nextAttackDamage)||0)*.75;
  if(value>0&&(!best||value>best.value))best={type:"card",index,value,modeId:option.id};
 }
 return best||{type:"endTurn"};
}
function dispatchAutoReplayAction(action){
 const c=live(),b=battle;if(!activeAutoReplay(c)||!c.run.stage?.autoReplay||!b||screen!=="battle"||b.actor?.type!=="player"||b.busy||b.paused||b.isCardAnimating||b.enemyQueueState||!(Number(c.run.playerHp)>0))return false;
 if(action.type==="target"){if(!b.enemies.some(e=>e.index===action.index&&e.alive&&e.hp>0))return false;setBattleTarget(action.index);return true;}
 if(action.type==="card"){const card=c.hand[action.index],target=b.enemies.find(e=>e.index===b.targetIndex&&e.alive&&e.hp>0),preview=card&&previewCardOutcome(card,target,null,false,action.modeId??"default");if(!preview||preview.lock||preview.deadFromCost||b.pendingCardChoice)return false;return playCard(action.index,null,action.modeId??"default");}
 if(action.type==="endTurn"){endPlayerTurn();return true;}
 if(action.type==="potion")return useBattlePotion(action.id);
 if(action.type==="totem")return toggleShamanFreeMode();
 return false;
}
function openAutoReplayStage(c){
 const plan=engine.beginAutoReplayStage(c.id),session=autoReplaySession;session.runId=String(c.run.id||"run");selectedStage=plan.stage;routeChoice="standard";beginStage();
 if(!battle||!c.run.stage?.autoReplay){if(!c.run.stage&&session.cleared>0)return true;stopAutoReplay();return false;}queueAutoReplayStep();return true;
}
function startAutoReplay(options={}){
 if(battle?.pendingCardChoice)return false;
 const c=live();if(!c||trainingSession||guildRaid||dailyBossSession||towerFloorSession||expeditionBattleStarting)return false;
 if(autoReplayDead(c)){stopAutoReplay();battle=null;screen="death";save();render();return false;}
 if(c.run.stage?.autoReplay){if(!battle)restoreSavedBattle(c);if(!battle||battle.characterId!==c.id||Number(battle.playerTurnCount)>=120){notify("Продолжи начатый бой вручную");return false;}screen="battle";battle.paused=false;}
 else {if(battle){notify("Заверши текущий бой");return false;}const reason=engine.autoReplayReason(c.id);if(reason){notify(reason);return false;}if(!prepareBattleDeckForNewRun(c))return false;ensureCardDeck(c);syncEquipmentCards(c);}
 stopAutoReplay();const cap=Math.max(1,Math.floor(Number(balance.auto_battle.default_max_stages)||250)),limit=Math.max(1,Math.min(cap,Math.floor(Number(options.maxStages)||cap)));
 autoReplaySession={characterId:c.id,runId:String(c.run.id||"run"),limit,cleared:0,xp:0};
 try{if(c.run.stage?.autoReplay){save();render();if(battle.actor?.type==="enemy"&&battle.enemyQueueState)resumeEnemyTurnQueue(120);queueAutoReplayStep();return true;}return openAutoReplayStage(c);}
 catch(error){stopAutoReplay();notify(error.message);return false;}
}
function completeAutoReplayUI(c,result){
 const session=autoReplaySession,wasRunning=activeAutoReplay(c),floor=Number(battle.stage);if(autoReplayTimer!==null)clearTimeout(autoReplayTimer);autoReplayTimer=null;stopBattleStatusLoop();battle=null;screen="map";selectedStage=c.progress.currentStage;save();
 if(wasRunning){session.cleared++;session.xp+=Number(result.xp)||0;}
 const stopReason=engine.autoReplayReason(c.id);
 if(wasRunning&&session.cleared<session.limit&&!stopReason&&!document.hidden&&!autoReplayOverlayOpen()){
  autoReplayTimer=setTimeout(()=>{autoReplayTimer=null;if(autoReplaySession!==session||!activeAutoReplay()||screen!=="map"||document.hidden||autoReplayOverlayOpen()){if(autoReplaySession===session){stopAutoReplay();render();}return;}try{openAutoReplayStage(c);}catch(error){stopAutoReplay();render();notify(error.message);}},180);return;
 }
 stopAutoReplay();render();showVictoryScreen({eyebrow:"АВТОБОЙ · "+(session?.cleared||1)+" ЭТАПОВ",title:stopReason||"Автобой завершён",xp:session?.xp??result.xp,silver:0,loot:[]},()=>{});
}
function beginStage(){
  const c=live();if(!c)return;
  if(c.pendingCardReward?.length&&!battle){showCardRewardScreen(c.pendingCardReward);return;}
  if(!battle&&c?.run?.pendingRelicChoices?.length&&showPendingBossRelicOffer(c))return;
  if(!prepareBattleDeckForNewRun(c))return;
  try{const plan=engine.beginStage(c.id,selectedStage);applyEventEncounter(c,plan);applyTeamTactics(c,plan);battle={characterId:c.id,stage:plan.stage,count:plan.count,ancientSetPieces:Math.max(0,Math.min(4,Number(c.run.stage?.relicSetPieces)||0)),enemies:null,targetIndex:0,enemy:null,enemyHp:0,enemyMax:0,shield:0,actor:{type:"player",id:"player",name:c.name},isPlayerTurn:true,playerTurnCount:0,round:1,cardsPlayedThisTurn:0,cardBlock:0,busy:false,paused:false,isCardAnimating:false,enemyQueueToken:0,enemyQueueState:null,actionDamageLedger:{},combatLog:[],comboProgress:{},bossDeadlineTurns:null};resetCardBattle(c);prepareEquipmentEnergyForBattle(c);drawCards(5);loadBattleEnemy();rollBattleObjective(c,plan,null);screen="battle";applyRelicOpening(c);noteSelectedDeckDiscoveries(c,plan.stage);save();render();}
  catch(error){notify(error.message);console.error("[Towerbound] stage start failed",error);}
 }
 // Card choice after a battle: every second floor, plus any floor with an elite or a boss.
 function shouldOfferCardReward(stage,enemies){return stage%2===0||(enemies||[]).some(enemy=>enemy&&(enemy.type==="boss"||enemy.type==="elite"));}
 function eligibleRewardCard(c,card){return !!card&&cardIsOpen(card,c)&&(card.classId==="common"||card.classId===c.classId)&&(!card.branchId||card.branchId===c.branch)&&card.type!=="curse"&&card.type!=="status"&&!card.effects?.unplayable;}
 function ensurePendingCardRewardOffer(c,stage,create=false){
  if(!c||live()?.id!==c.id)return null;
  if(!c.pendingCardReward?.length){if(!create)return null;const cards=generateCardReward(c);if(!cards.length)return null;c.pendingCardReward=cards;c.pendingCardRewardOffer=null;}
  const existing=c.pendingCardRewardOffer;if(existing?.version===1&&existing.characterId===c.id&&typeof existing.id==="string")return existing;
  const serial=Math.max(0,Number(c.cardRewardOfferSerial)||0)+1;c.cardRewardOfferSerial=serial;
  const eligible=x=>eligibleRewardCard(c,CARD_DATABASE[x?.id])&&!c.pendingCardReward.some(option=>option.id===x.id);const unlocked=unlockedCardIds();
  const sig=c.branch&&window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.signatureForClass(c.classId,c.branch).find(card=>eligible(card)&&!unlocked.includes(card.id)):null;
  const gift=sig||Object.values(CARD_DATABASE).find(card=>card?.rarity==="rare"&&!card.signature&&eligible(card)&&!c.pendingCardReward.some(option=>option.id===card.id));
  const curse=CARD_DATABASE.curse_wound;
  return c.pendingCardRewardOffer={version:1,id:String(c.id)+":reward:"+serial,characterId:c.id,stage:Number(stage)||Math.max(1,Number(c.progress?.currentStage)||1),riskGiftId:gift&&curse?.type==="curse"&&curse.effects?.unplayable?gift.id:null,riskCurseId:gift&&curse?.type==="curse"&&curse.effects?.unplayable?curse.id:null};
 }
 function currentRiskReward(c,offer){
  if(!offer)return null;const gift=CARD_DATABASE[offer.riskGiftId],curse=CARD_DATABASE[offer.riskCurseId];
  return eligibleRewardCard(c,gift)&&!c.pendingCardReward.some(option=>option.id===gift.id)&&(gift.signature?!!c.branch&&gift.branchId===c.branch:gift.rarity==="rare")&&curse?.id==="curse_wound"&&curse.type==="curse"&&curse.effects?.unplayable?{gift,curse}:null;
 }
 function rewardInstance(def,id){return {...def,effects:{...def.effects},isUpgraded:false,instanceId:id};}
 function offerCardReward(c){
  if(!c||live()?.id!==c.id)return;
  const previous=c.pendingCardRewardOffer,offer=ensurePendingCardRewardOffer(c,null,true);if(!offer)return;
  if(previous!==offer)save();showCardRewardScreen(c.pendingCardReward);
 }
 function appendEncounterReceipt(battle,result,actualSilver){
  if(!battle||!result)return;
  const r=battle.uiRewardReceipt||(battle.uiRewardReceipt={xp:0,silver:0,loot:[]});
  r.xp+=Math.max(0,Number(result.xp)||0);r.silver+=Math.max(0,Number(actualSilver??result.silver)||0);
  r.loot.push(...(Array.isArray(result.loot)?result.loot:[]).filter(Boolean));
 }
 function applyDefeatedEnemyReactions(c,enemy,stageComplete){
    const linked=window.TowerboundTactics,stage=c.run.stage,already=enemy.linkDeathConfirmed===true;
    if(!stageComplete&&stage?.killedIndices?.includes(enemy.index)&&Number.isInteger(enemy.linkPartnerIndex)){
     linked?.projectLinkedDeaths?.(stage,battle.enemies);
     const mate=linked?.linkPartner?.(enemy,battle.enemies),state=mate&&linked?.linkState?.(mate,battle.enemies);
     if(!already&&state?.broken){const message="Разрыв связи · "+(mate.name||"Напарник")+" наносит и получает +15% прямого урона";notify(message);logCombatEvent(message,"#b6c4ee");}
    }
    const tacticWeakBefore=(battle.enemies||[]).map(unit=>statusNumber(unit.weak));const reaction=window.TowerboundTactics?.onDeath(enemy,battle.enemies);if(enemy.tactic==="warlord")for(const [i,unit] of (battle.enemies||[]).entries()){if(statusNumber(unit.weak)>tacticWeakBefore[i])recordStatusChange(unit,"weak",tacticWeakBefore[i],statusSourceName(enemy)+" · падение знамени");}if(reaction&&!stageComplete){notify(reaction);logCombatEvent(reaction,"#ffd27a");}
    if(enemy.tactic==="bomber"){const blast=Math.max(1,Math.round(engine.maxHp(c)*(window.TowerboundTactics?.BOMB_FRACTION||.1))),room=Math.max(0,Number(c.run.playerHp||0)-1),dealt=Math.min(blast,room);if(dealt>0){damagePlayerHp(c,dealt);showPlayerDamageFlash();showFloatingText("player","-"+dealt,"#ff9b3d");logCombatEvent("Взрыв подрывника · "+dealt+" урона","#ff9b3d");}}
 }
 function unrecordedDefeatedEnemies(character,state=battle){
  const stage=character?.run?.stage,killed=new Set(stage?.killedIndices||[]);
  return (state?.enemies||[]).filter(enemy=>enemy&&Number.isFinite(Number(enemy.hp))&&enemy.hp!=null&&Number(enemy.hp)<=0&&Number.isInteger(enemy.index)&&stage?.mobs?.[enemy.index]&&!killed.has(enemy.index));
 }
 function finishTrainingEnemy(){
  if(!trainingSession||!battle||battle.finishingEnemy)return;
  const c=live(),stage=c?.run?.stage;if(!stage){finishTraining("abort");return;}
  const defeated=unrecordedDefeatedEnemies(c);
  if(!defeated.length&&(battle.enemies||[]).some(enemy=>enemy&&enemy.alive&&Number(enemy.hp)>0))return;
  battle.finishingEnemy=true;clearPendingTurnTimer();
  try{
   for(const enemy of defeated){
    stage.killedIndices.push(enemy.index);enemy.hp=0;enemy.alive=false;enemy.dead=true;
    applyDefeatedEnemyReactions(c,enemy,false);
   }
   const next=battle.enemies.find(enemy=>enemy.alive&&Number(enemy.hp)>0);
   if(!next){const allDefeated=Array.isArray(stage.mobs)&&stage.mobs.length>0&&stage.mobs.every((_,index)=>stage.killedIndices.includes(index));if(allDefeated&&trainingSession.rematch&&stage.mobs.some((mob,index)=>mob.type==="boss"&&stage.killedIndices.includes(index))&&Number(c.run.playerHp)>0)trainingSession.rematchVerified=true;finishTraining(allDefeated?"win":"abort");return;}
   // Same queue-token transition as normal combat, but no engine.finishEnemy, XP or loot.
   battle.finishingEnemy=false;battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle.busy=false;battle.actor={type:"player",id:"player",name:c.name};
   const carryShield=battle.nextDamageShield||0;
   loadBattleEnemy(next.index);if(!battle)return;battle.nextDamageShield=carryShield;
   if(c.classId==="destroyer"){battle.playerDamageBuff=balance.procs.destroyer.value;battle.playerDamageBuffTurns=Math.max(1,Number(balance.procs.destroyer.duration_turns)||1);}
   render();
  }catch(error){finishTraining("abort");notify("Тренировка остановлена · "+String(error.message||error));}
 }
 function finishCurrentEnemy(){
  if(trainingSession){finishTrainingEnemy();return;}
  if(!battle||battle.finishingEnemy)return;
  const c=live();if(!c)return;
  const defeated=unrecordedDefeatedEnemies(c),hasLiving=(battle.enemies||[]).some(enemy=>enemy&&enemy.alive&&Number(enemy.hp)>0);
  // Duplicate/stale death callbacks must not advance, reward, disrupt a queued attack,
  // or select a healthy fallback target. Only a new zero-HP enemy can be paid.
  if(!defeated.length&&hasLiving)return;
  const isTower=!!(towerFloorSession&&battle.towerFloor),isDaily=!!battle.dailyBoss;
  if(isTower||isDaily){
   // These temporary encounters award victory for the main enemy, not for its summoned adds.
   if(defeated.some(enemy=>enemy.index===0)){if(isTower)finishTowerFloor(true);else finishDailyBoss(true);return;}
   if(!defeated.length){if(!hasLiving){if(isTower)finishTowerFloor(false,{abort:true});else finishDailyBoss(false);}return;}
   const stage=c.run.stage;for(const enemy of defeated){stage.killedIndices.push(enemy.index);enemy.hp=0;enemy.alive=false;enemy.dead=true;applyDefeatedEnemyReactions(c,enemy,false);}
   const next=(battle.enemies||[]).find(enemy=>enemy.alive&&Number(enemy.hp)>0);
   if(next){loadBattleEnemy(next.index);return;}
   if(isTower)finishTowerFloor(false,{abort:true});else finishDailyBoss(false);return;
  }
  if(c.run.stage?.autoReplay&&!defeated.length)return;
  battle.finishingEnemy=true;clearPendingTurnTimer();
  try{
   const queue=defeated;
   let last=null,relicIds=[];
   const archiveStage=c.run.stage;
   const livingFinalMap=c.run.expeditionMap,livingFinalNode=window.TowerboundExpeditionMap?.getNode(livingFinalMap,livingFinalMap?.currentNodeId),livingFinalContext=livingFinalNode?livingCombatContext(c,livingFinalMap,livingFinalNode,archiveStage):null,livingFirstClear=Number(livingFinalMap?.stage)>Number(c.progress.highestEver||0);
   const bossArchiveEvidence=archiveStage?.boss&&Number(battle.stage)===Number(archiveStage.stage)&&battle.characterId===c.id&&!battle.guildRaid&&!battle.dailyBoss&&!battle.towerFloor&&!archiveStage.autoReplay&&!archiveStage.temporaryEncounterType?{
    version:1,stage:archiveStage.stage,runId:c.run.id,encounterIndex:Number(archiveStage.expeditionEncounterIndex)||0,classId:c.classId,branch:c.branch,level:Number(c.level),rounds:Number(battle.round),completedTurns:Number(battle.playerTurnCount)
   }:null;
   for(const enemy of queue){
    if(!engine.getChar(c.id).run.stage)break;
    const silverBefore=Number(c.silver)||0;
    last=engine.finishEnemy(c.id,{speed2:!!c.run.speed2,targetIndex:enemy.index,...(bossArchiveEvidence?{bossArchiveEvidence}:{})});
    appendEncounterReceipt(battle,last,(Number(c.silver)||0)-silverBefore);
    if(window.TowerboundHaptics&&last?.loot?.some(item=>["Легендарная","Богоподобная"].includes(item?.rarity)))tactileFeedback("loot");
    enemy.hp=0;enemy.alive=false;enemy.dead=true;
    applyDefeatedEnemyReactions(c,enemy,last.stageComplete);
    if(last.relicChoices?.length)relicIds=last.relicChoices.map(item=>typeof item==="string"?item:item.id);
    if(last.stageComplete)break;
   }
   if(last?.encounterComplete&&!last.stageComplete){
    stripBattleTemporaryCards(c);
    // Every expedition encounter can carry its own optional objective.
    // Resolve it before clearing the battle snapshot so a successful objective
    // is not silently discarded when the player returns to the route map.
    resolveBonusBattle(c,Number(battle.stage)||0,Number(battle.round)||1);
    resolveBattleObjective(c,Number(battle.stage)||0);
    const API=window.TowerboundExpeditionMap,map=c.run.expeditionMap;
    if(API&&map){const receipt=battle.uiRewardReceipt||last||{};const portal=API.getNode(map,map.currentNodeId)?.eventKind==="destroy_portal";const settled=completePortalVictoryNode(c,map,battle);if(c.run.stage)c.run.stage.uiBattleSnapshot=null;battle=null;screen="map";save();render();notify("Событие пройдено · путь открыт");showVictoryScreen({eyebrow:"ВРАГ ПОВЕРЖЕН",title:"Победа в схватке",xp:receipt.xp,silver:receipt.silver,loot:receipt.loot},()=>{if(live()?.id!==c.id)return;pendingRewardReturn.set(c.id,showExpeditionMap);pumpRewardFlow(c);});if(portal&&settled)rewardVisual("portal",captureRewardVisual(document.querySelector(".tb-victory-modal .tb-victory-hero-art")));return;}
   }
   // Defensive completion path: animation hooks or an interrupted UI update must
   // never leave the player in an empty arena after the final enemy is gone.
   // The engine's killedIndices are authoritative for expedition node completion.
   if(battle&&!last?.stageComplete&&!(battle.enemies||[]).some(enemy=>enemy&&enemy.alive&&Number(enemy.hp)>0)){
    const stageData=c.run.stage,allEngineEnemiesDefeated=!!stageData&&Array.isArray(stageData.mobs)&&stageData.mobs.length>0&&stageData.mobs.every((_,index)=>(stageData.killedIndices||[]).includes(index));
    const API=window.TowerboundExpeditionMap,map=c.run.expeditionMap;
    if(allEngineEnemiesDefeated){
     stripBattleTemporaryCards(c);
     const receipt=battle.uiRewardReceipt||last||{};
     resolveBonusBattle(c,Number(battle.stage)||0,Number(battle.round)||1);
     resolveBattleObjective(c,Number(battle.stage)||0);
     if(API&&map)completePortalVictoryNode(c,map,battle);
     if(c.run.stage)c.run.stage.uiBattleSnapshot=null;
     battle=null;screen="map";save();render();notify("Последний противник повержен · бой завершён");
     showVictoryScreen({eyebrow:"ВРАГ ПОВЕРЖЕН",title:"Победа в схватке",xp:receipt.xp,silver:receipt.silver,loot:receipt.loot},()=>{if(live()?.id!==c.id)return;if(API&&map)pendingRewardReturn.set(c.id,showExpeditionMap);pumpRewardFlow(c);});return;
    }
    if(!allEngineEnemiesDefeated){
     const next=(battle.enemies||[]).find(enemy=>enemy&&enemy.alive&&Number(enemy.hp)>0);
     if(next)loadBattleEnemy(next.index);
     else throw new Error("Противник исчез до фиксации результата боя. Повтори завершение боя.");
    }
   }
   if(last?.stageComplete&&last.autoReplay){completeAutoReplayUI(c,last);return;}
   if(last?.stageComplete){
    const completedMap=c.run.expeditionMap,C=window.TowerboundLivingCombatRules;
    if(completedMap&&Number(completedMap.stage)===Number(battle.stage)&&completedMap.currentNodeId==="boss"){
     // Final evidence was captured before finishEnemy advanced progress.
     if(livingFinalMap===completedMap&&livingFinalNode===completedMap.boss&&livingFinalContext?.final)livingTrialReceipt(c,completedMap,livingFinalNode,battle,livingFinalContext,true,true,livingFirstClear);
     completedMap.boss.status="cleared";completedMap.completed=true;
     const oath=C?.claimOath?.(completedMap);
     const conclusions=window.TowerboundLivingAdventures?.finishFloor?.(completedMap)||[];
     if(!oath&&completedMap.living?.combat?.oath?.failed)conclusions.push("Клятва не выполнена: "+(completedMap.living.combat.oath.failureReason||"условия не соблюдены"));
     for(const line of conclusions)logExpeditionEvent(line,"#d3a1de");
     if(conclusions.length)last.routeNotices=conclusions;
     if(oath){const reward=engine.grantLivingOathReward?.(c.id,oath);if(reward){appendEncounterReceipt(battle,reward);last.xp=(Number(last.xp)||0)+reward.xp;last.silver=(Number(last.silver)||0)+reward.silver;last.loot=[...(last.loot||[]),...reward.loot];logExpeditionEvent("Клятва этажа выполнена · тайник клятвы получен","#d9c28d");}}
    }
    let bossFinish=null;try{const boss=(battle.enemies||[]).find(e=>e.type==="boss"&&e.hp<=0);if(boss)bossFinish=window.TowerboundVisual210CombatCinema?.bossReceipt?.({...boss,name:bossProfile(boss,Number(battle.stage)).name},last.stageComplete,combatActorElement(boss)?.querySelector(".new-enemy-img"))||null;}catch(_){}const completedBossStage=Number(battle.stage)||0,echoEntry=balance?.lore?.entries?.find(entry=>Number(entry.unlock_stage)===completedBossStage);
    if(completedBossStage%10===0&&echoEntry){const bossEnemy=(battle.enemies||[]).find(enemy=>enemy?.type==="boss");c.run.pendingEchoStage=completedBossStage;c.run.pendingEchoBossName=String(bossEnemy?bossProfile(bossEnemy,completedBossStage).name:battle.enemy?.name||"Страж Башни");}
    resolveBonusBattle(c,completedBossStage,Number(battle.round)||1);resolveBattleObjective(c,completedBossStage);announceCardUnlocks(c);grantBossDeckProgress(c,completedBossStage);const offerCard=c.run.expeditionMap?.selectedRouteId!=="swift"&&shouldOfferCardReward(completedBossStage,battle.enemies);const cardOffer=offerCard?ensurePendingCardRewardOffer(c,completedBossStage,true):null;const receipt=battle.uiRewardReceipt||last||{};stripBattleTemporaryCards(c);logExpeditionEvent("Этап "+battle.stage+" пройден · награды сохранены","#9bd6a4");battle=null;selectedStage=c.progress.currentStage;screen="map";save();render();notify("Этаж пройден · награды сохранены");
    showVictoryScreen({eyebrow:"ЭТАЖ "+completedBossStage+" ПРОЙДЕН",title:"Победа",xp:receipt.xp,silver:receipt.silver,loot:receipt.loot,relicEcho:last?.relicEcho,bossFinish:bossFinish,routeNotices:last?.routeNotices},()=>{
    if(live()?.id!==c.id)return;
    pumpRewardFlow(c);});
    return;
   }
   battle.finishingEnemy=false;battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle.busy=false;battle.actor={type:"player",id:"player",name:c.name};
   const result=last||{};
   result.nextTargetIndex=result.nextTargetIndex??(battle.enemies||[]).findIndex(enemy=>enemy.alive&&enemy.hp>0);
   const carryShield=battle.nextDamageShield||0;
   loadBattleEnemy(result.nextTargetIndex);
   if(!battle)return;
   battle.nextDamageShield=carryShield;
   if(c.classId==="destroyer"){battle.playerDamageBuff=balance.procs.destroyer.value;battle.playerDamageBuffTurns=Math.max(1,Number(balance.procs.destroyer.duration_turns)||1);}
   save();render();if(relicIds.length)showPendingBossRelicOffer(c);
  }catch(error){battle.finishingEnemy=false;recoverBattleControl(error,"Не удалось завершить противника");}
 }
 function reconcileBattleCompletion(){
  if(!battle)return true;
  const dead=unrecordedDefeatedEnemies(live()).length>0;
  if(dead){finishCurrentEnemy();return true;}
  if(!(battle.enemies||[]).some(enemy=>enemy&&enemy.alive&&Number(enemy.hp)>0)){finishCurrentEnemy();return true;}
  return false;
 }
 function endFromDamage(){if(live()?.run?.stage?.autoReplay&&!trainingSession){stopAutoReplay();live().run.autoReplayDeathPending=true;delete live().run.stage.uiBattleSnapshot;}if(trainingSession){finishTraining("loss");return;}if(towerFloorSession&&battle?.towerFloor){finishTowerFloor(false);return;}if(battle?.dailyBoss){finishDailyBoss(false);return;}const defeatedHero=live(),defeatedMap=defeatedHero?.run?.expeditionMap,defeatedNode=window.TowerboundExpeditionMap?.getNode(defeatedMap,defeatedMap?.currentNodeId);if(battle&&defeatedNode)livingTrialReceipt(defeatedHero,defeatedMap,defeatedNode,battle,livingCombatContext(defeatedHero,defeatedMap,defeatedNode),false,false,false);clearPendingTurnTimer();if(battle)battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;if(!settings().disable_screen_shake){root.classList.remove("tb-death-shaking");void root.offsetWidth;root.classList.add("tb-death-shaking");setTimeout(()=>root.classList.remove("tb-death-shaking"),620);}battle=null;screen="death";save();render();}
 // Keep displayed costs, the planner and actual spending on the same rules.
 function tacticalPrice(card,c,state){
  if(card.arenaObjectAction)return{cost:1,freeTotem:false,freeDuelistSkill:false,isXCost:false,xEnergy:1,healthCost:0};
  const freeTotem=c.classId==="shaman"&&!!state.shamanFreeMode&&Number(c.totem)>=3;
  const freeDuelistSkill=c.classId==="duelist"&&!!state.duelistFreeSkill&&["skill","power"].includes(card.type);
  const isXCost=!!(card.isXCost||card.costX);
  const baseCost=isXCost?Number(c.currentEnergy):Math.max(0,Number(card.cost)||0);
  const dailyDiscount=c.run?.dailyChallengeActive&&c.run.dailyChallengeModifier==="blood"?1:0;
  const ordinaryCost=state.guildRaid||freeTotem||freeDuelistSkill?0:Math.max(0,baseCost-dailyDiscount-Math.max(0,Number(state.nextCardCostReduction)||0));
  const useArcaneDiscount=!isXCost&&ordinaryCost>0&&Number(state.arcaneHuntDiscount)>0,cost=ordinaryCost-(useArcaneDiscount?1:0);
  return {cost,useArcaneDiscount,freeTotem,freeDuelistSkill,isXCost,xEnergy:state.guildRaid&&isXCost?Math.max(1,Number(c.energy)||3):cost,healthCost:!state.guildRaid&&dailyDiscount?2:0};
 }
 function tacticalLock(card,c,effects){
  if(effects.unplayable||(["curse","status"].includes(card.type)&&card.id!=="status_slime"))return "Карта недоступна";
  if(c.classId==="duelist"&&(card.finisher||effects.finisher||card.tags?.includes?.("finisher"))&&(Number(c.charges)||0)<3)return "Нужно 3 заряда";
  return "";
 }
 function tacticalPlan(rows,hero,state,defend,need){
  // At most 10 × 9 × 8 paths. Only known energy and discounts carry over.
  let best={score:0,path:[],spent:0};
  function visit(c,s,path,damage,block,spent){
   if(c.run?.dailyChallengeActive&&c.run.dailyChallengeModifier==="blood"&&path.length>0&&path.length*2>=c.run.playerHp)return;
   const value=Math.min(damage,Number(state.enemy?.hp)||Infinity);
   const score=defend?Math.min(need,block)*100000+value:value*100000+Math.min(need,block);
   if(score>best.score||score===best.score&&(spent<best.spent||spent===best.spent&&path.length<best.path.length))best={score,path,spent};
   if(path.length>=Math.min(3,20-(state.cardsPlayedThisTurn||0))||damage>=state.enemy?.hp)return;
   for(const row of rows){
    if(row.lock||path.includes(row)||row.card.isXCost||row.card.costX)continue;
    const price=tacticalPrice(row.card,c,s);
    if(price.cost>c.currentEnergy)continue;
    const next={...s};
    if(price.freeTotem)next.shamanFreeMode=false;
    if(price.freeDuelistSkill)next.duelistFreeSkill=false;
    if(price.useArcaneDiscount)next.arcaneHuntDiscount=0;
    if(!price.freeTotem&&next.nextCardCostReductionCards>0){
     next.nextCardCostReductionCards--;
     if(!next.nextCardCostReductionCards)next.nextCardCostReduction=0;
    }
    const fx=row.effects;
    if(fx.nextCardCostReduction>0){
     next.nextCardCostReduction=(Number(next.nextCardCostReduction)||0)+Number(fx.nextCardCostReduction);
     next.nextCardCostReductionCards=Math.max(1,Math.floor(Number(fx.nextCardsCostReduction)||1));
    }
    const currentEnergy=Math.min(Math.max(5,Number(c.energy)||3),c.currentEnergy-price.cost+Math.max(0,Number(fx.energy)||0));
    visit({...c,currentEnergy},next,path.concat(row),damage+row.damage,block+row.block,spent+price.cost);
   }
  }
  visit(hero,state,[],0,0,0);
  return best.path;
 }
 function tacticalPiles(list){
  const groups=new Map();
  for(const card of list){
   const key=JSON.stringify([card.id,card.name,!!card.isUpgraded,!!card.battleUpgraded,card.cost]);
   if(!groups.has(key))groups.set(key,{card,count:0});
   groups.get(key).count++;
  }
  return [...groups.values()].sort((a,b)=>b.count-a.count||String(a.card.name).localeCompare(String(b.card.name),"ru"));
 }
 function tacticalForecast(enemies,block,shield,hits){
  let total=0,loss=0;
  const threats=enemies.map(enemy=>{
   const type=enemy.intent?.adaptive?enemy.intent.type:enemy.provoked&&enemy.role==="healer"?"attack":enemy.intent?.type||"attack";
   const skip=enemy.stunned||enemy.role==="saboteur"||["heal","sabotage","boss_guard","summon_minion","shield_ally","adaptive_brace","adaptive_cleanse"].includes(type)||(typeof window!=="undefined"&&window.TowerboundCombatDepth?.NON_ATTACK?.has(type));
   const strikes=skip?[]:hits(enemy,type);
   let damage=0;
   for(const hit of strikes){
    damage+=hit;
    const route=typeof window!=="undefined"&&window.TowerboundTactics?.resolveAdaptiveBlock?.(hit,block,enemy.intent)||{absorbed:Math.min(block,hit),incoming:Math.max(0,hit-block),block:Math.max(0,block-hit)};
    block=route.block;
    loss+=Math.max(0,route.incoming-shield);
    shield=0;
   }
   total+=damage;
   return {enemy,damage,type};
  });
  return {total,loss,threats};
 }
 // End of pure tactical calculations.
 function openTactics(){
  if(!battle||battle.actor?.type!=="player"||battle.paused||battle.busy||battle.isCardAnimating||battle.guildRaid||document.getElementById("tbTactics"))return;
  const c=live(),session=battle,targets=battle.enemies.filter(e=>e.alive&&e.hp>0);
  const target=targets.find(e=>e.index===battle.targetIndex)||targets[0];
  if(!target)return;
  const stats=engine.getCombatStats(c),armor=Number(battle.cardBlock)||0;
  const {total,loss,threats}=tacticalForecast(targets,armor,Number(battle.nextDamageShield)||0,(enemy,type)=>{
   return enemyIntentHits(enemy,type);
  });
  const rows=c.hand.map(card=>{
   const plan=previewCardOutcome(card,target,null,true);
   return {card:cardChoiceOptions(card,c,target,battle).length>1?{...card,name:card.name+" · осн. вариант"}:card,effects:plan.effects,price:plan.price,lock:plan.lock||(plan.deadFromCost?"Цена: смерть":""),damage:plan.byTarget[target.index]?.damage||0,block:plan.block};
  });
  const panel=document.createElement("dialog");
  panel.id="tbTactics";
  panel.setAttribute("aria-labelledby","tbTacticsTitle");
  const hp=Math.max(0,Math.ceil(c.run.playerHp)),fatalBoss=targets.find(enemy=>enemy.type==="boss"&&enemy.intent?.bossFatal),hurt=fatalBoss?100:Math.min(100,loss/Math.max(1,hp)*100);
  const name=e=>esc(e.type==="boss"?bossProfile(e).name:e.name||balance.mobs.roles[e.role]?.name||"Враг");
  panel.innerHTML='<header><div><small>ЭТАП '+Number(battle.stage)+' ・ РАУНД '+Number(battle.round)+'</small><h2 id="tbTacticsTitle">Совет боя</h2></div><button data-close aria-label="Закрыть" autofocus>×</button></header>'+
   '<div class="tc-vitals"><div>ОЗ после ударов <b>'+hp+' → ≈'+(fatalBoss?"0 при ярости":Math.max(0,hp-loss))+'</b></div><div>Броня <b>'+armor+'</b></div><div>Энергия <b>'+Number(c.currentEnergy)+'</b></div></div>'+
   '<div class="tc-meter"><i style="width:'+(100-hurt)+'%"></i></div>'+
   '<nav aria-label="Совет боя"><button data-view="0">План хода</button><button data-view="1">Угрозы · '+total+'</button><button data-view="2">Колода</button></nav><section></section>';
  const body=panel.querySelector("section");
  let defend=!fatalBoss&&loss>0,view=0;
  const councilBoss=targets.find(enemy=>enemy.type==="boss");
  const bossHabit=councilBoss&&bossReactionGuide(councilBoss),bossHabitMarkup=bossHabit?'<p><b>'+esc(bossHabit.name)+'</b> · '+esc(bossHabit.hint)+'</p>':"";
  const bossGuide=councilBoss?'<details><summary>Как победить босса: фазы, разлом и срок</summary>'+bossHabitMarkup+'<p>Разлом: нанеси '+Math.ceil(Math.max(1,councilBoss.maxHp)*.2)+' урона здоровью босса за один ход (20% макс. ОЗ). Полная шкала оглушает на следующий ход врага. После каждого хода шкала сбрасывается. Оглушение и броня не отменяют смертельную ярость.</p><p>На 70% ОЗ появятся 2 прислужника, на 40% — сокрушительный удар и слабость, на 10% — финальная фаза со сроком '+Math.max(1,Number((balance.bosses.phases||[]).find(p=>p.phase===4)?.player_turn_deadline??4))+' хода. На 16-м ходе босса герой погибает, даже если босс оглушён. Победи до срабатывания ярости.</p></details>':"";
  function draw(){
   panel.querySelectorAll("nav button").forEach((b,i)=>b.setAttribute("aria-pressed",String(i===view)));
   if(view===0){
    const plan=tacticalPlan(rows,c,battle,defend,loss);
    body.innerHTML='<div class="tc-options"><button data-mode="attack" aria-pressed="'+!defend+'">Урон</button><button data-mode="guard" aria-pressed="'+defend+'">Защита</button></div>'+
     (fatalBoss?'<p class="tc-alert">Срок ярости босса истекает: защита и оглушение не спасут. Нужно победить босса до её срабатывания.</p>':loss>=hp?'<p class="tc-alert">Удары могут стать смертельными. Проверь защиту и зелья.</p>':'')+
     bossGuide+'<p>Цель · '+name(target)+' · '+Math.ceil(target.hp)+' ОЗ</p>'+
     (plan.length?'<ol>'+plan.map(r=>'<li>'+esc(r.card.name)+'</li>').join("")+'</ol>':'<p>Нет подходящей серии. Проверь эффекты карт.</p>')+
     (c.run.dailyChallengeActive&&c.run.dailyChallengeModifier==="blood"?"<p>Цена крови · −2 ОЗ за каждую карту</p>":"")+
     '<small>До трёх карт по текущим значениям. Без карт X и будущих усилений. После розыгрыша открой совет ещё раз.</small>'+
     '<h3>В руке · '+rows.length+'</h3>'+rows.map(r=>'<details><summary><b>'+esc(r.card.name)+'</b> · '+(r.lock||((r.price.isXCost?"X = ":"")+r.price.cost+" эн."+(r.price.cost>c.currentEnergy?" · не хватает":"")+(r.damage?" · ≈"+r.damage+" урона":"")+(r.block?" · +"+r.block+" брони":"")))+'</summary>'+esc(r.card.description||"")+'</details>').join("");
   }else if(view===1){
    const floor=Number(battle.stage)||1,tier=Math.max(1,Math.min(5,Math.ceil(floor/50))),adaptiveGuide=!councilBoss&&floor>=8&&!battle.dailyBoss&&!battle.towerFloor&&!c.run?.dailyChallengeActive&&!c.run?.stage?.temporaryEncounterType?'<details><summary>Тактика противников · глава '+tier+'</summary><p>Враги реагируют на карты предыдущего хода. Поздние группы также заранее объявляют стартовый обход брони или прикрытие. Поддержку можно сорвать.</p><p>'+esc(["Стойка от серии ударов","Срочное лечение и прикрытие союзника","Помехи по ритму атак и навыков","Обход части брони после чрезмерной защиты","Очищение союзников от яда и крови"][tier-1])+'</p><p>Эти приёмы добавляются по главам и не увеличивают базовые характеристики врагов.</p></details>':"";
    body.innerHTML='<h3>'+(fatalBoss?"Срок ярости босса истекает":loss>=hp?"Опасность гибели":loss?"Под угрозой ≈"+loss+" ОЗ":"Прямой урон перекрыт")+'</h3>'+
     bossGuide+adaptiveGuide+threats.map(({enemy,damage,type})=>'<button class="tc-enemy" data-enemy="'+Number(enemy.index)+'" aria-pressed="'+(target===enemy)+'"><b>'+name(enemy)+' · '+Math.ceil(enemy.hp)+' ОЗ</b><span>'+esc(enemy.intent?.bossFatal?enemy.intent.label:enemy.stunned?"Оглушение":enemy.intent?.label||"Атака")+' · ≈'+damage+' урона</span><small>'+esc((()=>{const info=window.TowerboundTactics?.tacticState(enemy,battle.enemies,battle);const link=window.TowerboundTactics?.linkState?.(enemy,battle.enemies);return [info?info.name+" · "+info.compact+" · "+info.detail:"",link?link.name+" · "+link.detail:"",enemy.intent?.adaptiveDetails||"",enemy.intent?.bossDetails||""].filter(Boolean).join(" · ");})())+(enemy.reflectTurns>0?" Отражение активно.":"")+'</small></button>').join("")+
     '<p>Нажми на противника, чтобы выбрать цель и вернуться в бой.</p>'+
     '<small>Прогноз учитывает прямые удары, броню и щит. Яд, кровотечение, ответные приёмы, лечение и смена фаз могут изменить исход.</small>';
   }else{
    body.innerHTML='<small>Доля копий в колоде до перемешивания. Порядок добора скрыт.</small>'+
     [["Добор",c.deck],["Сброс",c.discard],["Изгнание",c.exhaustPile]].map(([title,list=[]],i)=>'<h3>'+title+' · '+list.length+'</h3>'+tacticalPiles(list).map(({card,count})=>'<details><summary>'+esc(card.name)+(card.isUpgraded||card.battleUpgraded?" ✦":"")+' ×'+count+(i===0?" · "+Math.round(100*count/list.length)+"%":"")+'</summary>'+esc(card.description||"")+'</details>').join("")).join("");
   }
   body.scrollTop=0;
  }
  panel.onclick=event=>{
   const btn=event.target.closest("button");
   if(!btn)return;
   const data=btn.dataset;
   if("close" in data||session!==battle||battle.paused||battle.actor?.type!=="player"){panel.close();return;}
   if("enemy" in data){panel.close();setBattleTarget(Number(data.enemy));return;}
   if("view" in data)view=Number(data.view);
   if(data.mode)defend=data.mode==="guard";
   draw();
  };
  panel.onclose=()=>panel.remove();
  draw();
  document.body.appendChild(panel);
  panel.showModal();
 }

 function previewArmor(c,effects,stats,armorRefine=(c.gear||[]).filter(item=>item&&["chest","head","legs","hands",1,2,3,4].includes(item.slot)).reduce((sum,item)=>sum+Math.max(0,Number(item.refine)||0),0),state=battle,cache=null){
  return Number(effects.block)>0?Math.max(0,Math.round(Number(effects.block)*(1+Math.max(0,Number(stats.defense)||0)/100)+armorRefine*3+getCardBlockTalentBonus(c,cache)+Math.max(0,Number(state.relicBlockBonus)||0)+(Number(state.dexterity)||0))):0;
 }
 function enemyStrike(c,enemy,plannedAction,turn){
   const stats=engine.getEnemyStats(c.id,battle.stage,enemy),weakMultiplier=Number(enemy.weak)>0?.75:1,bossPhase=enemy.type==="boss"?Math.max(1,Number(enemy.phase)||1):1;

   const dailyMultiplier=c.run.dailyChallengeActive&&c.run.dailyChallengeModifier==="rage"?1.2:1,slowMultiplier=Number(enemy.slowTurns)>0?1-Math.max(0,Math.min(1,Number(enemy.slowReduction)||0)):1;
   const berserk=enemy.type==="elite"&&enemy.mechanic==="berserk"&&enemy.hp/Math.max(1,enemy.maxHp)<=(balance.elite_mechanics.berserk.health_threshold||.3)?(balance.elite_mechanics.berserk.damage_multiplier||2):1;
   const teleport=enemy.type==="elite"&&enemy.mechanic==="teleport"&&turn%3===0?1+(balance.elite_mechanics.teleport.bonus_damage_fraction||.2):1;
   const heavy=plannedAction==="boss_heavy"?1.55:plannedAction==="boss_quake"?1.25:plannedAction==="adaptive_feint"?(window.TowerboundTactics?.adaptiveDamageMultiplier?.({type:plannedAction,adaptive:"feint"})??.85):1;
   return Math.max(1,Math.round(Number(stats.damage||0)*weakMultiplier*dailyMultiplier*(bossPhase>=3?1.15:1)*slowMultiplier*berserk*teleport*heavy*(window.TowerboundTactics?.damageDealtMultiplier(enemy,battle.enemies,battle)??1)*(window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.enemyDamageMultiplier(balance,enemy)*window.TowerboundDeckSynergy.enrageMultiplier(balance,battle.playerTurnCount,enemy.type,battle.enemies):1)));
 }
 function mitigatedStrike(c,attacker,raw,counterDamageMultiplier,playerStats){
  const setDamageReduction=Math.max(0,Math.min(.75,Number(playerStats.damageReduction)||0));
  let incoming=Math.max(0,Math.round(raw*engine.mitigationMultiplier(playerStats.defense,battle.stage)*(1-setDamageReduction)*counterDamageMultiplier));
  const bleedAttack=attacker?.role==='bleed'||attacker?.intent?.type==='bleed'||attacker?.intent?.damageType==='bleed';if(bleedAttack)incoming=Math.round(incoming*(1-Math.min(.75,Math.max(0,Number(c.guildBuffs?.bleed_resist)||0)*.05)));
  if((battle.enemyDamageReductionTurns||0)>0)incoming=Math.round(incoming*(1-(battle.enemyDamageReduction||0)));
  return incoming;
 }
 function battlePotionBlockReason(c){
  const stage=c.run.stage;
  if(battle.endlessChallenge||stage?.temporaryEncounterType==="tower"&&stage.endlessChallengeMode)return "Испытание: нельзя";
  const target=stage?.mobs?.[stage.targetIndex??stage.enemyIndex];
  const noBossPotion=stage?.temporaryEncounterType==="tower"?stage.temporaryBossNoPotion===true:engine.getRunModifierPlan(c.id).multipliers.bossNoPotion;
  if(target?.type==="boss"&&noBossPotion)return "Босс: нельзя";
  if(!balance.difficulty.modes[c.difficulty||balance.difficulty.default]?.potion_belt)return "Хардкор: нельзя";
  if(stage?.potionUsedTargets?.includes(stage.targetIndex??stage.enemyIndex))return "Уже использовано";
  return "";
 }
 function toggleBattleSpeed(){
  if(!battle)return;
  battle.fastBattle=!battle.fastBattle;
  engine.saveSettings({fast_battle:battle.fastBattle});save();render();
 }
 function battleScreen(){
  battle.fastBattle=settings().fast_battle===true;
  // Combat-only original item art; the shop mapping remains unchanged.
  const battlePotionArt=item=>{const f=Number(item?.healFraction);return f>0&&f<=.1?ITEM_ART_BY_ID.heal_10:f>.1&&f<=.25?ITEM_ART_BY_ID.heal_25:f>.35?ITEM_ART_BY_ID.heal_50:ITEM_ART_BY_ID.heal_35;};
  const c=live(),hp=engine.maxHp(live()),arenaBackground=arenaBackgroundForStage(battle.stage||selectedStage||1);
  const hpPct=Math.max(0,Math.min(100,(Number(c.run.playerHp)||0)/Math.max(1,hp)*100));
  const currentPotionStage=Math.max(1,Number(c.progress?.currentStage)||1),lastPotionStageRaw=c.run?.lastPotionStage;
  const lastPotionStage=lastPotionStageRaw===null||lastPotionStageRaw===undefined||!Number.isFinite(Number(lastPotionStageRaw))||Number(lastPotionStageRaw)>currentPotionStage?null:Number(lastPotionStageRaw);
  const potionCooldown=lastPotionStage===null?0:Math.max(0,5-(currentPotionStage-lastPotionStage));
  const ancientSetPieces=Math.max(0,Math.min(4,Number(battle.ancientSetPieces)||0)),ancientSetAwakened=ancientSetPieces>=2,ancientSetTierClass=ancientSetPieces>=4?"tier-4":ancientSetPieces>=3?"tier-3":ancientSetPieces>=2?"tier-2":"tier-0";
  const ancientSetNames={assassin:"Око Безмолвной Охоты",bishop:"Первый Свет",dragonkin:"Сердце Древнего Дракона",destroyer:"Кулак Прародителя",elemental:"Призма Семи Истоков",duelist:"Зеркало Последнего Выпада",shaman:"Тотем Корней Мира"};
  const ancientSetEffects={assassin:"ПЕРВАЯ АТАКА ×2",bishop:"+8 ЗДОРОВЬЯ",dragonkin:"+14 СТАРТОВОЙ БРОНИ",destroyer:"+2 УРОНА АТАК",elemental:"+2 СИЛЫ МАГИИ",duelist:"+2 БРОНИ ЗАЩИТЫ",shaman:"+1 СЛАБОСТЬ ВСЕМ ВРАГАМ"};
  const ancientSetMarkup=ancientSetPieces>0?'<div class="tb-battle-set-mark '+(ancientSetAwakened?'is-awakened '+ancientSetTierClass:'is-gathering')+'"><span class="tb-battle-set-sigil">'+(ancientSetPieces>=4?'✦':ancientSetPieces===3?'✧':'◇')+'</span><span class="tb-battle-set-copy"><b>'+(ancientSetPieces>=4?'ПОЛНОЕ ПРОБУЖДЕНИЕ':ancientSetPieces===3?'РЕЗОНАНС · II СТУПЕНЬ':'РЕЗОНАНС · I СТУПЕНЬ')+'</b><small>'+ancientSetPieces+'/4</small><span class="tb-battle-set-progress" aria-label="'+ancientSetPieces+' из 4 реликвий">'+[1,2,3,4].map(n=>'<i class="'+(n<=ancientSetPieces?'is-lit':'')+'"></i>').join("")+'</span></span></div>':'';
  ensureLoadout(c);
  const enemies=battle.enemies.filter(enemy=>enemy&&enemy.alive&&Number(enemy.hp)>0).sort((a,b)=>a.index-b.index);
  // Formation follows encounter identity, never selected target.
  const primaryEnemy=enemies.find(e=>e.type==="boss")||enemies.find(e=>Number(e.summonsUsed)>0)||enemies.find(e=>e.type==="elite")||enemies[0];
  const trio=enemies.length===3;
  const flanks=trio?enemies.filter(e=>e!==primaryEnemy):[];
  let summonedVisualIndex=0;
  const enemyMarkup=enemies.map(target=>{
   const isSummonedMob=String(target.id||"").startsWith("boss-add-")||String(target.id||"").startsWith("tactic-add-");
   const summonSlot=isSummonedMob?++summonedVisualIndex:0;
   const isSummoner=(target.type==="boss"&&battle.bossAddsSummoned)||Number(target.summonsUsed)>0;
   const targetIndex=Number.isInteger(target.index)?target.index:battle.enemies.indexOf(target);
   const enemyHpPct=Math.max(0,Math.min(100,Number(target.hp)/Math.max(1,Number(target.maxHp)||1)*100));
   const intent=target.intent?.label||target.telegraph?.label||(battle.telegraph&&targetIndex===battle.targetIndex?battle.telegraph.label:enemyIntentText(target));
   const weaknessIcons={fire:"🔥",ice:"❄️",dark:"💀",physical:"⚔️"},weaknessIcon=weaknessIcons[String(target.weakness||"").toLowerCase()]||"";
   const attackInterval=Math.max(1,Number(target.attackIntervalTurns||target.turnInterval||(target.type==="boss"?2:3)));
   const attackCountdown=Math.max(1,attackInterval-((Number(target.turnsTaken)||0)%attackInterval));
   const countdownMarkup=(target.type==="boss"||target.type==="elite")?'<div class="new-enemy-countdown">Атака через: '+attackCountdown+'</div>':"";
   const bossIdentity=target.type==="boss"?bossProfile(target):null,phaseMarkup=bossIdentity?bossPhaseMarkup(target):"",enemyName=bossIdentity?.name||target.name||balance.mobs.roles[target.role]?.name||"Враг",intentDetails=intent+(target.intent?.bossDetails?" · "+target.intent.bossDetails:"")+(target.intent?.adaptiveDetails?" · "+target.intent.adaptiveDetails:""),intentUrgent=!!target.intent?.bossFatal;
   const breakPercent=target.type==="boss"?Math.min(100,Math.floor((Number(battle.bossBreak)||0)/Math.max(1,Number(target.maxHp)||1)*500)):0;
   const breakGoal=Math.ceil(Math.max(1,Number(target.maxHp)||1)*.2);
   const breakDetail="Разлом: нанеси "+breakGoal+" урона здоровью босса (20% макс. ОЗ) за один ход. При заполнении оглушит босса на его следующий ход. Шкала сбрасывается в конце хода; смертельный срок не отменяет.";
   const breakMarkup=target.type==="boss"?'<div class="tb-boss-break-meter" title="'+esc(breakDetail)+'" aria-label="'+esc(breakDetail)+'"><span>'+(Number(battle.bossBreak)>=breakGoal?'РАЗЛОМ ГОТОВ':('РАЗЛОМ '+Math.min(breakGoal,Math.floor(Number(battle.bossBreak)||0))+'/'+breakGoal+' / ход'))+'</span><i style="width:'+breakPercent+'%"></i></div>':"";
   const threatMarkup=target.type==="boss"?'<div class="new-enemy-threat boss"><span data-tb-art-token="ghost" aria-hidden="true"></span> БОСС · ВЫСОКАЯ УГРОЗА</div>':target.champion?'<div class="new-enemy-threat elite"><span data-tb-art-token="crown" aria-hidden="true"></span> ЧЕМПИОН БАШНИ · ОСОБАЯ МЕХАНИКА</div>':target.type==="elite"?'<div class="new-enemy-threat elite"><span data-tb-art-token="star" aria-hidden="true"></span> ЭЛИТНЫЙ ПРОТИВНИК</div>':"";
   const statuses=["poison","bleed","burn","weak","vulnerable","shield","stunned","reflectTurns"].map(key=>combatStatusMarkup("enemy",key,target,targetIndex)).join("")+(target.champion&&target.mechanic==="reflect"?'<span class="new-enemy-status"><span data-tb-art-token="mirror" aria-hidden="true"></span> Отражает 15% урона</span>':target.champion&&target.mechanic==="teleport"&&Number(target.teleportCharges??1)>0?'<span class="new-enemy-status"><span data-tb-art-token="seal" aria-hidden="true"></span> Уклонится от следующего удара</span>':target.champion&&target.mechanic==="summon"&&!target.eliteSummoned?'<span class="new-enemy-status"><span data-tb-art-token="ghost" aria-hidden="true"></span> Готовит призыв прислужников</span>':target.champion&&target.mechanic==="berserk"?'<span class="new-enemy-status"><span data-tb-art-token="fire" aria-hidden="true"></span> Ярость при здоровье ниже 30%</span>':target.champion&&target.mechanic==="poison"?'<span class="new-enemy-status"><span data-tb-art-token="poison" aria-hidden="true"></span> Ядовитые атаки</span>':"");
   const tactic=window.TowerboundTactics?.tacticState(target,battle.enemies,battle),link=window.TowerboundTactics?.linkState?.(target,battle.enemies),tacticText=tactic?tactic.name+" · "+tactic.compact+" · "+tactic.detail:"",linkText=link?link.name+" · "+link.detail:"";
   const tacticMarkup=tactic||link?'<div class="new-enemy-tactic'+(link?' tb-rune-bond':'')+'"'+(link?' data-rune-link="'+(link.broken?'broken':'bound')+'"':'')+' title="'+esc([tacticText,linkText].filter(Boolean).join(" · "))+'" aria-label="'+esc([tacticText,linkText].filter(Boolean).join(" · "))+'">'+(link?'<b>✧ '+esc(link.broken?"Разрыв связи +15% ↔":"Связь рун · гибель +15% ↔")+'</b>':'')+(tactic?'<b>'+tactic.icon+' '+esc((target.livingEcho?'Эхо · ':'')+tactic.compact)+'</b>':'')+'</div>':"";
   return '<div class="new-enemy-item'+(trio?(target===primaryEnemy?" tb-formation-main":flanks[0]===target?" tb-formation-upper":" tb-formation-lower"):"")+(targetIndex===battle.targetIndex?" selected":"")+(target.type==="boss"?" tb-boss-enemy":"")+(target.type==="elite"?" tb-elite-enemy":"")+(Number(target.poison)>0?" tb-status-poison":"")+(Number(target.bleed)>0?" tb-status-bleed":"")+(Number(target.burn)>0?" tb-status-burn":"")+(Number(target.weak)>0?" tb-status-weak":"")+(Number(target.vulnerable)>0?" tb-status-vulnerable":"")+(isSummoner?" tb-summoner-main":"")+(isSummonedMob?" tb-summoned-mob tb-summoned-mob-"+summonSlot:"")+((target.pendingAttack||attackCountdown===1)?" tb-telegraph":"")+'" data-boss-phase="'+(target.type==="boss"?Math.max(1,Number(target.phase)||1):0)+'" data-boss-archetype="'+esc(bossIdentity?.id||"")+'" data-enemy-role="'+esc(target.role||"normal")+'" data-enemy-id="'+esc(animationEnemyId(target).toLowerCase().replace(/[^a-z0-9-]/g,""))+'" data-target="'+targetIndex+'" role="button" tabindex="0" aria-pressed="'+(targetIndex===battle.targetIndex?'true':'false')+'">'+
    '<img src="'+esc(enemyPortrait(target))+'" class="new-enemy-img" alt="'+esc(enemyName)+'">'+
    '<div class="new-enemy-name" title="'+esc(enemyName)+'">'+(weaknessIcon?'<span aria-label="Уязвимость">'+artPolishLabel(weaknessIcon)+'</span>':"")+esc(enemyName)+'</div>'+
    threatMarkup+tacticMarkup+countdownMarkup+phaseMarkup+breakMarkup+'<div class="new-enemy-intent" data-boss-urgent="'+(intentUrgent?'true':'false')+'" aria-label="'+esc(intentDetails)+'" title="'+esc(intentDetails)+'">'+artPolishLabel(intent)+'</div>'+
    '<div class="new-enemy-statuses">'+statuses+'</div><div class="new-enemy-hp-bar"><div style="width:'+enemyHpPct+'%"></div></div>'+
    '<div class="new-enemy-hp-text">'+Math.ceil(target.hp)+' ОЗ</div></div>';
  }).join("");
  if(battle.actor?.type==="player"&&!battle.paused&&Number(battle.cardsPlayedThisTurn||0)===0&&!c.hand.length&&battle.handRecoveryTurn!==Number(battle.playerTurnCount||0)){
   battle.handRecoveryTurn=Number(battle.playerTurnCount||0);ensureCardDeck(c);
   if(!c.deck.length&&!c.discard.length&&!c.exhaustPile.length)c.deck=makeStarterDeck(c.classId,c.run?.starterCardChoices||[]);
   drawCards(5);save();
  }
  const heroStatusChips=["poison","bleed","weak"].map(key=>combatStatusMarkup("hero",key,battle)).join("");
  const renderedHand=renderHand();
  const handMarkup=renderedHand||'<div class="tb-empty-hand-note">РУКА ПУСТА · ЗАВЕРШИ ХОД ДЛЯ НОВОГО ДОБОРА</div>';
  const committedLivingGoal=c.run.expeditionMap?.living?.combat?.flight?.goal;
  const roundDetails=(committedLivingGoal?"ЦЕЛЬ ПУТИ · "+esc(committedLivingGoal.description)+" · ":"")+(battle.trialObjective?'ИСПЫТАНИЕ · '+esc(battle.trialObjective.label)+' · ':'')+(battle.objective?'ЦЕЛЬ · '+esc(battle.objective.label)+' ('+esc(window.TowerboundObjectives.progress(battle.objective,objectiveStatsNow(c)))+') · ':'')+(battle.path&&battle.path.id!=='standard'?esc(battle.path.label)+' · ':'')+'ХОД '+Math.max(1,(Number(battle.playerTurnCount)||0)+1)+' · РАУНД '+battle.round+(window.TowerboundDeckSynergy?' · СИНЕРГИИ: '+window.TowerboundDeckSynergy.summary(c).slice(0,3).map(item=>item.icon+item.count).join(' '):'')+' · ЦЕПОЧКА: '+((battle.turnCards||[]).map(kind=>kind==="attack"?"АТАКА":kind==="defense"?"ЗАЩИТА":"НАВЫК").join(" → ")||"—")+' · ИНИЦИАТИВА';
  const potionBlockReason=battlePotionBlockReason(c);
  const healingPotionCount=(c.bag||[]).filter(item=>item&&item.type==="healing_potion").reduce((sum,item)=>sum+Math.max(0,Number(item.quantity)||0),0);
  if(hpPct<=30&&!battle.lowHpWarningLogged){battle.lowHpWarningLogged=true;logExpeditionEvent("Здоровье ниже 30% · "+Math.ceil(c.run.playerHp)+" / "+hp+" ОЗ","#ff7777");}
  const hpWarningMarkup=hpPct<=30?'<div class="new-hero-warning '+(hpPct<=15?"critical":"") +'" role="status" aria-live="polite">'+(hpPct<=15?"⚠ КРИТИЧЕСКИ МАЛО ЗДОРОВЬЯ":"⚠ ЗДОРОВЬЕ НИЗКОЕ")+' · '+(potionBlockReason?potionBlockReason+" · разыграй защиту":healingPotionCount>0&&potionCooldown===0?"Зелье готово — используй его в свой ход":healingPotionCount>0?"Зелье на перезарядке · разыграй защиту":"Зелья нет · разыграй карты защиты")+'</div>':"";
  const relicMarkup=(c.relics||[]).map(id=>engine.RELICS_DATABASE?.[id]).filter(Boolean).map(relic=>'<span class="new-battle-relic" title="'+esc(relic.name+": "+relic.description)+'">'+esc(relic.icon||"✦")+'</span>').join("");
  const initiativeActors=(battle.turnOrder?.length?battle.turnOrder:buildInitiative());
  const initiativeMarkup=initiativeActors.map(actor=>{const enemy=actor.type==="enemy"?(battle.enemies||[]).find(item=>item.index===actor.index):null;const active=actor.type===battle.actor?.type&&(actor.type==="player"||actor.index===battle.actor?.index);const src=actor.type==="player"?characterPortrait(c):(enemy?enemyPortrait(enemy):"");return '<span class="tb-initiative-token '+(active?"is-active":"")+(actor.type==="player"?" is-player":" is-enemy")+'" title="'+esc(actor.name||"Участник")+'"><img src="'+esc(src)+'" alt=""></span>';}).join("");
  const livingBattleMap=c.run.expeditionMap,livingBattleNode=window.TowerboundExpeditionMap?.getNode(livingBattleMap,livingBattleMap?.currentNodeId);
  const livingBattleGoal=!!(!livingBattleMap?.living?.combat&&c.run.stage?.expedition&&!c.run.stage.expeditionFinal&&!c.run.stage.temporaryEncounterType&&!battle.alternativeWin&&window.TowerboundExpeditionMap?.livingVictoryTarget?.(livingBattleMap,livingBattleNode));
  const objectiveBadge=battle.endlessChallenge?'<span class="tb-fight-objective" data-endless-challenge-hud><b>ИСПЫТАНИЕ · '+(battle.endlessChallenge==="iron"?"ЖЕЛЕЗНАЯ СТЕНА":"ЯРОСТЬ БАШНИ")+'</b><small>Этаж '+Number(battle.towerFloor)+' · без зелий и обычных наград</small></span>':c.run.stage?.autoReplay?'<button type="button" class="tb-fight-objective tb-auto-replay-control" data-action="'+(activeAutoReplay(c)?"auto-replay-stop":"auto-replay-resume")+'" title="Автобой на пройденных этажах · 50% опыта, без добычи и серебра"><b>'+(activeAutoReplay(c)?"АВТОБОЙ · СТОП":"АВТОБОЙ · ПРОДОЛЖИТЬ")+'</b><small>50% опыта · без добычи</small></button>':battle.alternativeWin?'<span class="tb-fight-objective tb-blockade-objective" title="'+esc(BLOCKADE_DESCRIPTION)+'" aria-label="'+esc(BLOCKADE_DESCRIPTION)+'"><b>✦ '+BLOCKADE_LABEL+'</b><small>'+Math.min(3,Number(battle.playerTurnCount)||0)+'/3 полных раунда · или победа</small></span>':battle.objective?'<span class="tb-fight-objective" title="'+esc(battle.objective.description+(committedLivingGoal?" · Путь: "+committedLivingGoal.description:""))+'">'+(window.TowerboundEventScenes210?.prisoner(battle.objective.id)||"")+'<b>✦ '+esc(battle.objective.label)+'</b><small>'+esc(window.TowerboundObjectives.progress(battle.objective,objectiveStatsNow(c)))+'</small></span>':committedLivingGoal?'<span class="tb-fight-objective" title="'+esc(committedLivingGoal.description)+'"><b>✦ ЦЕЛЬ ПУТИ</b><small>'+esc(committedLivingGoal.label)+'</small></span>':livingBattleGoal?'<span class="tb-fight-objective" title="Победи за 3 раунда, чтобы открыть скрытый путь"><b>✦ ТАЙНЫЙ ПУТЬ</b><small>'+(Number(battle.round)<=3?Math.max(1,Number(battle.round)||1)+"/3 раунда":"Цель не выполнена")+'</small></span>':"";
  const healingStacks=(c.bag||[]).filter(item=>item&&item.type==="healing_potion"&&Number(item.quantity)>0);
  const healingPotions=healingStacks.length?[{...healingStacks[0],quantity:healingStacks.reduce((sum,item)=>sum+Number(item.quantity),0)}]:[];
  const potionMarkup=healingPotions.map(item=>'<button type="button" class="tb-battle-potion" data-battle-potion="'+esc(item.id)+'" aria-label="'+esc(potionBlockReason||("Использовать зелье исцеления, осталось "+Number(item.quantity)))+'" title="'+esc(potionBlockReason||("Зелье исцеления · осталось "+Number(item.quantity)))+'" '+(potionBlockReason||battle.actor?.type!=="player"||battle.paused||battle.busy||battle.isCardAnimating||battle.potionUsedThisTurn||potionCooldown>0?'disabled':'')+'><img class="tb-potion-icon" src="'+esc(battlePotionArt(item))+'" alt=""><span class="tb-potion-label">'+esc(potionBlockReason||"Лечение")+'</span><b>'+Number(item.quantity)+'</b></button>').join("")||'<span class="tb-no-potions">НЕТ ЗЕЛИЙ</span>';
  const endTurnMarkup=battle.guildRaid?'':'<button type="button" class="new-end-turn tb-hero-end-turn" id="endturn" data-action="end-turn" '+(battle.actor?.type!=="player"||battle.paused||battle.busy||battle.isCardAnimating||battle.enemyQueueState?"disabled":"")+'>'+(battle.actor?.type==="player"?'<span>ЗАВЕРШИТЬ</span><span>ХОД</span>':'<span>ХОД</span><span>ПРОТИВНИКА…</span>')+'</button>';
  return '<div class="new-battle-wrap tb-arena tb-slay-spire-battle'+(battle.fastBattle?" tb-fast-battle":"")+'" style="--tb-arena-background:url(\''+esc(arenaBackground)+'\')"><div class="tb-arena-top" aria-hidden="true">ЭТАП '+Number(battle.stage||selectedStage||1)+'</div>'+
   '<div class="new-battle-top"><button type="button" class="new-round-label" aria-haspopup="dialog" data-action="open-tactics" title="'+esc(roundDetails)+'" '+(battle.guildRaid||battle.busy||battle.actor?.type!=="player"?"disabled":"")+'>'+(trainingSession?.rematch?"РЕВАНШ · "+battle.round:trainingSession?.portal?"ЭХО РАЗЛОМА · "+battle.round+"/"+trainingSession.portal.roundLimit: (trainingSession?"ТРЕНИРОВКА · ":"РАУНД ")+battle.round)+(battle.guildRaid?'':' · СОВЕТ ✦')+'</button><div class="tb-initiative-row" aria-label="Порядок ходов">'+initiativeMarkup+objectiveBadge+chapterEnvironmentMarkup()+'</div><div class="new-battle-relics" aria-label="Активные реликвии" hidden>'+relicMarkup+'</div>'+
   '<div class="new-battle-actions"><button type="button" class="tb-battle-map-btn" data-action="'+(trainingSession?"training-exit":"bottom-map")+'" aria-label="'+(trainingSession?.rematch?"Выйти из реванша":trainingSession?.portal?"Выйти из Эха Разлома":trainingSession?"Выйти из тренировки":"Вернуться к карте")+'" title="'+(trainingSession?"Выйти из тренировки":"Вернуться к карте")+'">'+(trainingSession?"✕":"⌂")+'</button><button type="button" class="tb-fast-battle-btn" data-action="toggle-fast-battle" aria-label="Ускорить бой" aria-pressed="'+String(!!battle.fastBattle)+'">'+(battle.fastBattle?"×2":"×1")+'</button><button type="button" class="new-pause-btn" data-action="pause" aria-label="'+(battle.paused?"Продолжить бой":"Приостановить бой")+'" aria-pressed="'+(battle.paused?"true":"false")+'" title="'+(battle.paused?"Продолжить бой":"Приостановить бой")+'">'+(battle.paused?"▶":"Ⅱ")+'</button><button type="button" class="new-pause-btn tb-mute-btn" data-action="battle-settings" aria-label="Настройки боя"><svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#f2d9a9" stroke-width="1.8" stroke-linecap="round"><path d="M3 7h4m5 0h9M3 17h9m5 0h4"/><circle cx="9.5" cy="7" r="2.5"/><circle cx="14.5" cy="17" r="2.5"/></svg></button></div></div>'+
   '<div class="new-battle-middle">'+arenaObjectMarkup(c)+'<div class="new-hero-stage" data-hero-class="'+esc(c.classId)+'" data-hero-gender="'+(c.gender==="female"?"female":"male")+'" data-hero-branch="'+esc(c.branch||"")+'" aria-label="Герой на арене"><div class="new-hero-stage-aura" aria-hidden="true"></div><img src="'+esc(characterArt(c))+'"'+heroArtFallbackAttrs(c)+' class="new-hero-stage-img" alt="'+esc(c.name)+'"><div class="new-hero-stage-name">'+esc(c.name)+'</div><div class="tb-arena-hero-bars" aria-hidden="true"><span class="tb-arena-level">'+(Number(c.level)||1)+'</span><div class="tb-arena-hp"><i style="width:'+hpPct+'%"></i></div><small>'+Math.ceil(c.run.playerHp)+' / '+hp+'</small></div>'+(heroStatusChips?'<div class="tb-hero-combat-statuses" aria-label="Статусы героя">'+heroStatusChips+'</div>':"")+'</div><section class="new-hero-side'+(ancientSetAwakened?' tb-ancient-awakened tb-ancient-'+ancientSetTierClass+' tb-ancient-'+esc(c.classId):'')+'"><span class="tb-ancient-orbit" aria-hidden="true"></span><div class="tb-battle-hero-portrait"><img src="'+esc(characterPortrait(c))+'" class="new-hero-img" alt=""></div>'+
   '<div class="tb-battle-hero-copy"><div class="new-hero-name">'+esc(c.name)+'</div><div class="new-hp-bar"><div style="width:'+hpPct+'%"></div></div>'+
   '<div class="new-hero-hp-text">'+Math.ceil(c.run.playerHp)+' / '+hp+' ОЗ</div>'+classResourceHudMarkup(c)+hpWarningMarkup+'</div>'+
   '<div class="tb-energy-orb" aria-label="Энергия '+c.currentEnergy+' из '+currentEnergyLimit(c)+'"><span class="tb-energy-orb-value" id="energyDisplay">'+(battle.guildRaid?Number(battle.cardsPlayedThisTurn||0):c.currentEnergy+'/'+currentEnergyLimit(c))+'</span><small>'+(battle.guildRaid?"КАРТЫ":"ЭНЕРГИЯ")+'</small></div><div class="tb-battle-hero-actions">'+ancientSetMarkup+'<div class="new-hero-potions'+(potionBlockReason?" tb-potion-blocked":"")+'"><span class="tb-potion-cooldown">'+(potionBlockReason?esc(potionBlockReason):potionCooldown>0?'Через '+potionCooldown+' этажей':healingPotions.length?'Готово':"Нет зелий")+'</span>'+potionMarkup+'</div>'+endTurnMarkup+'</div></section>'+
   '<div class="new-enemies-side'+(trio?' tb-formation-trio':'')+(battle.bossAddsSummoned||(battle.enemies||[]).some(enemy=>Number(enemy?.summonsUsed)>0)?' tb-summon-arc':'')+'">'+enemyMarkup+'</div></div>'+
   '<div class="new-battle-bottom">'+
   '<div class="new-stats-row"><div class="new-energy-summary">'+classResourceMarkup(c)+'</div>'+
   '<div class="new-deck-controls"><button type="button" class="tb-deck-viewer-trigger" data-deck-viewer>▤ Колода <b id="deckViewerCount">'+collectDeckCards(c).length+'</b></button>'+
   '<span class="new-deck-counts"><span class="tb-draw-count">Добор: <b id="deckCount">'+c.deck.length+'</b></span><span class="tb-discard-count">Сброс <b id="discardCount">'+c.discard.length+'</b></span></span></div>'+'<div class="new-log-row">'+combatLogMarkup()+'</div></div>'+
   styleHintMarkup(c)+
   '<div class="new-hand-row" id="cardHand">'+handMarkup+'</div>'+
   (battle.guildRaid?'<div class="new-end-turn tb-raid-card-count" aria-live="polite">КАРТЫ РЕЙДА · '+Number(battle.cardsPlayedThisTurn||0)+' / 3</div>':'')+'</div>'+
   '<div class="tb-fx-layer" aria-hidden="true"></div></div>';
 }
 function deathScreen(){const c=live();if(!c)return characterList();let p={};try{p=engine.deathPreview(c.id)||{};}catch(_){}return header("Забег завершён",c.name)+'<section class="tb-death"><div class="tb-eyebrow">ПОСЛЕДНИЙ ШАНС</div><h1>Персонаж погиб</h1><p>Забег завершён. Подтверди результат, чтобы вернуться к Башне.</p><div class="tb-death-losses"><div><small>ПОТЕРЯ ОПЫТА</small><b>'+Number(p.experienceLoss||0)+'</b></div><div><small>УРОВНЕЙ</small><b>'+Number(p.levelsLost||0)+'</b></div></div><button class="tb-danger" data-action="confirm-death">ПОДТВЕРДИТЬ СМЕРТЬ</button></section>';}
 function creationError(message){
  const alert=root.querySelector(".tb-forge-error");
  if(alert){alert.textContent=message;alert.hidden=false;}
  notify(message);
 }
 function createModernCharacter(){
  if(!window.TowerboundCloud?.signedIn){creationError("Сначала войди в игровой аккаунт");return;}
  if(!window.TowerboundCloud?.savesReady){creationError("Облачное сохранение ещё загружается");return;}
  const name=root.querySelector("#name")?.value??creationName;
  try{
   const c=engine.createCharacter(name,selectedClass,creationGender==="female"&&FEMALE_HERO_ART_CLASSES.has(selectedClass)?"female":"male");
   selectedId=c.id;engine.state.activeCharacterId=c.id;dialogOpen=false;creationName="";screen="characters";selectedStage=1;
   ensureCardDeck(c);syncEquipmentCards(c);save();render();notify("Персонаж создан");
  }catch(error){creationError(error.message);}
 }
 let cardDragState=null;
 // Resolve the target from the visible hit-test, not from the selected enemy or
 // an arbitrary screen-height threshold. Support cards retain the upward cast.
 function cardDragMode(card){
  const effects=cardEffects(card);
  if(Number(effects.damageAll)>0)return "area";
  return isAttackCard(card,effects)||Number(effects.damagePerCardPlayed)>0||
   ["poison","bleed","burn","weak","vulnerable","stun","conditionalBleed","healPerBleed"].some(key=>Number(effects[key])>0)||
   Object.values(effects.statuses||{}).some(value=>Number(value)>0)?"enemy":"support";
 }
 function dragDropAt(drag,event){
  const x=Number(event.clientX),y=Number(event.clientY);
  if(!Number.isFinite(x)||!Number.isFinite(y)||!drag.card.isConnected||battle!==drag.battle||live()?.hand?.[drag.index]!==drag.instance)return null;
  const hit=document.elementsFromPoint(x,y).find(node=>!drag.card.contains(node));
  if(!hit||!root.contains(hit))return null;
  if(drag.mode==="support"){
   return hit.closest(".new-hero-stage,.new-hero-side")||y<window.innerHeight*.5&&hit.closest(".new-battle-middle")?{support:true}:null;
  }
  const node=hit.closest(".new-enemy-item[data-target]");
  const index=Number(node?.dataset.target),enemy=battle.enemies?.find(e=>e.index===index&&e.alive&&e.hp>0);
  return node&&enemy?{index,node}:null;
 }
 function clearDragTarget(){
  root.querySelectorAll(".tb-drag-target").forEach(node=>node.classList.remove("tb-drag-target"));
  clearCardDamagePreview();
 }
 function startCardDrag(event,touch){
  if(battle?.pendingCardChoice||event.target?.closest?.("[data-card-inspect]"))return false;
  const card=event.target?.closest?.("[data-card-play]"),index=Number(card?.dataset.cardPlay),instance=live()?.hand?.[index];
  if(cardDragState||!card||!instance||!root.contains(card)||card.disabled||!battle||battle.actor?.type!=="player"||battle.paused||battle.busy||battle.isCardAnimating)return false;
  if(event.pointerType==="mouse"&&event.button!==0)return false;
  cardDragState={card,index,instance,battle,mode:cardDragMode(instance),pointerId:event.pointerId,startX:Number(event.clientX)||0,startY:Number(event.clientY)||0,moved:false,touch:!!touch};
  try{card.setPointerCapture(event.pointerId);}catch(_){}
  return true;
 }
 function moveCardDrag(event,touch){
  const drag=cardDragState;if(!drag||drag.pointerId!==event.pointerId)return;
  drag.touch=drag.touch||!!touch;
  const dx=(Number(event.clientX)||0)-drag.startX,dy=(Number(event.clientY)||0)-drag.startY;
  if(Math.abs(dx)+Math.abs(dy)>7&&!drag.moved){
   drag.moved=true;drag.card.classList.add("tb-card-dragging");
   try{window.TowerboundVisual210Cards?.beginDrag(drag.card);}catch(_){}
   
  }
  if(!drag.moved)return;
  if(event.cancelable)event.preventDefault();
  drag.card.style.transition="transform .05s linear";
  drag.card.style.transform="translate3d("+dx+"px,"+dy+"px,0) scale(1.06)";
  const drop=dragDropAt(drag,event);
  clearDragTarget();
  if(drop?.support){root.querySelector(".new-hero-stage")?.classList.add("tb-drag-target");}
  else if(drop){
   if(drag.mode==="area")root.querySelectorAll(".new-enemy-item[data-target]").forEach(node=>node.classList.add("tb-drag-target"));
   else drop.node.classList.add("tb-drag-target");
   showCardDamagePreview(drag.index,drop.index);
  }
 }
 function finishCardDrag(event,cancelled=false){
  const drag=cardDragState;if(!drag||drag.pointerId!==event.pointerId)return;
  cardDragState=null;if(!drag.moved){if(cancelled)clearDragTarget();return;}
  const drop=!cancelled?dragDropAt(drag,event):null;
  drag.card.dataset.tbDragClickUntil=String(Date.now()+350);
  drag.card.classList.remove("tb-card-dragging");
  drag.card.style.transition="transform .18s ease,filter .18s ease";
  drag.card.style.transform="translate3d(0,0,0) scale(1)";
  clearDragTarget();
  if(drop&&battle===drag.battle&&battle.actor?.type==="player"&&!battle.busy&&!battle.paused&&!battle.isCardAnimating){
   if(drop.support||selectBattleTarget(drop.index,false))playCard(drag.index,window.TowerboundHaptics?.ticket(event));
  }
  window.setTimeout(()=>{if(drag.card.isConnected){if(Number(drag.card.dataset.tbDragClickUntil)<=Date.now())delete drag.card.dataset.tbDragClickUntil;drag.card.style.transition="";drag.card.style.transform="";}},400);
 }
 // Scope repeatable purchases to the actual account/hero, currency and SKU.
 const recentPurchases=new Map();
 const PURCHASE_TAP_WINDOW=450;
 let pvpSearchOperation=null, actionAuthEpoch=0;
 function actionAuthor(){return String(window.TowerboundCloud?.session?.user?.id||"local");}
 function acceptPurchaseTap(characterId,store,sku){
  const now=performance.now(),key=JSON.stringify([actionAuthor(),characterId,store,sku]);
  for(const [k,at] of recentPurchases)if(now-at>=PURCHASE_TAP_WINDOW)recentPurchases.delete(k);
  if(recentPurchases.has(key))return false;
  recentPurchases.set(key,now);return true;
 }
 function useBattlePotion(itemId){if(battle?.pendingCardChoice)return false;try{const c=live();if(!c||!battle)throw new Error("Бой больше не активен");if(battle.actor?.type!=="player"||battle.paused||battle.busy||battle.isCardAnimating)throw new Error("Зелье можно использовать только в свой ход");if(battle.potionUsedThisTurn)throw new Error("В этом ходу зелье уже использовано");const beforeHp=Number(c.run.playerHp)||0;engine.useHealingPotion(c.id,itemId);applyTreePotionHealing(c,beforeHp);if(c.run.playerHp>beforeHp){visualStatusPulse("heal",c.run.playerHp-beforeHp);playSfx("heal");}battle.potionUsedThisTurn=true;if(battle.trialObjective)battle.trialPotionUsed=true;if(battle.objectiveStats)battle.objectiveStats.potionUsed=true;save();render();notify("Зелье использовано");return true;}catch(error){notify(error.message||"Не удалось использовать зелье");return false;}}
 function toggleShamanFreeMode(){if(battle?.pendingCardChoice)return false;const c=live();if(!c||!battle||c.classId!=="shaman"||Number(c.totem)<3||battle.actor?.type!=="player"||battle.paused||battle.busy||battle.isCardAnimating){notify("Бесплатная карта доступна шаману при трёх тотемах в свой ход");return false;}battle.shamanFreeMode=!battle.shamanFreeMode;save();render();notify(battle.shamanFreeMode?"Следующая карта бесплатна · 3 тотема":"Бесплатный режим отменён");return true;}
 async function handleModernClick(event){
  if(document.querySelector(".tb-card-inspect-overlay")&&event.target?.closest?.("[data-card-play]")){event.preventDefault();event.stopPropagation();return;}
  const inspect=event.target?.closest?.("[data-card-inspect]");if(inspect?.dataset?.cardInspect!==undefined&&root.contains(inspect)){event.preventDefault();event.stopPropagation();showCardInspect(Number(inspect.dataset.cardInspect));return;}
  const statusButton=event.target?.closest?.("[data-combat-status]");
  if(statusButton&&root.contains(statusButton)){stopAutoReplay();event.preventDefault();event.stopPropagation();showStatusTooltip(statusButton.dataset.statusSide,statusButton.dataset.combatStatus,statusButton.dataset.statusIndex);return;}
  const t=event.target?.closest?.("[data-action],[data-card-appearance-unlock],[data-card-appearance-equip],[data-inv-detail],[data-deck-card],[data-deck-scroll],[data-deck-view],[data-deck-pick],[data-deck-equip],[data-deck-cancel],[data-deck-save],[data-deck-new],[data-deck-rename],[data-deck-delete],[data-deck-add],[data-deck-remove],[data-deck-reset],[data-deck-info],[data-deck-filter],[data-deck-sort],[data-deck-search-clear],[data-deck-search-reset],[data-delete-pick],[data-relic-buy],[data-relic-echo-lock],[data-relic-echo-recycle],[data-dust-exchange],[data-stash-deposit],[data-stash-withdraw],[data-run-modifier],[data-eg-launch], [data-shaman-free-mode],[data-pick],[data-class],[data-creation-gender],[data-stage],[data-tab],[data-weekly-claim],[data-artisan-claim],[data-achievement-claim],[data-branch],[data-talent],[data-tree-node],[data-card-play],[data-arena-object],[data-target],[data-equip],[data-unequip-slot],[data-card-purchase],[data-replace-skill],[data-cosmetic-buy],[data-cosmetic-equip],[data-shop-open],[data-shop-close],[data-shop-currency],[data-shop-buy],[data-battle-potion],[data-deck-viewer],[data-deck-viewer-close],[data-item-select],[data-collection-class],[data-preset-save],[data-preset-apply],[data-preset-delete],[data-preset-preview],[data-salvage],[data-item-lock],[data-craft-stone],[data-merge],[data-chisel-open],[data-chisel-target],[data-stone-picker],[data-stone-preview],[data-stone-choice],[data-inspect-stone],[data-extract-gem],[data-refine-item],[data-add-socket],[data-use],[data-open-inventory-chest],[data-belt-assign],[data-camp-rest],[data-camp-forge],[data-camp-remove-open],[data-camp-back],[data-camp-close],[data-camp-upgrade],[data-camp-remove],[data-bag-filter],[data-bag-rarity],[data-bag-purpose],[data-bag-sort],[data-tree-branch],[data-tree-select],[data-tree-node],[data-tree-search-result],[data-tree-search-clear],[data-tree-path-step],[data-tree-path-clear]");
  if(!t||!root.contains(t)||t.matches("input,textarea,select"))return;
  if(autoReplaySession&&t.dataset.action!=="auto-battle"&&t.dataset.action!=="auto-replay-resume")stopAutoReplay();

  if(t.dataset.arenaObject!==undefined){activateArenaObject(t.dataset.arenaObject);return;}
  if(t.dataset.collectionClass!==undefined){equipmentCollectionClassFilter=t.dataset.collectionClass;render();return;}
  if(t.dataset.presetSave!==undefined){
   const c=live(),input=root.querySelector("[data-preset-name]");if(!c)return;
   try{const name=normalizeLoadoutName(input?.value),deckId=root.querySelector("[data-preset-deck]")?.value||null;
    if(deckId){const validation=validateCardDeck(c,c.cardDecks?.list?.find(deck=>deck.id===deckId));if(!validation.valid)throw new Error(validation.reason);}
    const branch=typeof c.branch==="object"?(c.branch?.id||c.branch?.branchId||null):c.branch||null;
    if(engine.getEquipmentPresets(c.id).some(p=>p.branchId===branch&&normalizeLoadoutName(p.name).toLocaleLowerCase("ru")===name.toLocaleLowerCase("ru"))&&!window.confirm("Обновить существующий набор «"+name+"»?"))return;
    const preset=engine.saveEquipmentPreset(c.id,name,{deckId});if(input)input.value="";save();render();notify("Набор сохранён: "+preset.name); }
   catch(error){notify(error.message||"Не удалось сохранить набор");}
   return;
  }
  if(t.dataset.presetPreview!==undefined){presetPreviewId=presetPreviewId===t.dataset.presetPreview?null:t.dataset.presetPreview;renderWithScrollSave();return;}
  if(t.dataset.presetApply!==undefined){
   const c=live();if(!c)return;
   try{const preset=engine.getEquipmentPresets(c.id).find(p=>String(p.id)===String(t.dataset.presetApply));if(!preset)throw new Error("Набор не найден");const linked=linkedPresetDeck(c,preset);if(!linked.valid)throw new Error(linked.reason);
    const result=engine.applyEquipmentPreset(c.id,t.dataset.presetApply);selectedItemId=null;stonePickerItemId=null;stonePreviewId=null;presetPreviewId=null;save();render();notify("Надет набор: "+result.preset.name+(result.deckId?" · Колода для следующего забега выбрана":""));}
   catch(error){notify(error.message||"Не удалось надеть набор");}
   return;
  }
  if(t.dataset.presetDelete!==undefined){
   const c=live();if(!c)return;
   try{const existing=engine.getEquipmentPresets(c.id).find(p=>String(p.id)===String(t.dataset.presetDelete));if(!existing)throw new Error("Набор не найден");if(!window.confirm("Удалить набор «"+existing.name+"»? Вещи и колода останутся у героя."))return;const preset=engine.deleteEquipmentPreset(c.id,t.dataset.presetDelete);save();render();notify("Набор удалён: "+preset.name);}
   catch(error){notify(error.message||"Не удалось удалить набор");}
   return;
  }
  if(t.hasAttribute("data-shaman-free-mode")){toggleShamanFreeMode();return;}
  if(t.dataset.runModifier!==undefined){const c=live();if(!c)return;try{const modifier=engine.setRunModifier(c.id,t.dataset.runModifier);save();render();notify("Модификатор выбран: "+String(modifier.name||"Условие забега"));}catch(error){notify(error.message||"Не удалось выбрать модификатор");}return;}
  if(t.dataset.egLaunch!==undefined){const endgame=window.TowerboundEndgame;if(endgame?.open)endgame.open(t.dataset.egLaunch||"tower");else notify("Бесконечная Башня ещё загружается");return;}
  if(t.dataset.dustExchange!==undefined){
   const c=live();if(!c||trainingSession||screen!=="profile"||profileTab!=="relics"||t.disabled)return;
   try{const view=engine.getRelicDustExchangeSnapshot(c.id),offer=view.offers.find(row=>row.id===t.dataset.dustExchange);
    if(!offer?.available||view.week!==t.dataset.dustWeek)throw new Error(offer?.reason||"Неделя обмена обновилась; открой обменник снова");
    if(!window.confirm("Обменять "+offer.cost+" прах на "+offer.name+"? Лимит — один обмен этого предложения в неделю."))return;
    const result=engine.exchangeRelicDust(c.id,offer.id,t.dataset.dustWeek,{confirmed:true});save();render();notify("Обмен выполнен · "+offer.name+" · прах: "+result.dust);
   }catch(error){notify(error.message);render();}return;
  }
  if(t.dataset.relicEchoLock!==undefined||t.dataset.relicEchoRecycle!==undefined){
   const c=live();if(!c||trainingSession||screen!=="profile"||profileTab!=="relics")return;
   try{
    if(t.dataset.relicEchoLock!==undefined){const id=t.dataset.relicEchoLock,row=engine.getRelicRecyclingSnapshot(c.id).echoes.find(e=>e.id===id);if(!row)throw new Error("Эхо недоступно");engine.setRelicEchoLock(c.id,id,!row.locked);save();render();notify(row.locked?"Защита снята":"Эхо защищено");}
    else{const id=t.dataset.relicEchoRecycle,row=engine.getRelicRecyclingSnapshot(c.id).echoes.find(e=>e.id===id&&!e.recycled&&!e.locked);if(!row)throw new Error("Эхо недоступно");if(!window.confirm("Разобрать только эхо реликвии в 1 прах? Действие необратимо. Настоящие реликвии останутся у героя."))return;const result=engine.recycleRelicEcho(c.id,id,{confirmed:true});save();render();notify("Прах реликвий +"+result.quantity);}
   }catch(error){notify(error.message);}return;
  }
  if(t.dataset.relicBuy!==undefined){const c=live();if(!c)return;try{const relic=engine.purchaseRelic(c.id,t.dataset.relicBuy);save();render();notify("Реликвия куплена: "+String(relic.name||"Реликвия"));}catch(error){notify(error.message||"Не удалось купить реликвию");}return;}
  if(t.dataset.stashDeposit!==undefined){const c=live();if(!c)return;try{const item=engine.stashDeposit(c.id,t.dataset.stashDeposit);save();render();notify("Предмет помещён в общий стеш: "+String(item.name||"Экипировка"));}catch(error){notify(error.message||"Не удалось переместить предмет");}return;}
  if(t.dataset.stashWithdraw!==undefined){const c=live();if(!c)return;try{const item=engine.stashWithdraw(c.id,t.dataset.stashWithdraw);save();render();notify("Предмет забран из общего стеша: "+String(item.name||"Экипировка"));}catch(error){notify(error.message||"Не удалось забрать предмет");}return;}
  if(t.dataset.cardPlay!==undefined&&Number(t.dataset.tbDragClickUntil)>Date.now()){delete t.dataset.tbDragClickUntil;event.preventDefault();return;}
  if(t.dataset.navTab){activeNavSection=t.dataset.navTab;root.querySelectorAll(".tb-bottom-nav [data-nav-tab]").forEach(button=>{const on=button===t;button.classList.toggle("active",on);button.setAttribute("aria-current",on?"page":"false");});}
  if(t.dataset.battlePotion){useBattlePotion(t.dataset.battlePotion);return;}
  if(t.hasAttribute("data-deck-viewer")){showDeckViewer();return;}
  if(t.hasAttribute("data-deck-viewer-close")){document.querySelector(".tb-deck-viewer-overlay")?.remove();return;}
  if(t.dataset.deletePick){deleteHeroPickId=t.dataset.deletePick;render();return;}
  if(t.dataset.action==="delete-hero-open"){deleteHeroMode=true;deleteHeroPickId=null;render();return;}
  if(t.dataset.action==="delete-hero-cancel"){deleteHeroMode=false;deleteHeroPickId=null;render();return;}
  if(t.dataset.action==="delete-hero-confirm"){
   const target=engine.state.characters.find(item=>item.id===deleteHeroPickId);
   if(!target){notify("Сначала выбери героя для удаления");return;}
   try{engine.deleteCharacter(target.id,target.name,true);}catch(error){notify(error.message);return;}
   if(selectedId===target.id)selectedId=null;
   deleteHeroMode=false;deleteHeroPickId=null;
   notify("Герой «"+target.name+"» удалён");
   save();render();return;
  }
  if(t.dataset.pick){selectedId=t.dataset.pick;engine.state.activeCharacterId=selectedId;selectedStage=live()?.progress.currentStage||1;screen="characters";render();save();return;}
  if(t.dataset.achievementClaim!==undefined){const c=live();try{const reward=engine.claimAchievement(c.id,t.dataset.achievementClaim);save();render();notify(reward.medal?"Медаль получена":"Достижение получено · "+Number(reward.silver||0)+" серебра"+((reward.cosmetic||[]).length?" · косметическая награда":""));}catch(error){notify(error.message||"Достижение ещё не выполнено");}return;}
  if(t.dataset.artisanClaim!==undefined){const c=live();try{if(!c||trainingSession||battle)throw new Error("Печать можно забрать между боями");const receipt=engine.claimArtisanContract(c.id,t.dataset.artisanClaim,t.dataset.artisanWeek);save();render();for(const panel of root.querySelectorAll(".tb-home-more,.tb-weekly-panel"))panel.open=true;notify("✦ "+receipt.seal+" · добавлена в журнал");}catch(error){notify(error.message);}return;}
  if(t.dataset.weeklyClaim!==undefined){const c=live();try{const reward=engine.claimWeeklyQuest(c.id,t.dataset.weeklyClaim);save();render();notify("Еженедельное задание: награда получена · "+Number(reward.silver||0)+" серебра"+(reward.diamonds?" · "+Number(reward.diamonds)+" алмаза":""));}catch(error){notify(error.message||"Недельное задание ещё не выполнено");}return;}
  if(t.hasAttribute("data-camp-rest")){const c=live(),stage=Number(campStopStage);try{if(!c)throw new Error("Персонаж не найден");const result=engine.useCampRest(c.id,stage);save();document.querySelector(".tb-camp-overlay")?.remove();campStopStage=null;render();notify("Привал · восстановлено "+Number(result.restored||0)+" ОЗ");}catch(error){notify(error.message||"Не удалось отдохнуть");}return;}
  if(t.hasAttribute("data-camp-forge")){renderCampStopOverlay(campStopStage,"forge");return;}
  if(t.hasAttribute("data-camp-remove-open")){renderCampStopOverlay(campStopStage,"remove");return;}
  if(t.hasAttribute("data-camp-back")){renderCampStopOverlay(campStopStage,"home");return;}
  if(t.hasAttribute("data-camp-close")){document.querySelector(".tb-camp-overlay")?.remove();campStopStage=null;return;}
  if(t.hasAttribute("data-camp-upgrade")){const c=live(),stage=Number(campStopStage),entry=collectDeckCards(c).find(item=>item.key===t.dataset.campUpgrade);try{if(!c||!entry||entry.card.isUpgraded)throw new Error("Эта карта уже улучшена или недоступна");if(!engine.canUseCampStop(c.id,stage))throw new Error("Привал уже использован");const upgrade=campCardUpgrade(entry.card);engine.claimCampForge(c.id,stage);entry.card.isUpgraded=true;entry.card.effects=upgrade.effects;entry.card.upgradedEffects=upgrade.effects;entry.card.description=upgrade.description;entry.card.upgradedDescription=upgrade.description;if(upgrade.generateCards){entry.card.generateCards=upgrade.generateCards;entry.card.upgradedGenerateCards=upgrade.generateCards;}save();document.querySelector(".tb-camp-overlay")?.remove();campStopStage=null;render();notify("Карта улучшена · "+String(entry.card.name||"Карта"));}catch(error){notify(error.message||"Не удалось улучшить карту");}return;}
  if(t.hasAttribute("data-camp-remove")){const c=live(),stage=Number(campStopStage),entry=collectDeckCards(c).find(item=>item.key===t.dataset.campRemove);try{if(!c||!entry||!canRemoveRunCard(c,entry))throw new Error("Нельзя удалить базовую, временную или экипировочную карту");if(Number(c.silver)<50)throw new Error("Нужно 50 серебра");if(!engine.canUseCampStop(c.id,stage))throw new Error("Привал уже использован");const pile=c[entry.pile],index=pile?.findIndex(card=>card===entry.card||card?.instanceId===entry.card.instanceId)??-1;if(index<0)throw new Error("Не удалось найти карту в колоде");engine.claimCampForge(c.id,stage);pile.splice(index,1);c.silver=Math.max(0,Number(c.silver)-50);save();document.querySelector(".tb-camp-overlay")?.remove();campStopStage=null;render();notify("Карта удалена · −50 серебра");}catch(error){notify(error.message||"Не удалось удалить карту");}return;}
  if(t.dataset.class){
   if(!balance.classes.classes[t.dataset.class])return;
   creationName=root.querySelector("#name")?.value??creationName;selectedClass=t.dataset.class;
   if(!FEMALE_HERO_ART_CLASSES.has(selectedClass))creationGender="male";
   render();return;
  }
  if(t.dataset.cardAppearanceUnlock!==undefined||t.dataset.cardAppearanceEquip!==undefined){
   if(!live()||trainingSession||screen!=="profile"||profileTab!=="account")return;
   try{const item=t.dataset.cardAppearanceUnlock!==undefined?engine.unlockCardAppearance(t.dataset.cardAppearanceUnlock):engine.equipCardAppearance(t.dataset.cardAppearanceEquip);save();render();notify((t.dataset.cardAppearanceUnlock!==undefined?"Открыто: ":"Применено: ")+item.name);}
   catch(error){notify(error.message);}return;
  }
  if(t.dataset.creationGender){if(!dialogOpen||!["male","female"].includes(t.dataset.creationGender)||t.dataset.creationGender==="female"&&!FEMALE_HERO_ART_CLASSES.has(selectedClass))return;
   creationName=root.querySelector("#name")?.value??creationName;creationGender=t.dataset.creationGender;render();return;}
  if(t.dataset.stage){const stage=Number(t.dataset.stage);if(stage<=live().progress.highestEver&&engine.canUseCampStop(live().id,stage)){selectedStage=stage;renderCampStopOverlay(stage,"home");return;}selectedStage=stage;towerMapOpen=false;save();showExpeditionMap();return;}
  if(t.dataset.tab){openProfileTab(t.dataset.tab);return;}
  if(t.dataset.branch){pendingBranchId=t.dataset.branch===live()?.branch?null:t.dataset.branch;render();const box=root.querySelector(".tb-sheet-more");if(box)box.open=true;return;}
  if(t.dataset.talent){try{engine.useTalentPoint(live().id,t.dataset.talent,3);save();render();}catch(e){notify(e.message);}return;}
  if(t.dataset.treeSearchClear!==undefined){talentSearchQuery="";talentSearchExpanded=false;render();root.querySelector("#talentTreeSearch")?.focus();return;}
  if(t.dataset.treeSearchResult!==undefined){selectTalentSearchNode(t.dataset.treeSearchResult,true);return;}
  if(t.dataset.treePathClear!==undefined){talentPathTarget=null;render();return;}
  if(t.dataset.treePathStep!==undefined){selectTalentSearchNode(t.dataset.treePathStep,false);return;}
  if(t.dataset.treeBranch!==undefined){treeTierBranch=t.dataset.treeBranch;treeTierSelected=null;talentSearchExpanded=false;render();return;}
  if(t.dataset.treeSelect!==undefined){selectTalentSearchNode(t.dataset.treeSelect,true);return;}
  if(t.dataset.treeNode!==undefined){purchaseTreeNode(t.dataset.treeNode);return;}
  if(t.dataset.bagFilter!==undefined){bagFilter=t.dataset.bagFilter;selectedItemId=null;renderWithScrollSave();return;}
  if(t.dataset.bagRarity!==undefined){bagRarityFilter=t.dataset.bagRarity;selectedItemId=null;renderWithScrollSave();return;}
  if(t.dataset.bagPurpose!==undefined){bagPurposeFilter=t.dataset.bagPurpose;selectedItemId=null;renderWithScrollSave();return;}
  if(t.dataset.bagSort!==undefined){bagSort=({power:"upgrade",upgrade:"rarity",rarity:"level",level:"name",name:"power"})[bagSort]||"power";renderWithScrollSave();return;}
  if(t.dataset.salvage){try{const c=live();if(!c)throw new Error("Персонаж не найден");const permission=engine.canSalvageItem(c.id,t.dataset.salvage);if(!permission.allowed)throw new Error(permission.reason);if(permission.needsConfirmation&&!window.confirm("Разобрать ценный предмет? Установленные улучшения будут утрачены."))return;const result=engine.salvageItem(c.id,t.dataset.salvage,{confirmed:permission.needsConfirmation===true});selectedItemId=null;stonePickerItemId=null;save();renderWithScrollSave();notify("Предмет разобран · материалов: "+Number(result.quantity||0));}catch(error){notify(error.message||"Не удалось разобрать предмет");}return;}
  if(t.dataset.itemLock){try{const c=live();if(!c)throw new Error("Персонаж не найден");const item=engine.setItemLock(c.id,t.dataset.itemLock);save();renderWithScrollSave();notify(item.locked?"Предмет защищён от разбора и автоэкипировки":"Защита предмета снята");}catch(error){notify(error.message);}return;}
  if(t.dataset.craftStone){try{const c=live();if(!c)throw new Error("Персонаж не найден");const types=balance.equipment.stone_types||[];const stoneType=types.find(entry=>entry.id===t.dataset.craftStone)||(t.dataset.craftStone==="1"?types.find(entry=>entry.class_id===c.classId&&entry.branch_id===c.branch&&entry.slot==="weapon"):null);if(!stoneType)throw new Error("Для текущей специализации нет подходящего камня");const fx=captureRewardVisual(t),stone=engine.craftStone(c.id,stoneType);selectedItemId=stone.id;save();renderWithScrollSave();rewardVisual("craft-stone",fx);notify("Камень создан: "+stoneType.name);}catch(error){notify(error.message||"Не удалось создать камень");}return;}
  if(t.dataset.merge){try{const c=live(),stone=c?.bag?.find(entry=>entry.id===t.dataset.merge);if(!stone||stone.type!=="enhancement_stone")throw new Error("Камень не найден");if(stone.locked)throw new Error("Камень защищён. Сначала сними защиту");const fx=captureRewardVisual(t),result=engine.mergeStones(c.id,stone.stoneType,Number(stone.level)||1);selectedItemId=result.id;save();renderWithScrollSave();rewardVisual("merge",fx);notify("Слияние завершено · камень уровня "+result.level);}catch(error){notify(error.message||"Не удалось объединить камни");}return;}
  if(t.dataset.refineItem){try{const c=live(),item=(c.gear||[]).find(entry=>entry&&entry.id===t.dataset.refineItem)||c.bag.find(entry=>entry.id===t.dataset.refineItem);if(!item)throw new Error("Предмет не найден");if(Number(item.refine||0)>=Number(balance.equipment.refine_max))throw new Error("Максимальная заточка достигнута");const preview=engine.previewEquipmentOperation(c.id,{kind:"refine",itemId:item.id});if(!preview.ok)throw new Error(preview.error);if(preview.failure?.destroyed&&!window.confirm("Шанс уничтожения предмета "+Math.round((1-preview.chance)*100)+"%. Продолжить?"))return;const result=engine.refine(c.id,item.id);if(result.destroyed){refinementHistoryOpen=true;selectedItemId=null;stonePickerItemId=null;stonePreviewId=null;invDetailOpen=false;}save();renderWithScrollSave();if(result.destroyed)requestAnimationFrame(()=>root.querySelector('[data-refinement-history="global"]')?.scrollIntoView?.({block:"start"}));notify(result.success?"Заточка успешна · +"+result.refine:"Заточка не удалась"+(result.destroyed?" · предмет уничтожен":" · уровень "+result.refine));}catch(error){notify(error.message);}return;}
  if(t.dataset.addSocket){try{engine.addSocket(live().id,t.dataset.addSocket);save();renderWithScrollSave();notify("Новое гнездо создано · теперь можно вставить камень");}catch(error){notify(error.message);}return;}
  if(t.dataset.openInventoryChest!==undefined){try{
   const c=live(),itemId=t.dataset.openInventoryChest;
   if(!c||!t.isConnected||selectedItemId!==itemId||t.disabled)return;
   const key=JSON.stringify([c.id,itemId]),now=performance.now();if(inventoryChestLastTap?.key===key&&now-inventoryChestLastTap.time<450)return;
   const receipt=engine.openInventoryChest(c.id,itemId);inventoryChestLastTap={key,time:now};
   const labels={craft_material:"Ядро монстра",refine_stone:"Камень заточки",chisel:"Долото"};
   const summary="Сундук открыт · "+[...receipt.rewards.map(r=>r.name||labels[r.type]+" ×"+r.quantity),...(receipt.silver?[receipt.silver+" серебра"]:[])].join(" · ");
   inventoryChestReceipt=receipt.remaining?{key,text:summary}:null;
   if(!receipt.remaining){selectedItemId=null;invDetailOpen=false;}
   save();renderWithScrollSave();
   if(!receipt.remaining)notify(summary);
  }catch(error){notify(error.message);}return;}
  if(t.dataset.use){try{const result=engine.activateItem(live().id,t.dataset.use);save();render();notify("Предмет использован");}catch(error){notify(error.message);}return;}
  if(t.dataset.beltAssign){try{const c=live(),belt=engine.potionBeltSnapshot(c.id);let slot=belt.find(entry=>!entry.itemId)?.slot;if(slot===undefined){if(!window.confirm("Пояс заполнен. Заменить зелье в первой ячейке?"))return;slot=0;}engine.assignPotionBelt(c.id,slot,t.dataset.beltAssign);save();renderWithScrollSave();notify("Зелье назначено в пояс · ячейка "+(slot+1));}catch(error){notify(error.message);}return;}
  if(t.dataset.chiselOpen){selectedItemId=t.dataset.chiselOpen;stonePickerItemId=null;renderWithScrollSave();return;}
  if(t.dataset.chiselTarget){try{const c=live();engine.addSocket(c.id,t.dataset.chiselTarget);selectedItemId=t.dataset.chiselTarget;stonePickerItemId=null;save();renderWithScrollSave();notify("Долото использовано · гнездо создано");}catch(error){notify(error.message);}return;}
  if(t.dataset.deckSearchClear!==undefined||t.dataset.deckSearchReset!==undefined){if(t.dataset.deckSearchReset!==undefined)resetDeckSearchFilters();else deckQuery="";const field=root.querySelector("#tbDeckSearch");if(field)field.value=deckQuery;const host=root.querySelector(".tb-dk-search-controls");if(host){for(const [key,value] of [["cost",deckCost],["effect",deckEffect],["branch",deckBranch],["availability",deckAvailability]]){const select=host.querySelector("[data-deck-"+key+"]");if(select)select.value=value;}}updateDeckSearchResults();if(t.dataset.deckSearchClear!==undefined)field?.focus();return;}
  if(t.dataset.deckFilter!==undefined){deckFilter=t.dataset.deckFilter||"all";updateDeckSearchResults();return;}
  if(t.dataset.deckSort!==undefined){const order=["rarity","cost","name"];deckSort=order[(order.indexOf(deckSort)+1)%order.length];updateDeckSearchResults();return;}
  if(t.dataset.deckCard!==undefined){
   const nextId=t.dataset.deckCard||null,character=live(),model=character&&deckSearchModel(character,readDeckSearchActive(character));if(!model?.shown.some(card=>card.id===nextId))return;const changed=deckSelectedCard!==nextId;
   deckSelectedCard=nextId;
   root.querySelectorAll(".tb-dk-card.is-selected").forEach(card=>card.classList.remove("is-selected"));
   t.classList.add("is-selected");
   if(changed){
    const card=nextId&&CARD_DATABASE[nextId],detail=root.querySelector(".tb-dk-detail");
    if(character&&detail)detail.outerHTML=deckCardDetailMarkup(character,card||null,model);
   }
   return;
  }
  if(t.dataset.deckScroll!==undefined){const g=root.querySelector(".tb-dk-grid");if(g)g.scrollBy({left:Number(t.dataset.deckScroll)*Math.max(160,g.clientWidth*.7),behavior:"smooth"});return;}
  if(t.dataset.deckView!==undefined){deckView=t.dataset.deckView==="all"?"all":"deck";renderWithScrollSave();return;}
  if(t.dataset.deckPick!==undefined||t.dataset.deckEquip!==undefined||t.dataset.deckSave!==undefined||t.dataset.deckCancel!==undefined||t.dataset.deckNew!==undefined||t.dataset.deckRename!==undefined||t.dataset.deckDelete!==undefined||t.dataset.deckAdd!==undefined||t.dataset.deckRemove!==undefined||t.dataset.deckReset!==undefined||t.dataset.deckInfo!==undefined){deckAction(t);return;}
  if(t.dataset.invDetail!==undefined){invDetailOpen=true;renderWithScrollSave();return;}
  if(t.hasAttribute("data-item-select")){inventoryChestReceipt=null;reforgeSelection=null;selectedItemId=t.dataset.itemSelect||null;stonePickerItemId=null;stonePreviewId=null;invDetailOpen=!!selectedItemId;renderWithScrollSave();return;}
  if(t.dataset.stonePreview){stonePreviewId=t.dataset.stonePreview;renderWithScrollSave();return;}
  if(t.dataset.stonePicker){stonePreviewId=null;stonePickerItemId=stonePickerItemId===t.dataset.stonePicker?null:t.dataset.stonePicker;selectedItemId=t.dataset.stonePicker;renderWithScrollSave();return;}
  if(t.dataset.stoneChoice){try{const c=live();if(!c)throw new Error("Персонаж не найден");if(stonePickerItemId!==t.dataset.stoneItem||stonePreviewId!==t.dataset.stoneChoice)throw new Error("Сначала выбери камень для предпросмотра");const fx=captureRewardVisual(t);engine.insertGem(c.id,t.dataset.stoneItem,t.dataset.stoneChoice);stonePreviewId=null;selectedItemId=t.dataset.stoneItem;stonePickerItemId=null;save();renderWithScrollSave();rewardVisual("insert",fx);notify("Камень установлен в гнездо");}catch(error){notify(error.message);}return;}
  if(t.dataset.extractGem!==undefined){try{const returned=engine.extractGem(live().id,t.dataset.extractGem,Number(t.dataset.gemIndex));selectedItemId=t.dataset.extractGem;save();renderWithScrollSave();notify("Камень извлечён: "+(returned.stoneType?.name||"камень")+" · возвращён в рюкзак");}catch(error){notify(error.message);}return;}
  if(t.dataset.inspectStone){const stone=(live()?.bag||[]).find(item=>item.id===t.dataset.inspectStone);if(stone)notify(stoneDescription(stone)||stone.description||"Уникальный камень специализации");return;}
  if(t.dataset.replaceSkill!==undefined){showSkillReplacementDialog(Number(t.dataset.replaceSkill));return;}
  if(t.dataset.equip){try{engine.equipItem(live().id,t.dataset.equip);selectedItemId=null;stonePickerItemId=null;stonePreviewId=null;save();render();notify("Предмет надет");}catch(error){notify(error.message);}return;}
  if(t.dataset.unequipSlot!==undefined){try{engine.unequipItem(live().id,Number(t.dataset.unequipSlot));selectedItemId=null;stonePickerItemId=null;stonePreviewId=null;save();render();notify("Предмет снят");}catch(error){notify(error.message);}return;}
  if(t.dataset.cardPurchase){const c=live(),card=CARD_DATABASE[t.dataset.cardPurchase];if(!c||!card)return;const price=cardMerchantPrice(card);if(unlockedCardIds().includes(card.id)){notify("Эта карта уже открыта");return;}if(Number(c.silver)<price){notify("Недостаточно серебра · нужно "+price);return;}c.silver-=price;unlockCardPermanently(card.id);noteCardDiscovery(c,card.id,"merchant_access","accessed");save();render();notify("Карта открыта: "+card.name);return;}
  if(t.dataset.target!==undefined){setBattleTarget(Number(t.dataset.target));return;}
  if(t.dataset.cardPlay!==undefined){playCard(Number(t.dataset.cardPlay),window.TowerboundHaptics?.ticket(event));return;}
  if(t.dataset.shopOpen!==undefined||t.dataset.action==="shop"){activeNavSection="shop";shopOverlayCurrency="silver";root.querySelector(".tb-shop-overlay")?.remove();root.insertAdjacentHTML("beforeend",shopOverlayMarkup());document.documentElement.classList.add("tb-shop-open");document.body.classList.add("tb-shop-open");return;}
  if(t.dataset.shopClose!==undefined){root.querySelector(".tb-shop-overlay")?.remove();document.documentElement.classList.remove("tb-shop-open");document.body.classList.remove("tb-shop-open");return;}
  if(t.dataset.shopCurrency){shopOverlayCurrency=t.dataset.shopCurrency==="diamond"?"diamond":"silver";shopFilter="all";const o=root.querySelector(".tb-shop-overlay");if(o)o.outerHTML=shopOverlayMarkup();return;}
  if(t.dataset.shopTab){shopFilter=t.dataset.shopTab||"all";const o=root.querySelector(".tb-shop-overlay");if(o)o.outerHTML=shopOverlayMarkup();return;}
  if(trainingSession&&String(t.dataset.action||"").startsWith("bottom-")){finishTraining("abort");return;}
  if(String(t.dataset.action||"").startsWith("bottom-"))activityScreen=null;
  switch(t.dataset.action){
   case "open-rewards":activityScreen="rewards";render();break;
   case "open-daily-boss":activityScreen="boss";render();break;
   case "open-pvp":activityScreen="pvp";render();break;
   case "close-activity":activityScreen=null;render();break;
   case "claim-reward":{activityScreen=null;const c=live();if(!c)break;try{const fx=captureRewardVisual(t),reward=engine.claimDailyChest(c.id);save();render();rewardVisual("chest",fx,reward);notify(reward.type==="silver"?"Сундук открыт · +"+reward.amount+" серебра":reward.type==="potion"?"Сундук открыт · зелье лечения × "+reward.amount:"Сундук открыт · материалы × "+reward.amount);}catch(error){notify(error.message);}break;}
   case "start-daily-boss":activityScreen=null;startDailyBoss();break;
   case "open-pvp-store":activityScreen=null;activeNavSection="shop";shopOverlayCurrency="silver";root.querySelector(".tb-shop-overlay")?.remove();root.insertAdjacentHTML("beforeend",shopOverlayMarkup());document.documentElement.classList.add("tb-shop-open");document.body.classList.add("tb-shop-open");break;
   case "delete-hero-open":case "delete-hero-cancel":case "delete-hero-confirm":break;// handled above, before the switch
   case "training-open":openTrainingSetup();break;
   case "training-exit":finishTraining("abort");break;
   case "bottom-map":activeNavSection="map";if(battle){clearPendingTurnTimer();battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle.paused=true;}screen="map";selectedStage=live()?.progress?.currentStage||selectedStage||1;render();save();break;
   case "open-discoveries":if(window.TowerboundProgression?.openDiscoveries)window.TowerboundProgression.openDiscoveries();else notify("Книга открытий ещё загружается");break;
   case "open-workshop":if(window.TowerboundProgression?.openWorkshop)window.TowerboundProgression.openWorkshop();else notify("Мастерская временно недоступна");break;
   case "open-camp":{const c=live(),stage=Number(selectedStage);if(c&&engine.canUseCampStop(c.id,stage))renderCampStopOverlay(stage,"home");else notify("Привал на этом этапе уже использован или недоступен");break;}
   case "buy-antidote":{const c=live();if(!c||!c.run.active||Number(selectedStage)%13!==0){notify("Противоядие доступно только перед этапом с ловушкой");break;}try{engine.purchase(c.id,"silver","antidote");save();render();notify("Противоядие куплено и добавлено в рюкзак");}catch(error){notify(error.message||"Не удалось купить противоядие");}break;}
   case "bottom-profile":activeNavSection="profile";pendingBranchId=null;profileTab="stats";statsOverlayOpen=true;screen="profile";render();break;
   case "bottom-progress":activeNavSection="progress";if(window.TowerboundProgression?.open)window.TowerboundProgression.open();else notify("Модуль прогрессии ещё загружается");break;
   case "bottom-community":activeNavSection="community";{const social=window.TowerboundSocial;if(social?.open)social.open();else notify("Сообщество ещё загружается");break;}
   case "bottom-shop":activeNavSection="shop";shopOverlayCurrency="silver";root.querySelector(".tb-shop-overlay")?.remove();root.insertAdjacentHTML("beforeend",shopOverlayMarkup());document.documentElement.classList.add("tb-shop-open");document.body.classList.add("tb-shop-open");break;
   case "bottom-account":activeNavSection="account";pendingBranchId=null;profileTab="account";statsOverlayOpen=false;screen="profile";render();break;
   case "return-character-select":save();activityScreen=null;pendingBranchId=null;statsOverlayOpen=false;profileTab="stats";screen="characters";render();break;
   case "skip-floors":showSkipFloorsModal();break;
   case "reset-floors":resetTowerFloors();break;
   case "auto-battle":case "auto-replay-resume":startAutoReplay();break;
   case "auto-replay-stop":stopAutoReplay();save();render();notify("Автобой остановлен · продолжи бой вручную");break;
   case "daily-chest":{const c=live();if(!c)break;try{const fx=captureRewardVisual(t),reward=engine.claimDailyChest(c.id);save();render();rewardVisual("chest",fx,reward);notify(reward.type==="silver"?"Сундук открыт · +"+reward.amount+" серебра":reward.type==="potion"?"Сундук открыт · зелье лечения × "+reward.amount:"Сундук открыт · материалы × "+reward.amount);}catch(error){notify(error.message);}break;}
   case "daily-boss":startDailyBoss();break;
   case "stats-close":statsOverlayOpen=false;profileTab="stats";pendingBranchId=null;activeNavSection="map";screen="map";render();break;
   case "hero-class-change":{const box=root.querySelector(".tb-sheet-more");if(box)box.open=true;const spec=root.querySelector(".tb-stats-specialization");if(spec)spec.scrollIntoView({behavior:"smooth",block:"start"});const c=live();if(c&&c.level<5)notify("Выбор специализации откроется на 5 уровне");break;}
   case "confirm-branch":{const c=live(),branchId=pendingBranchId;if(!c||!branchId)break;try{engine.chooseBranch(c.id,branchId);grantSpecializationCards(c,branchId);pendingBranchId=null;save();render();const box=root.querySelector(".tb-sheet-more");if(box)box.open=true;notify("Специализация выбрана");}catch(error){notify(error.message);}break;}
   case "cancel-branch":{pendingBranchId=null;render();const box=root.querySelector(".tb-sheet-more");if(box)box.open=true;break;}
   case "tree-close":pendingBranchId=null;profileTab="stats";statsOverlayOpen=false;render();break;
   case "tree-center":centerTalentTreeOnCore();break;
   case "pvp-match":{
    const c=live();if(!c||t.disabled)break;
    if(engine.ensurePvpDaily().pending){notify("Сначала заверши текущую дуэль");break;}
    const author=actionAuthor(),epoch=actionAuthEpoch;
    if(pvpSearchOperation?.author===author&&pvpSearchOperation?.epoch===epoch&&pvpSearchOperation?.character===c)break;
    const operation={author,epoch,character:c};pvpSearchOperation=operation;const searchButton=t;t.disabled=true;
    try{
     if(!window.TowerboundOnline?.findGhost)throw new Error("Сервис поиска соперников ещё загружается");
     const opponent=await window.TowerboundOnline.findGhost(c,engine);
     if(pvpSearchOperation!==operation||actionAuthor()!==author||actionAuthEpoch!==epoch||live()!==c)break;
     const match=engine.matchmakePvp(c.id,opponent,author);save();render();notify("Записанная дуэль: "+String(match.opponent.name||"Игрок"));
    }catch(error){if(pvpSearchOperation===operation&&live()===c&&actionAuthor()===author&&actionAuthEpoch===epoch)notify(error.message||"Не удалось найти соперника");}
    finally{if(pvpSearchOperation===operation)pvpSearchOperation=null;if(searchButton?.isConnected)searchButton.disabled=false;}break;
   }
   case "pvp-fight":{const c=live();if(!c||!t.dataset.duelId)break;try{const result=engine.simulatePvpDuel(c.id,t.dataset.duelId,actionAuthor());save();render();notify((result.won?"Победа":"Поражение")+" · локальная дуэль · "+result.rounds+" раундов · +"+result.pointsAwarded+" "+ruPoints(result.pointsAwarded)+" арены");}catch(error){notify(error.message||"Не удалось провести дуэль");}break;}
   case "pvp-cancel":{const c=live();if(!c||!t.dataset.duelId)break;try{engine.discardPvpDuel(c.id,t.dataset.duelId,actionAuthor());save();render();notify("Вызов отменён · попытка не возвращена, награды нет");}catch(error){notify(error.message);}break;}
   case "pvp-ghost-publish":case "pvp-ghost-withdraw":{
    const c=live(),author=actionAuthor(),epoch=actionAuthEpoch,online=window.TowerboundOnline;if(!c||t.disabled)break;
    const publish=t.dataset.action==="pvp-ghost-publish";t.disabled=true;
    try{if(!online?.publishGhost||!online?.withdrawGhost)throw new Error("Сервис снимков недоступен");if(publish)await online.publishGhost(c,engine);else await online.withdrawGhost();if(live()===c&&actionAuthor()===author&&actionAuthEpoch===epoch)notify(publish?"Снимок опубликован на 7 дней":"Снимок скрыт для новых дуэлей");}
    catch(error){if(live()===c&&actionAuthor()===author&&actionAuthEpoch===epoch)notify(error.message||"Не удалось изменить видимость снимка");}
    finally{if(t.isConnected)t.disabled=false;}break;
   }
   case "open-season-modifiers":showSeasonModifiersOverlay();break;case "open-rating":window.TowerboundSocial?.openTab("leaderboard");break;
   case "reset-tree":resetTalentTree();break;
   case "equip-best":try{const result=engine.equipBest(live().id);save();render();notify("Автоэкипировка · надето предметов: "+Number(result.equipped||0));}catch(error){notify(error.message);}break;
   case "salvage-gray":{const c=live();if(!c)break;try{const result=engine.salvageGrayItems(c.id);save();render();notify("Разобрано предметов: "+Number(result.count||0)+" · материалов: "+Number(result.materials||0));}catch(error){notify(error.message||"Не удалось разобрать обычное снаряжение");}break;}
   case "expedition-back":document.querySelector(".tb-expedition-overlay")?.remove();screen="map";render();break;
   case "map-floor-event":showMapEventOverlay();break;
   case "tower-map-focus":towerMapOpen=true;render();break;
   case "tower-map-close":towerMapOpen=false;render();break;
   case "tower-map-current":selectedStage=live()?.progress.currentStage||1;towerMapOpen=false;render();break;
   case "open-tactics":openTactics();break;
   case "class-resource-info":showClassResourceInfo();break;
   case "toggle-fast-battle":toggleBattleSpeed();break;
   case "battle-settings":openBattleSettings();break;
   case "toggle-mute":try{engine.saveSettings({sound_enabled:settings().sound_enabled===false});syncMusic();save();render();notify(settings().sound_enabled===false?"Звук выключен":"Звук включён");}catch(error){notify(error.message||"Не удалось изменить звук");}break;
   case "push-notifications":requestPushNotifications();break;
   case "pause":if(battle){if(!battle.paused)flushPendingCardAction();if(!battle)break;battle.paused=!battle.paused;if(battle.paused)clearPendingTurnTimer();else if(battle.enemyQueueState)resumeEnemyTurnQueue(120);save();render();}break;
   case "potion":try{engine.useHealingPotion(live().id);save();render();notify("Зелье использовано");}catch(error){notify(error.message);}break;
   case "new":if(!window.TowerboundCloud?.signedIn){notify("Сначала войди в игровой аккаунт");return;}if(!window.TowerboundCloud?.savesReady){notify("Облачное сохранение ещё загружается");return;}if(engine.state.characters.length>=balance.account.max_characters){notify("Достигнут лимит персонажей");return;}dialogOpen=true;creationGender="male";creationName="";selectedClass="assassin";render();break;
   case "close":dialogOpen=false;render();break;
   case "confirm-create":creationName=root.querySelector("#name")?.value??creationName;createModernCharacter();break;
   case "play":if(!window.TowerboundCloud?.savesReady){notify("Облачное сохранение ещё загружается");return;}if(!selectedId&&engine.state.characters[0])selectedId=engine.state.characters[0].id;if(!selectedId){notify("Сначала создай персонажа");return;}engine.state.activeCharacterId=selectedId;selectedStage=live().progress.currentStage;screen=autoReplayDead(live())?"death":"map";render();save();if(screen==="map")pumpRewardFlow();break;
   case "characters":screen="characters";render();break;
   case "map":if(battle){clearPendingTurnTimer();battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle=null;}screen="map";render();save();break;
   case "profile":pendingBranchId=null;profileTab="stats";statsOverlayOpen=true;screen="profile";render();break;
   case "start":{
    const c=live();
    if(autoReplayDead(c)){stopAutoReplay();battle=null;screen="death";save();render();break;}
    if(c&&!c.run.active&&!c.run.stage){showExpeditionMap();break;}
    if(!battle&&pumpRewardFlow(c))break;
    if(battle&&battle.characterId===c.id){battle.paused=false;screen="battle";render();if(battle.actor?.type==="enemy"&&battle.enemyQueueState){resumeEnemyTurnQueue(250);save();render();}break;}
    if(c?.run?.expeditionMap&&Number(c.run.expeditionMap.stage)===Number(selectedStage)){
     showExpeditionMap();break;
    }
    showExpeditionMap();break;
   }
   case "end-turn":endPlayerTurn();break;
   case "confirm-death":try{if(screen!=="death")break;stopAutoReplay();engine.confirmDeath(live().id);battle=null;screen="map";selectedStage=live().progress.currentStage;save();render();}catch(e){notify(e.message);}break;
   case "empty-login":case "empty-register":{const form=root.querySelector(".tb-login-gate .tb-character-login")||t.form||t.closest("form"),loginField=form?.querySelector("#login"),passwordField=form?.querySelector("#pass"),login=loginField?.value||loginFormDraft.login||"",password=passwordField?.value||loginFormDraft.password||"",remember=!!(form?.querySelector("#rememberMe")?.checked??loginFormDraft.remember),msg=form?.querySelector(".tb-login-message"),method=t.dataset.action==="empty-register"?"signUp":"signIn";if(window.__TB_AUTH_DIAGNOSTICS)window.__TB_AUTH_DIAGNOSTICS={formFound:!!form,loginLength:login.length,passwordLength:password.length,action:t.dataset.action};try{if(!window.TowerboundCloud?.[method])throw new Error("Авторизация ещё загружается");if(method==="signUp")await window.TowerboundCloud.signUp(login,password,remember);else await window.TowerboundCloud.signIn(login,password,remember);if(msg){msg.textContent="Успешно";msg.classList.remove("is-error");}}catch(e){if(msg){msg.textContent=e.message;msg.classList.add("is-error");}notify(e.message);}break;}
   case "cloud-recover-local":try{const cloud=window.TowerboundCloud;if(!cloud?.restoreLocalBackup)throw new Error("Восстановление облачной копии недоступно");await cloud.restoreLocalBackup();window.location.reload();}catch(error){notify(error.message||"Не удалось восстановить резервную копию");}break;
   case "cloud-retry":window.TowerboundCloud?.retryLoad?.().then(()=>{screen="characters";render();}).catch(e=>notify(e.message));break;
   case "account-login":case "account-register":{const login=root.querySelector("#tbAccountLogin")?.value||"",password=root.querySelector("#tbAccountPassword")?.value||"",remember=!!root.querySelector("#tbAccountRemember")?.checked,method=t.dataset.action==="account-register"?"signUp":"signIn";try{if(!window.TowerboundCloud?.[method])throw new Error("Авторизация ещё загружается");await window.TowerboundCloud[method](login,password,remember);save();render();notify(method==="signUp"?"Аккаунт создан":"Вход выполнен");}catch(error){const message=root.querySelector(".tb-account-message");if(message)message.textContent=error.message;notify(error.message);}break;}
   case "toggle-mute":{const enable=settings().sound_enabled===false;engine.saveSettings({sound_enabled:enable});syncMusic();save();render();notify(enable?"Звук включён":"Звук выключен");break;}
   case "account-sync":try{await window.TowerboundCloud?.syncNow?.();notify("Облако синхронизировано");}catch(error){notify(error.message);}break;
   case "account-logout":window.TowerboundCloud?.signOut?.().catch(e=>notify(e.message));break;
  }
 }
 let shopOverlayCurrency="silver";
 let shopFilter="all";
 let inventoryChestLastTap=null,inventoryChestReceipt=null;
 let selectedId=null,selectedClass="assassin",selectedStage=1,skipFloorsPending=false,pendingSkipStage=0,dialogOpen=false,creationName="",creationGender="male",battle=null,postBattleSummary=null,bagFilter="all",bagRarityFilter="all",bagPurposeFilter="all",bagSort="power",collectionTab="equipment",selectedItemId=null,stonePickerItemId=null,stonePreviewId=null,collectionSelection=null,pendingBranchId=null,toastTimer=null,toastMessage="",preferredSpeed2=localStorage.getItem("tb-rpg-speed-v2")==="2",pendingTimer=null,pendingCardTimer=null,pendingCardAction=null,enemyTurnTicket=null,enemyQueueWatchdog=null,statusTimer=null,audioContext=null,musicNodes=null,routeChoice="standard",onlineLeaderboardRows=[],onlineLeaderboardError="",onlineBusy=false,cardRemovalOpen=false,starterDeckSelection=[],starterDoctrineSelection="",campStopStage=null,guildRaid=null,dailyBossSession=null,cardLongPressTriggered=false;
let deleteHeroMode=false,deleteHeroPickId=null;
  let loginFormDraft={login:"",password:"",remember:false};

 const CARD_DATABASE_BASE=Object.freeze({
 strike:{id:"strike",name:"Удар",classId:"common",type:"attack",rarity:"common",cost:1,description:"Наносит 6 урона",upgradedDescription:"Наносит 9 урона",effects:{damage:6},upgradedEffects:{damage:9}},
 defend:{id:"defend",name:"Защита",classId:"common",type:"defense",rarity:"common",cost:1,description:"Даёт 5 брони",upgradedDescription:"Даёт 8 брони",effects:{block:5},upgradedEffects:{block:8}},
 dash:{id:"dash",name:"Рывок",classId:"common",type:"skill",rarity:"common",cost:0,description:"3 брони и добор 1",upgradedDescription:"5 брони и добор 1",effects:{block:3,draw:1},upgradedEffects:{block:5,draw:1}},
 precise_shot:{id:"precise_shot",name:"Точный выстрел",classId:"common",type:"attack",rarity:"common",cost:1,exhaust:true,description:"8 урона · Истощение",upgradedDescription:"11 урона · Истощение",effects:{damage:8},upgradedEffects:{damage:11}},
 iron_skin:{id:"iron_skin",name:"Железная кожа",classId:"common",type:"defense",rarity:"common",cost:1,retain:true,description:"5 брони · Сохранение",upgradedDescription:"8 брони · Сохранение",effects:{block:5},upgradedEffects:{block:8}},
 backstab:{id:"backstab",name:"Удар в спину",classId:"common",type:"attack",rarity:"common",cost:0,generate:"strike",description:"4 урона и создаёт Удар",upgradedDescription:"6 урона и создаёт Удар",effects:{damage:4},upgradedEffects:{damage:6}},
 heavy_blow:{id:"heavy_blow",name:"Тяжёлый выпад",classId:"common",type:"attack",rarity:"rare",cost:2,description:"15 урона",upgradedDescription:"20 урона",effects:{damage:15},upgradedEffects:{damage:20}},
 focus:{id:"focus",name:"Сосредоточение",classId:"common",type:"skill",rarity:"rare",cost:1,retain:true,description:"Добирает 2 карты",upgradedDescription:"Добирает 3 карты",effects:{draw:2},upgradedEffects:{draw:3}},
 ghost_step:{id:"ghost_step",name:"Призрачный шаг",classId:"common",type:"defense",rarity:"epic",cost:1,ethereal:true,description:"9 брони · Эфемерная",upgradedDescription:"12 брони · Эфемерная",effects:{block:9},upgradedEffects:{block:12}},
 x_barrage:{id:"x_barrage",name:"Шквал",classId:"common",type:"attack",rarity:"epic",cost:0,costX:true,isXCost:true,description:"5 урона за каждую потраченную энергию",upgradedDescription:"7 урона за каждую энергию",effects:{damagePerEnergy:5},upgradedEffects:{damagePerEnergy:7}},
 vengeance_x:{id:"vengeance_x",name:"Удар возмездия",classId:"common",type:"attack",rarity:"epic",cost:0,costX:true,isXCost:true,description:"Наносит 4 урона за каждую потраченную энергию",upgradedDescription:"Наносит 6 урона за каждую энергию",effects:{damagePerEnergy:4},upgradedEffects:{damagePerEnergy:6}},
 dagger:{id:"dagger",name:"Кинжал",classId:"common",type:"attack",rarity:"common",cost:0,exhaust:true,description:"Наносит 4 урона · Истощение",upgradedDescription:"Наносит 6 урона · Истощение",effects:{damage:4},upgradedEffects:{damage:6}},
 summon_daggers:{id:"summon_daggers",name:"Призыв кинжалов",classId:"common",type:"skill",rarity:"rare",cost:1,generateCards:[{id:"dagger",count:2}],description:"Создаёт 2 Кинжала в руке",upgradedDescription:"Создаёт 3 Кинжала в руке",effects:{},upgradedEffects:{}},
 inspiration:{id:"inspiration",name:"Вдохновение",classId:"common",type:"skill",rarity:"rare",cost:1,description:"Добирает 2 карты",upgradedDescription:"Добирает 3 карты",effects:{draw:2},upgradedEffects:{draw:3}},
 rampage:{id:"rampage",name:"Нарастающий гнев",classId:"common",type:"attack",rarity:"epic",cost:1,magicNumber:0,magicNumberIncrement:2,description:"Наносит 5 урона. При каждом розыгрыше усиливается на 2",upgradedDescription:"Наносит 7 урона. При каждом розыгрыше усиливается на 2",effects:{damage:5},upgradedEffects:{damage:7}},
 assassin_poison_blade:{id:"assassin_poison_blade",name:"Отравленный клинок",classId:"assassin",type:"attack",rarity:"rare",cost:1,description:"4 урона и 3 яда",upgradedDescription:"6 урона и 4 яда",effects:{damage:4,poison:3},upgradedEffects:{damage:6,poison:4}},
 assassin_bleed:{id:"assassin_bleed",name:"Кровопускание",classId:"assassin",type:"attack",rarity:"epic",cost:1,description:"5 урона; если есть яд — 2 кровотечения",upgradedDescription:"7 урона; если есть яд — 3 кровотечения",effects:{damage:5,conditionalBleed:2},upgradedEffects:{damage:7,conditionalBleed:3}},
 assassin_shadow:{id:"assassin_shadow",name:"Шаг из тени",classId:"assassin",type:"skill",rarity:"rare",cost:0,retain:true,description:"2 слабости и добор карты",upgradedDescription:"3 слабости и добор карты",effects:{weak:2,draw:1},upgradedEffects:{weak:3,draw:1}},
 destroyer_crush:{id:"destroyer_crush",name:"Сокрушение",classId:"destroyer",type:"attack",rarity:"epic",cost:2,description:"15 урона, игнорирует броню",upgradedDescription:"20 урона, игнорирует броню",effects:{damage:15,ignoreArmor:true},upgradedEffects:{damage:20,ignoreArmor:true}},
 destroyer_warcry:{id:"destroyer_warcry",name:"Боевой клич",classId:"destroyer",type:"skill",rarity:"rare",cost:1,exhaust:true,description:"2 ярости · Истощение",upgradedDescription:"3 ярости · Истощение",effects:{fury:2},upgradedEffects:{fury:3}},
 bishop_prayer:{id:"bishop_prayer",name:"Молитва",classId:"bishop",type:"skill",rarity:"rare",cost:1,description:"Лечит 5 здоровья",upgradedDescription:"Лечит 8 здоровья",effects:{heal:5},upgradedEffects:{heal:8}},
 bishop_divine_shield:{id:"bishop_divine_shield",name:"Божественный щит",classId:"bishop",type:"defense",rarity:"epic",cost:2,retain:true,description:"10 брони · Сохранение",upgradedDescription:"14 брони · Сохранение",effects:{block:10},upgradedEffects:{block:14}},
 bishop_smite:{id:"bishop_smite",name:"Кара небес",classId:"bishop",type:"attack",rarity:"rare",cost:1,description:"7 урона и 2 уязвимости",upgradedDescription:"10 урона и 3 уязвимости",effects:{damage:7,vulnerable:2},upgradedEffects:{damage:10,vulnerable:3}},
 dragonkin_flame:{id:"dragonkin_flame",name:"Пламя дракона",classId:"dragonkin",type:"attack",rarity:"rare",cost:1,description:"8 огненного урона",upgradedDescription:"11 огненного урона",effects:{damage:8,damageType:"fire"},upgradedEffects:{damage:11,damageType:"fire"}},
 dragonkin_frost:{id:"dragonkin_frost",name:"Ледяная чешуя",classId:"dragonkin",type:"defense",rarity:"epic",cost:1,retain:true,description:"7 брони и 1 слабость врагу",upgradedDescription:"10 брони и 2 слабости врагу",effects:{block:7,weak:1},upgradedEffects:{block:10,weak:2}},
 dragonkin_meteor:{id:"dragonkin_meteor",name:"Метеор",classId:"dragonkin",type:"attack",rarity:"legendary",cost:3,exhaust:true,description:"25 огненного урона всем врагам",upgradedDescription:"32 огненного урона всем врагам",effects:{damageAll:25,damageType:"fire"},upgradedEffects:{damageAll:32,damageType:"fire"}},
 elemental_chain:{id:"elemental_chain",name:"Цепь стихий",classId:"elemental",type:"attack",rarity:"rare",cost:1,description:"6 магического урона и 2 уязвимости",upgradedDescription:"9 урона и 3 уязвимости",effects:{damage:6,damageType:"arcane",vulnerable:2},upgradedEffects:{damage:9,damageType:"arcane",vulnerable:3}},
 elemental_storm:{id:"elemental_storm",name:"Грозовой фронт",classId:"elemental",type:"attack",rarity:"epic",cost:2,description:"8 урона всем врагам и 1 слабость",upgradedDescription:"11 урона всем врагам и 2 слабости",effects:{damageAll:8,weak:1},upgradedEffects:{damageAll:11,weak:2}},
 elemental_meditation:{id:"elemental_meditation",name:"Медитация",classId:"elemental",type:"skill",rarity:"rare",cost:0,retain:true,description:"Получает 2 энергии",upgradedDescription:"Получает 3 энергии",effects:{energy:2},upgradedEffects:{energy:3}},
 duelist_parry:{id:"duelist_parry",name:"Идеальное парирование",classId:"duelist",type:"defense",rarity:"rare",cost:1,retain:true,description:"6 брони и добор карты",upgradedDescription:"9 брони и добор карты",effects:{block:6,draw:1},upgradedEffects:{block:9,draw:1}},
 duelist_riposte:{id:"duelist_riposte",name:"Ответный выпад",classId:"duelist",type:"attack",rarity:"epic",cost:1,description:"9 урона; +4 если есть броня",upgradedDescription:"12 урона; +6 если есть броня",effects:{damage:9,bonusDamageIfBlock:4},upgradedEffects:{damage:12,bonusDamageIfBlock:6}},
 shaman_totem:{id:"shaman_totem",name:"Тотем жизни",classId:"shaman",type:"skill",rarity:"rare",cost:1,retain:true,description:"5 брони и лечит 3",upgradedDescription:"7 брони и лечит 5",effects:{block:5,heal:3},upgradedEffects:{block:7,heal:5}},
 shaman_spirit:{id:"shaman_spirit",name:"Духи предков",classId:"shaman",type:"skill",rarity:"epic",cost:1,ethereal:true,description:"3 яда и 2 кровотечения",upgradedDescription:"5 яда и 3 кровотечения",effects:{poison:3,bleed:2},upgradedEffects:{poison:5,bleed:3}},
 shaman_nature:{id:"shaman_nature",name:"Гнев природы",classId:"shaman",type:"attack",rarity:"rare",cost:2,description:"10 урона и 2 слабости всем",upgradedDescription:"14 урона и 3 слабости всем",effects:{damageAll:10,weak:2},upgradedEffects:{damageAll:14,weak:3}},
 gear_sword_cleave:{id:"gear_sword_cleave",name:"Рассечение",classId:"common",type:"attack",rarity:"rare",cost:2,description:"Наносит 12 урона",upgradedDescription:"Наносит 16 урона",effects:{damage:12},upgradedEffects:{damage:16}},
 gear_staff_bolt:{id:"gear_staff_bolt",name:"Магический снаряд",classId:"common",type:"attack",rarity:"rare",cost:1,description:"8 магического урона и +2 к магии до конца боя",upgradedDescription:"11 магического урона и +2 к магии до конца боя",effects:{damage:8,damageType:"arcane",spellPower:2},upgradedEffects:{damage:11,damageType:"arcane",spellPower:2}},
 gear_iron_wall:{id:"gear_iron_wall",name:"Железная стена",classId:"common",type:"defense",rarity:"rare",cost:2,description:"Даёт 15 брони",upgradedDescription:"Даёт 20 брони",effects:{block:15},upgradedEffects:{block:20}},
 gear_evasion:{id:"gear_evasion",name:"Уклонение",classId:"common",type:"defense",rarity:"rare",cost:1,description:"Даёт 5 брони и добирает 1 карту",upgradedDescription:"Даёт 8 брони и добирает 1 карту",effects:{block:5,draw:1},upgradedEffects:{block:8,draw:1}},
 gear_power_surge:{id:"gear_power_surge",name:"Прилив сил",classId:"common",type:"skill",rarity:"rare",cost:0,description:"Следующая атакующая карта наносит +2 урона",upgradedDescription:"Следующая атакующая карта наносит +4 урона",effects:{nextAttackDamage:2},upgradedEffects:{nextAttackDamage:4}},
 curse_wound:{id:"curse_wound",name:"Рана",classId:"common",type:"curse",rarity:"common",cost:0,description:"Нельзя разыграть. Занимает место в руке",upgradedDescription:"Проклятие нельзя разыграть",effects:{unplayable:true},upgradedEffects:{unplayable:true}},
 curse_doubt:{id:"curse_doubt",name:"Сомнение",classId:"common",type:"curse",rarity:"rare",cost:0,description:"Нельзя разыграть. В конце хода накладывает 1 слабость",upgradedDescription:"Нельзя разыграть. В конце хода накладывает 1 слабость",effects:{unplayable:true,endTurnPlayerWeak:1},upgradedEffects:{unplayable:true,endTurnPlayerWeak:1}},
 status_slime:{id:"status_slime",name:"Слизь",classId:"common",type:"status",rarity:"common",cost:1,description:"Потрать 1 энергию, чтобы сбросить эту карту",upgradedDescription:"Потрать 1 энергию, чтобы сбросить эту карту",effects:{selfDiscard:true},upgradedEffects:{selfDiscard:true}},
  assassin_bleed_edge:{id:"assassin_bleed_edge",name:"Кровавый росчерк",classId:"assassin",branchId:"bleed",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 8 · Кровотечение 3",effects:{"damage":8,"bleed":3}},
  assassin_bleed_mastery:{id:"assassin_bleed_mastery",name:"Ритуал алой жатвы",classId:"assassin",branchId:"bleed",type:"skill",rarity:"epic",cost:1,description:"Броня 5 · Кровотечение 2",effects:{"block":5,"bleed":2}},
  assassin_poison_edge:{id:"assassin_poison_edge",name:"Отравленный клинок",classId:"assassin",branchId:"poison",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 6 · Яд 4",effects:{"damage":6,"poison":4}},
  assassin_poison_mastery:{id:"assassin_poison_mastery",name:"Смертельная эссенция",classId:"assassin",branchId:"poison",type:"skill",rarity:"epic",cost:1,description:"Урон 4 · Яд 3 · Слабость 1",effects:{"damage":4,"poison":3,"weak":1}},
  assassin_execution_edge:{id:"assassin_execution_edge",name:"Приговор палача",classId:"assassin",branchId:"execution",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 13 · Уязвимость 2",effects:{"damage":13,"vulnerable":2}},
  assassin_execution_mastery:{id:"assassin_execution_mastery",name:"Обезглавливающий выпад",classId:"assassin",branchId:"execution",type:"skill",rarity:"epic",cost:1,description:"Урон 8 · Игнорирует броню",effects:{"damage":8,"ignoreArmor":true}},
  bishop_exorcism_edge:{id:"bishop_exorcism_edge",name:"Изгнание скверны",classId:"bishop",branchId:"exorcism",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 10 · Слабость 2",effects:{"damage":10,"weak":2}},
  bishop_exorcism_mastery:{id:"bishop_exorcism_mastery",name:"Печать очищения",classId:"bishop",branchId:"exorcism",type:"skill",rarity:"epic",cost:1,description:"Урон всем 5 · Слабость 1",effects:{"damageAll":5,"weak":1}},
  bishop_healing_edge:{id:"bishop_healing_edge",name:"Благословение жизни",classId:"bishop",branchId:"healing",starter:true,type:"attack",rarity:"rare",cost:1,description:"Лечение 10 · Броня 4",effects:{"heal":10,"block":4}},
  bishop_healing_mastery:{id:"bishop_healing_mastery",name:"Священное восстановление",classId:"bishop",branchId:"healing",type:"skill",rarity:"epic",cost:1,description:"Лечение 15 · Броня 6",effects:{"heal":15,"block":6}},
  bishop_buffs_edge:{id:"bishop_buffs_edge",name:"Боевой псалом",classId:"bishop",branchId:"buffs",starter:true,type:"attack",rarity:"rare",cost:1,description:"Усиление 2 · Броня 5",effects:{"fury":2,"block":5}},
  bishop_buffs_mastery:{id:"bishop_buffs_mastery",name:"Вознесение духа",classId:"bishop",branchId:"buffs",type:"skill",rarity:"epic",cost:1,description:"Сила магии 3 · Энергия 1",effects:{"spellPower":3,"energy":1}},
  dragonkin_fire_dragon_edge:{id:"dragonkin_fire_dragon_edge",name:"Пламенный укус",classId:"dragonkin",branchId:"fire_dragon",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 9 · Ожог 3",effects:{"damage":9,"damageType":"fire","burn":3}},
  dragonkin_fire_dragon_mastery:{id:"dragonkin_fire_dragon_mastery",name:"Дыхание дракона",classId:"dragonkin",branchId:"fire_dragon",type:"skill",rarity:"epic",cost:1,description:"Урон всем 5 · damageType fire · Кровотечение 1",effects:{"damageAll":5,"damageType":"fire","bleed":1}},
  dragonkin_ice_dragon_edge:{id:"dragonkin_ice_dragon_edge",name:"Ледяное копьё",classId:"dragonkin",branchId:"ice_dragon",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 8 · damageType ice · Слабость 2",effects:{"damage":8,"damageType":"ice","weak":2}},
  dragonkin_ice_dragon_mastery:{id:"dragonkin_ice_dragon_mastery",name:"Панцирь вечной мерзлоты",classId:"dragonkin",branchId:"ice_dragon",type:"skill",rarity:"epic",cost:1,description:"Броня 10 · Слабость 1",effects:{"block":10,"weak":1}},
  dragonkin_black_dragon_edge:{id:"dragonkin_black_dragon_edge",name:"Теневая пасть",classId:"dragonkin",branchId:"black_dragon",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 9 · damageType dark · Уязвимость 2",effects:{"damage":9,"damageType":"dark","vulnerable":2}},
  dragonkin_black_dragon_mastery:{id:"dragonkin_black_dragon_mastery",name:"Поглощение пустоты",classId:"dragonkin",branchId:"black_dragon",type:"skill",rarity:"epic",cost:1,description:"Урон 5 · damageType dark · Лечение 4",effects:{"damage":5,"damageType":"dark","heal":4}},
  destroyer_fists_edge:{id:"destroyer_fists_edge",name:"Град кулаков",classId:"destroyer",branchId:"fists",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 5 · Удары 2",effects:{"damage":5,"hits":2}},
  destroyer_fists_mastery:{id:"destroyer_fists_mastery",name:"Несокрушимая стойка",classId:"destroyer",branchId:"fists",type:"skill",rarity:"epic",cost:1,description:"Броня 8 · Следующая атака 4",effects:{"block":8,"nextAttackDamage":4}},
  destroyer_greatsword_edge:{id:"destroyer_greatsword_edge",name:"Рассекающий разлом",classId:"destroyer",branchId:"greatsword",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 14 · Игнорирует броню",effects:{"damage":14,"ignoreArmor":true}},
  destroyer_greatsword_mastery:{id:"destroyer_greatsword_mastery",name:"Гнев титана",classId:"destroyer",branchId:"greatsword",type:"skill",rarity:"epic",cost:1,description:"Урон 8 · Усиление 2",effects:{"damage":8,"fury":2}},
  destroyer_wand_shield_edge:{id:"destroyer_wand_shield_edge",name:"Чародейский заслон",classId:"destroyer",branchId:"wand_shield",starter:true,type:"attack",rarity:"rare",cost:1,description:"Броня 9 · Сила магии 2",effects:{"block":9,"spellPower":2}},
  destroyer_wand_shield_mastery:{id:"destroyer_wand_shield_mastery",name:"Контрудар бастиона",classId:"destroyer",branchId:"wand_shield",type:"skill",rarity:"epic",cost:1,description:"Броня 6 · Следующая атака 7",effects:{"block":6,"nextAttackDamage":7}},
  elemental_darkness_edge:{id:"elemental_darkness_edge",name:"Поглощение мрака",classId:"elemental",branchId:"darkness",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 9 · damageType dark · Слабость 2",effects:{"damage":9,"damageType":"dark","weak":2}},
  elemental_darkness_mastery:{id:"elemental_darkness_mastery",name:"Проклятие бездны",classId:"elemental",branchId:"darkness",type:"skill",rarity:"epic",cost:1,description:"Урон всем 4 · damageType dark · Уязвимость 1",effects:{"damageAll":4,"damageType":"dark","vulnerable":1}},
  elemental_water_edge:{id:"elemental_water_edge",name:"Водяной серп",classId:"elemental",branchId:"water",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 7 · damageType water · Добор 1",effects:{"damage":7,"damageType":"water","draw":1}},
  elemental_water_mastery:{id:"elemental_water_mastery",name:"Приливная волна",classId:"elemental",branchId:"water",type:"skill",rarity:"epic",cost:1,description:"Броня 7 · Лечение 4",effects:{"block":7,"heal":4}},
  elemental_earth_edge:{id:"elemental_earth_edge",name:"Каменный шип",classId:"elemental",branchId:"earth",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 8 · damageType earth · Слабость 1",effects:{"damage":8,"damageType":"earth","weak":1}},
  elemental_earth_mastery:{id:"elemental_earth_mastery",name:"Оплот земли",classId:"elemental",branchId:"earth",type:"skill",rarity:"epic",cost:1,description:"Броня 12 · Энергия 1",effects:{"block":12,"energy":1}},
  duelist_dual_swords_edge:{id:"duelist_dual_swords_edge",name:"Двойной разрез",classId:"duelist",branchId:"dual_swords",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 5 · Удары 2",effects:{"damage":5,"hits":2}},
  duelist_dual_swords_mastery:{id:"duelist_dual_swords_mastery",name:"Танец клинков",classId:"duelist",branchId:"dual_swords",type:"skill",rarity:"epic",cost:1,description:"Урон 4 · Удары 2 · Следующая атака 3",effects:{"damage":4,"hits":2,"nextAttackDamage":3}},
  duelist_sword_shield_edge:{id:"duelist_sword_shield_edge",name:"Стальная контратака",classId:"duelist",branchId:"sword_shield",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 8 · Уязвимость 1",effects:{"damage":8,"vulnerable":1}},
  duelist_sword_shield_mastery:{id:"duelist_sword_shield_mastery",name:"Стена клинков",classId:"duelist",branchId:"sword_shield",type:"skill",rarity:"epic",cost:1,description:"Броня 10 · Следующая атака 5",effects:{"block":10,"nextAttackDamage":5}},
  duelist_rapier_edge:{id:"duelist_rapier_edge",name:"Укол в уязвимость",classId:"duelist",branchId:"rapier",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 10 · Игнорирует броню",effects:{"damage":10,"ignoreArmor":true}},
  duelist_rapier_mastery:{id:"duelist_rapier_mastery",name:"Идеальное парирование",classId:"duelist",branchId:"rapier",type:"skill",rarity:"epic",cost:1,description:"Броня 8 · Слабость 2",effects:{"block":8,"weak":2}},
  shaman_spirits_edge:{id:"shaman_spirits_edge",name:"Зов предков",classId:"shaman",branchId:"spirits",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 7 · Яд 2",effects:{"damage":7,"poison":2}},
  shaman_spirits_mastery:{id:"shaman_spirits_mastery",name:"Духовный резонанс",classId:"shaman",branchId:"spirits",type:"skill",rarity:"epic",cost:1,description:"Лечение 5 · Броня 7",effects:{"heal":5,"block":7}},
  shaman_dark_gods_edge:{id:"shaman_dark_gods_edge",name:"Шёпот древних",classId:"shaman",branchId:"dark_gods",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 10 · damageType dark · Слабость 2",effects:{"damage":10,"damageType":"dark","weak":2}},
  shaman_dark_gods_mastery:{id:"shaman_dark_gods_mastery",name:"Жертва во имя бога",classId:"shaman",branchId:"dark_gods",type:"skill",rarity:"epic",cost:1,description:"Урон всем 5 · damageType dark · Уязвимость 1",effects:{"damageAll":5,"damageType":"dark","vulnerable":1}},
  shaman_nature_edge:{id:"shaman_nature_edge",name:"Корни-ловушки",classId:"shaman",branchId:"nature",starter:true,type:"attack",rarity:"rare",cost:1,description:"Урон 7 · Яд 2 · Слабость 1",effects:{"damage":7,"poison":2,"weak":1}},
  shaman_nature_mastery:{id:"shaman_nature_mastery",name:"Живительный тотем",classId:"shaman",branchId:"nature",type:"skill",rarity:"epic",cost:1,description:"Лечение 7 · Броня 6",effects:{"heal":7,"block":6}},
  assassin_bleed_core:{id:"assassin_bleed_core",name:"Кровавый порез",classId:"assassin",branchId:"bleed",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 4 · Кровотечение 3",effects:{"damage":4,"bleed":3}},
  assassin_bleed_utility:{id:"assassin_bleed_utility",name:"Жажда крови",classId:"assassin",branchId:"bleed",type:"attack",rarity:"rare",cost:1,description:"Лечение за кровотечение 2",effects:{"healPerBleed":2}},
  assassin_poison_core:{id:"assassin_poison_core",name:"Токсичный удар",classId:"assassin",branchId:"poison",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 4 · Яд 4",effects:{"damage":4,"poison":4}},
  assassin_poison_utility:{id:"assassin_poison_utility",name:"Взрыв токсинов",classId:"assassin",branchId:"poison",type:"attack",rarity:"rare",cost:1,description:"Урон за яд 1",effects:{"damagePerPoison":1}},
  assassin_execution_core:{id:"assassin_execution_core",name:"Метка обречённого",classId:"assassin",branchId:"execution",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 6 · Уязвимость 2",effects:{"damage":6,"vulnerable":2}},
  assassin_execution_utility:{id:"assassin_execution_utility",name:"Казнь",classId:"assassin",branchId:"execution",type:"attack",rarity:"rare",cost:1,description:"Урон 12 · Игнорирует броню",effects:{"damage":12,"ignoreArmor":true}},
  bishop_exorcism_core:{id:"bishop_exorcism_core",name:"Святой приговор",classId:"bishop",branchId:"exorcism",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 8 · Слабость 2",effects:{"damage":8,"weak":2}},
  bishop_exorcism_utility:{id:"bishop_exorcism_utility",name:"Очищающий свет",classId:"bishop",branchId:"exorcism",type:"attack",rarity:"rare",cost:1,description:"Броня 8 · Слабость 1",effects:{"block":8,"weak":1}},
  bishop_healing_core:{id:"bishop_healing_core",name:"Благодать",classId:"bishop",branchId:"healing",starter:true,type:"skill",rarity:"common",cost:1,description:"Лечение 8 · Броня 6",effects:{"heal":8,"block":6}},
  bishop_healing_utility:{id:"bishop_healing_utility",name:"Кара",classId:"bishop",branchId:"healing",type:"attack",rarity:"rare",cost:1,description:"Урон в зависимости от недостающего здоровья · 0,2 · Слабость 1",effects:{"damageMissingHp":0.2,"weak":1}},
  bishop_buffs_core:{id:"bishop_buffs_core",name:"Боевой настрой",classId:"bishop",branchId:"buffs",starter:true,type:"skill",rarity:"common",cost:1,description:"Усиление 2",effects:{"fury":2}},
  bishop_buffs_utility:{id:"bishop_buffs_utility",name:"Вдохновляющая молитва",classId:"bishop",branchId:"buffs",type:"attack",rarity:"rare",cost:1,description:"Урон 4 · Добор 2 · Энергия 1",effects:{"damage":4,"draw":2,"energy":1}},
  dragonkin_fire_dragon_core:{id:"dragonkin_fire_dragon_core",name:"Огненный плевок",classId:"dragonkin",branchId:"fire_dragon",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 9 · Огонь",effects:{"damage":9,"damageType":"fire"}},
  dragonkin_fire_dragon_utility:{id:"dragonkin_fire_dragon_utility",name:"Пылающая чешуя",classId:"dragonkin",branchId:"fire_dragon",type:"attack",rarity:"rare",cost:1,description:"Броня 8 · Усиление 1",effects:{"block":8,"fury":1}},
  dragonkin_ice_dragon_core:{id:"dragonkin_ice_dragon_core",name:"Ледяной панцирь",classId:"dragonkin",branchId:"ice_dragon",starter:true,type:"skill",rarity:"common",cost:1,description:"Броня 12 · Слабость 1",effects:{"block":12,"weak":1}},
  dragonkin_ice_dragon_utility:{id:"dragonkin_ice_dragon_utility",name:"Морозное копьё",classId:"dragonkin",branchId:"ice_dragon",type:"attack",rarity:"rare",cost:1,description:"Урон 8 · Лёд · Слабость 2",effects:{"damage":8,"damageType":"ice","weak":2}},
  dragonkin_black_dragon_core:{id:"dragonkin_black_dragon_core",name:"Укус пустоты",classId:"dragonkin",branchId:"black_dragon",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 9 · Тёмный урон · Слабость 2",effects:{"damage":9,"damageType":"dark","weak":2}},
  dragonkin_black_dragon_utility:{id:"dragonkin_black_dragon_utility",name:"Поглощение души",classId:"dragonkin",branchId:"black_dragon",type:"attack",rarity:"rare",cost:1,description:"Урон 7 · Тёмный урон · Лечение 5",effects:{"damage":7,"damageType":"dark","heal":5}},
  destroyer_fists_core:{id:"destroyer_fists_core",name:"Шквал ударов",classId:"destroyer",branchId:"fists",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 3 · Удары 3",effects:{"damage":3,"hits":3}},
  destroyer_fists_utility:{id:"destroyer_fists_utility",name:"Стойка бойца",classId:"destroyer",branchId:"fists",type:"attack",rarity:"rare",cost:1,description:"Броня 8 · Усиление 1",effects:{"block":8,"fury":1}},
  destroyer_greatsword_core:{id:"destroyer_greatsword_core",name:"Широкий размах",classId:"destroyer",branchId:"greatsword",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон всем 9",effects:{"damageAll":9}},
  destroyer_greatsword_utility:{id:"destroyer_greatsword_utility",name:"Раскол брони",classId:"destroyer",branchId:"greatsword",type:"attack",rarity:"rare",cost:1,description:"Урон 16 · Игнорирует броню",effects:{"damage":16,"ignoreArmor":true}},
  destroyer_wand_shield_core:{id:"destroyer_wand_shield_core",name:"Щит арканиста",classId:"destroyer",branchId:"wand_shield",starter:true,type:"skill",rarity:"common",cost:1,description:"Броня 10 · Сила магии 2",effects:{"block":10,"spellPower":2}},
  destroyer_wand_shield_utility:{id:"destroyer_wand_shield_utility",name:"Ответный разряд",classId:"destroyer",branchId:"wand_shield",type:"attack",rarity:"rare",cost:1,description:"Урон 8 · Слабость 1 · Следующая атака 5",effects:{"damage":8,"weak":1,"nextAttackDamage":5}},
  elemental_darkness_core:{id:"elemental_darkness_core",name:"Теневое клеймо",classId:"elemental",branchId:"darkness",starter:true,type:"skill",rarity:"common",cost:1,description:"Слабость 2 · Уязвимость 2",effects:{"weak":2,"vulnerable":2}},
  elemental_darkness_utility:{id:"elemental_darkness_utility",name:"Пожиратель света",classId:"elemental",branchId:"darkness",type:"attack",rarity:"rare",cost:1,description:"Урон за яд 1 · Урон за кровотечение 1",effects:{"damagePerPoison":1,"damagePerBleed":1}},
  elemental_water_core:{id:"elemental_water_core",name:"Стремнина",classId:"elemental",branchId:"water",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 7 · Добор 1",effects:{"damage":7,"draw":1}},
  elemental_water_utility:{id:"elemental_water_utility",name:"Целительный прилив",classId:"elemental",branchId:"water",type:"attack",rarity:"rare",cost:1,description:"Урон 5 · Броня 7 · Лечение 5 · Слабость 1",effects:{"damage":5,"block":7,"heal":5,"weak":1}},
  elemental_earth_core:{id:"elemental_earth_core",name:"Каменный осколок",classId:"elemental",branchId:"earth",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 8 · Слабость 1",effects:{"damage":8,"weak":1}},
  elemental_earth_utility:{id:"elemental_earth_utility",name:"Земляная стена",classId:"elemental",branchId:"earth",type:"attack",rarity:"rare",cost:1,description:"Броня 12 · Слабость 1",effects:{"block":12,"weak":1}},
  duelist_dual_swords_core:{id:"duelist_dual_swords_core",name:"Парный выпад",classId:"duelist",branchId:"dual_swords",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 4 · Удары 2",effects:{"damage":4,"hits":2}},
  duelist_dual_swords_utility:{id:"duelist_dual_swords_utility",name:"Смертельный выпад",classId:"duelist",branchId:"dual_swords",type:"attack",rarity:"rare",cost:1,finisher:true,description:"Урон 3 · Удары 3 · Тратит 3 заряда для тройного урона",effects:{"damage":3,"hits":3,"bleed":2,"finisher":true}},
  duelist_sword_shield_core:{id:"duelist_sword_shield_core",name:"Удар щитом",classId:"duelist",branchId:"sword_shield",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 7 · Броня 5",effects:{"damage":7,"block":5}},
  duelist_sword_shield_utility:{id:"duelist_sword_shield_utility",name:"Рипостный заслон",classId:"duelist",branchId:"sword_shield",type:"attack",rarity:"rare",cost:1,description:"Броня 10 · Следующая атака 5 · Уязвимость 1",effects:{"block":10,"nextAttackDamage":5,"vulnerable":1}},
  duelist_rapier_core:{id:"duelist_rapier_core",name:"Точный укол",classId:"duelist",branchId:"rapier",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 10 · Игнорирует броню",effects:{"damage":10,"ignoreArmor":true}},
  duelist_rapier_utility:{id:"duelist_rapier_utility",name:"Отводящий выпад",classId:"duelist",branchId:"rapier",type:"attack",rarity:"rare",cost:1,description:"Броня 8 · Слабость 2",effects:{"block":8,"weak":2}},
  shaman_spirits_core:{id:"shaman_spirits_core",name:"Удар предков",classId:"shaman",branchId:"spirits",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 7 · Яд 2",effects:{"damage":7,"poison":2}},
  shaman_spirits_utility:{id:"shaman_spirits_utility",name:"Духовный покров",classId:"shaman",branchId:"spirits",type:"attack",rarity:"rare",cost:1,description:"Броня 7 · Лечение 4",effects:{"block":7,"heal":4}},
  shaman_dark_gods_core:{id:"shaman_dark_gods_core",name:"Глас бездны",classId:"shaman",branchId:"dark_gods",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 10 · Тёмный урон · Слабость 1",effects:{"damage":10,"damageType":"dark","weak":1}},
  shaman_dark_gods_utility:{id:"shaman_dark_gods_utility",name:"Жертвенный обряд",classId:"shaman",branchId:"dark_gods",type:"attack",rarity:"rare",cost:1,description:"Урон всем 6 · Уязвимость 1",effects:{"damageAll":6,"vulnerable":1}},
  shaman_nature_core:{id:"shaman_nature_core",name:"Ядовитые корни",classId:"shaman",branchId:"nature",starter:true,type:"skill",rarity:"common",cost:1,description:"Урон 7 · Яд 2 · Слабость 1",effects:{"damage":7,"poison":2,"weak":1}},
  shaman_nature_utility:{id:"shaman_nature_utility",name:"Живой тотем",classId:"shaman",branchId:"nature",type:"attack",rarity:"rare",cost:1,description:"Лечение 7 · Броня 6",effects:{"heal":7,"block":6}}
 });
 const CARD_DATABASE=Object.freeze({...CARD_DATABASE_BASE,...(window.TowerboundCardExpansion?.cards||{}),...(window.TowerboundBattleModCards?.cards||{}),...(window.TowerboundDeckSynergy?.SIGNATURE_CARDS||{})})
 const ART_MAPPING=Object.freeze({"strike":"strike.png","defend":"defend.png","dash":"dash.png","precise_shot":"precise_shot.png","iron_skin":"iron_skin.png","backstab":"backstab.png","heavy_blow":"heavy_blow.png","focus":"focus.png","ghost_step":"ghost_step.png","x_barrage":"x_barrage.png","vengeance_x":"vengeance_x.png","dagger":"dagger.png","summon_daggers":"summon_daggers.png","inspiration":"inspiration.png","rampage":"rampage.png","gear_sword_cleave":"gear_sword_cleave.png","gear_staff_bolt":"gear_staff_bolt.png","gear_iron_wall":"gear_iron_wall.png","gear_evasion":"gear_evasion.png","gear_power_surge":"gear_power_surge.png","curse_wound":"curse_wound.png","curse_doubt":"curse_doubt.png","status_slime":"status_slime.png","assassin_poison_blade":"assassin_poison_blade.png","assassin_bleed":"assassin_bleed.png","assassin_shadow":"assassin_shadow.png","assassin_bleed_edge":"assassin_bleed_edge.png","assassin_bleed_mastery":"assassin_bleed_mastery.png","assassin_poison_edge":"assassin_poison_edge.png","assassin_poison_mastery":"assassin_poison_mastery.png","assassin_execution_edge":"assassin_execution_edge.png","assassin_execution_mastery":"assassin_execution_mastery.png","assassin_bleed_core":"assassin_bleed_core.png","assassin_bleed_utility":"assassin_bleed_utility.png","assassin_poison_core":"assassin_poison_core.png","assassin_poison_utility":"assassin_poison_utility.png","assassin_execution_core":"assassin_execution_core.png","assassin_execution_utility":"assassin_execution_utility.png","destroyer_crush":"destroyer_crush.png","destroyer_warcry":"destroyer_warcry.png","destroyer_fists_edge":"destroyer_fists_edge.png","destroyer_fists_mastery":"destroyer_fists_mastery.png","destroyer_greatsword_edge":"destroyer_greatsword_edge.png","destroyer_greatsword_mastery":"destroyer_greatsword_mastery.png","destroyer_wand_shield_edge":"destroyer_wand_shield_edge.png","destroyer_wand_shield_mastery":"destroyer_wand_shield_mastery.png","destroyer_fists_core":"destroyer_fists_core.png","destroyer_fists_utility":"destroyer_fists_utility.png","destroyer_greatsword_core":"destroyer_greatsword_core.png","destroyer_greatsword_utility":"destroyer_greatsword_utility.png","destroyer_wand_shield_core":"destroyer_wand_shield_core.png","destroyer_wand_shield_utility":"destroyer_wand_shield_utility.png","bishop_prayer":"bishop_prayer.png","bishop_divine_shield":"bishop_divine_shield.png","bishop_smite":"bishop_smite.png","bishop_exorcism_edge":"bishop_exorcism_edge.png","bishop_exorcism_mastery":"bishop_exorcism_mastery.png","bishop_healing_edge":"bishop_healing_edge.png","bishop_healing_mastery":"bishop_healing_mastery.png","bishop_buffs_edge":"bishop_buffs_edge.png","bishop_buffs_mastery":"bishop_buffs_mastery.png","bishop_exorcism_core":"bishop_exorcism_core.png","bishop_exorcism_utility":"bishop_exorcism_utility.png","bishop_healing_core":"bishop_healing_core.png","bishop_healing_utility":"bishop_healing_utility.png","bishop_buffs_core":"bishop_buffs_core.png","bishop_buffs_utility":"bishop_buffs_utility.png","dragonkin_flame":"dragonkin_flame.png","dragonkin_frost":"dragonkin_frost.png","dragonkin_meteor":"dragonkin_meteor.png","dragonkin_fire_dragon_edge":"dragonkin_fire_dragon_edge.png","dragonkin_fire_dragon_mastery":"dragonkin_fire_dragon_mastery.png","dragonkin_ice_dragon_edge":"dragonkin_ice_dragon_edge.png","dragonkin_ice_dragon_mastery":"dragonkin_ice_dragon_mastery.png","dragonkin_black_dragon_edge":"dragonkin_black_dragon_edge.png","dragonkin_black_dragon_mastery":"dragonkin_black_dragon_mastery.png","dragonkin_fire_dragon_core":"dragonkin_fire_dragon_core.png","dragonkin_fire_dragon_utility":"dragonkin_fire_dragon_utility.png","dragonkin_ice_dragon_core":"dragonkin_ice_dragon_core.png","dragonkin_ice_dragon_utility":"dragonkin_ice_dragon_utility.png","dragonkin_black_dragon_core":"dragonkin_black_dragon_core.png","dragonkin_black_dragon_utility":"dragonkin_black_dragon_utility.png","elemental_chain":"elemental_chain.png","elemental_storm":"elemental_storm.png","elemental_meditation":"elemental_meditation.png","elemental_darkness_edge":"elemental_darkness_edge.png","elemental_darkness_mastery":"elemental_darkness_mastery.png","elemental_water_edge":"elemental_water_edge.png","elemental_water_mastery":"elemental_water_mastery.png","elemental_earth_edge":"elemental_earth_edge.png","elemental_earth_mastery":"elemental_earth_mastery.png","elemental_darkness_core":"elemental_darkness_core.png","elemental_darkness_utility":"elemental_darkness_utility.png","elemental_water_core":"elemental_water_core.png","elemental_water_utility":"elemental_water_utility.png","elemental_earth_core":"elemental_earth_core.png","elemental_earth_utility":"elemental_earth_utility.png","duelist_parry":"duelist_parry.png","duelist_riposte":"duelist_riposte.png","duelist_dual_swords_edge":"duelist_dual_swords_edge.png","duelist_dual_swords_mastery":"duelist_dual_swords_mastery.png","duelist_sword_shield_edge":"duelist_sword_shield_edge.png","duelist_sword_shield_mastery":"duelist_sword_shield_mastery.png","duelist_rapier_edge":"duelist_rapier_edge.png","duelist_rapier_mastery":"duelist_rapier_mastery.png","duelist_dual_swords_core":"duelist_dual_swords_core.png","duelist_dual_swords_utility":"duelist_dual_swords_utility.png","duelist_sword_shield_core":"duelist_sword_shield_core.png","duelist_sword_shield_utility":"duelist_sword_shield_utility.png","duelist_rapier_core":"duelist_rapier_core.png","duelist_rapier_utility":"duelist_rapier_utility.png","shaman_totem":"shaman_totem.png","shaman_spirit":"shaman_spirit.png","shaman_nature":"shaman_nature.png","shaman_spirits_edge":"shaman_spirits_edge.png","shaman_spirits_mastery":"shaman_spirits_mastery.png","shaman_dark_gods_edge":"shaman_dark_gods_edge.png","shaman_dark_gods_mastery":"shaman_dark_gods_mastery.png","shaman_nature_edge":"shaman_nature_edge.png","shaman_nature_mastery":"shaman_nature_mastery.png","shaman_spirits_core":"shaman_spirits_core.png","shaman_spirits_utility":"shaman_spirits_utility.png","shaman_dark_gods_core":"shaman_dark_gods_core.png","shaman_dark_gods_utility":"shaman_dark_gods_utility.png","shaman_nature_core":"shaman_nature_core.png","shaman_nature_utility":"shaman_nature_utility.png"});
 const CARD_ART_ROOT="./assets/cards/";
 Object.values(CARD_DATABASE).forEach(card=>{card.image=card.expansion&&card.image?card.image:CARD_ART_ROOT+(ART_MAPPING[card.id]||"strike.png");});
 const PREMIUM_ATLAS_CARD_ART=Object.freeze({"assassin_execution_core":"card-art-01.jpg","bishop_healing_core":"card-art-02.jpg","dragonkin_fire_dragon_core":"card-art-03.jpg","elemental_water_core":"card-art-04.jpg","destroyer_greatsword_core":"card-art-05.jpg","duelist_rapier_core":"card-art-06.jpg"});
 Object.entries(PREMIUM_ATLAS_CARD_ART).forEach(([id,file])=>{if(CARD_DATABASE[id])CARD_DATABASE[id].image="./art/assets/cards/"+file;});
;

 function cardArtPath(card){
  const id=String(card?.id||""),canonical=CARD_DATABASE[id],candidates=[canonical?.image,ART_MAPPING[id]?CARD_ART_ROOT+ART_MAPPING[id]:null,card?.image];
  for(const candidate of candidates){const image=String(candidate||"").trim();if(image&&!/(^|\/)placeholder(\/|[-_])|placeholder.*\.svg(?:[?#]|$)/i.test(image))return image;}
  return CARD_ART_ROOT+"strike.png";
 }

 function cardClassFor(character){return String(character?.classId||character?.cls||"").toLowerCase();}
 const SPECIALIZATION_REWARD_WEIGHT=2.5;
 function pickWeightedCard(pool,character){if(!pool.length)return null;const branch=String(character?.branch||""),weightOf=card=>(branch&&card.branchId===branch?SPECIALIZATION_REWARD_WEIGHT:1)*(window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.rewardWeight(card,character):1),total=pool.reduce((sum,card)=>sum+weightOf(card),0);let roll=gameRandom()*total;for(const card of pool){roll-=weightOf(card);if(roll<0)return card;}return pool[pool.length-1];}
 function cardUnlockFloor(character){return Math.max(1,Number(character?.progress?.highestEver)||0,Number(character?.progress?.currentStage)||0);}
 function cardIsOpen(card,character){const U=window.TowerboundCardUnlocks;return !U||U.isUnlocked(card,cardUnlockFloor(character));}
 function pickCardForRarity(character,rarity,used){const classId=cardClassFor(character),pool=Object.values(CARD_DATABASE).filter(card=>cardIsOpen(card,character)&&(card.classId==="common"||card.classId===classId)&&(!card.branchId||!!character?.branch&&card.branchId===character.branch)&&card.rarity===rarity&&card.type!=="curse"&&card.type!=="status"&&!card.effects?.unplayable&&!used.has(card.id));return pickWeightedCard(pool,character);}
 function pickRandomCardDefinition(character,used=new Set()){const roll=gameRandom()*100,rarity=roll<70?"common":roll<95?"rare":roll<99.5?"epic":"legendary",order=["common","rare","epic","legendary"],start=order.indexOf(rarity);let d=null;for(let n=0;n<order.length&&!d;n++){const lo=start-n,hi=start+n;if(lo>=0)d=pickCardForRarity(character,order[lo],used);if(!d&&hi<order.length&&hi!==lo)d=pickCardForRarity(character,order[hi],used);}if(!d){const pool=Object.values(CARD_DATABASE).filter(card=>cardIsOpen(card,character)&&(card.classId==="common"||card.classId===cardClassFor(character))&&(!card.branchId||!!character?.branch&&card.branchId===character.branch)&&card.type!=="curse"&&card.type!=="status"&&!card.effects?.unplayable&&!used.has(card.id));d=pickWeightedCard(pool,character);}return d?createCardInstance(d.id):null;}
 function generateCardReward(character){if(!character)return [];const used=new Set(),cards=[],roles=new Set(),roleOf=card=>window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.cardRole(card).id:"utility";for(let i=0;i<3;i++){let card=pickRandomCardDefinition(character,used);if(!card)break;if(roles.has(roleOf(card))){for(let n=0;n<5;n++){const alt=pickRandomCardDefinition(character,new Set([...used,card.id]));if(!alt)break;if(!roles.has(roleOf(alt))){card=alt;break;}}}used.add(card.id);roles.add(roleOf(card));cards.push(card);}return cards;}
 function captureRewardVisual(node){try{return window.TowerboundVisual210Rewards?.capture(node)||null;}catch(_){return null;}}
 function rewardVisual(kind,receipt,data){try{const fx=window.TowerboundVisual210Rewards;if(kind==="chest")fx?.chest(receipt,data);else if(kind==="purchase")fx?.purchased(receipt);else if(kind==="expedition-chest")fx?.expeditionChest?.(receipt,data);else if(kind==="insert"||kind==="merge")fx?.forge(receipt,kind);else fx?.settled?.(receipt,kind);}catch(_){}}
 function showVictoryScreen(data,onContinue){
  document.querySelector(".tb-victory-overlay")?.remove();
  const esc2=value=>String(value??"").replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  const loot=(Array.isArray(data?.loot)?data.loot:[]).filter(Boolean);
  const c=live(),levelNotice=typeof pendingLevelNotices!=="undefined"?pendingLevelNotices.get(c?.id):null;
  if(levelNotice)pendingLevelNotices.delete(c.id);
  const levelHtml=levelNotice?'<p class="tb-victory-level-note"><b>Новый уровень: '+esc2(levelNotice.level)+'</b>'+(levelNotice.points>0?' · +'+esc2(levelNotice.points)+' очк. талантов':'')+(levelNotice.milestones?.length?' · '+esc2(levelNotice.milestones.join(' · ')):'')+'</p>':"";
  const lootHtml=loot.map((item,index)=>{const details=[item.rarity,Number(item.quantity)>1?"×"+Number(item.quantity):"",item.slot,item.itemLevel?"ур. "+item.itemLevel:"",item.type==="equipment"?(item.disposition==="equipped"?"Надето автоматически":item.disposition==="salvaged"?"Разобрано":live()&&!engine.equipmentSlotAvailable(live(),item)?"В рюкзаке · слот с "+engine.equipmentSlotUnlockLevel(item)+" ур.":"В рюкзаке"):""].filter(Boolean).join(" · ");return '<li data-v210-loot-rarity="'+esc2(rarityClass(item.rarity))+'" style="--v210-row:'+index+'"><span class="tb210-loot-art" aria-hidden="true">'+inventoryIconHtml(item,item.type==="equipment"||!!item.stats)+'</span><b>'+esc2(itemDisplayName(item))+'</b><small>'+esc2(details||itemTypeName(item.type))+'</small></li>';}).join("")||'<li class="is-empty">Добычи нет</li>';
  const overlay=document.createElement("div");
  overlay.className="tb-victory-overlay";
  overlay.innerHTML='<section class="tb-victory-modal" role="dialog" aria-modal="true" aria-label="Победа"><div class="tb-victory-eyebrow">'+esc2(data?.eyebrow||"ПОБЕДА")+'</div><h2>'+esc2(data?.title||"Победа")+'</h2>'+(live()?'<img class="tb-victory-hero-art" src="'+esc2(characterArt(live()))+'" alt="">':'')+(data?.relicEcho?'<p class="tb-relic-echo-victory">✧ Получено эхо реликвии · разбор в разделе «Реликвии»</p>':'')+(Array.isArray(data?.routeNotices)?data.routeNotices.map(line=>'<p class="tb-lt-adventure-notice">'+esc2(line)+'</p>').join(''):'')+'<div class="tb-victory-stats"><div data-v210-xp="'+String(Number(data?.xp)>0)+'"><small>ОПЫТ</small><b>+'+(Number(data?.xp)||0)+'</b></div><div><small>СЕРЕБРО</small><b>+'+(Number(data?.silver)||0)+'</b></div></div>'+levelHtml+'<small class="tb-victory-loot-title">ДОБЫЧА</small><ul class="tb-victory-loot">'+lootHtml+'</ul><button type="button" class="tb-victory-continue" data-victory-continue>ПРОДОЛЖИТЬ</button></section>';
  overlay._onContinue=onContinue;
  document.body.appendChild(overlay);try{window.TowerboundAnim?.victory?.();window.TowerboundVisual210CombatCinema?.showBossFinish?.(overlay,data?.bossFinish);}catch(_){}
}
 function showCardRewardScreen(cards){const c=live(),before=c?.pendingCardRewardOffer,offer=ensurePendingCardRewardOffer(c,null,false);if(!offer)return;if(before!==offer)save();const risk=currentRiskReward(c,offer);const existing=document.querySelector(".card-reward-overlay");if(existing?.dataset.rewardOffer===offer.id&&existing.dataset.rewardCharacter===String(c.id))return;existing?.remove();const options=c.pendingCardReward.slice(0,3);if(!options.length)return;const overlay=document.createElement("div");overlay.className="card-reward-overlay";overlay.setAttribute("style","z-index:2147483647!important;");overlay.dataset.rewardCharacter=String(c.id);overlay.dataset.rewardOffer=offer.id;overlay.setAttribute("role","presentation");overlay.innerHTML='<section class="card-reward-modal" role="dialog" aria-modal="true" aria-label="Выбор карты"><h3>Награда за победу · выбери карту</h3><p class="tb-reward-explanation">Одна карта бесплатно добавится в колоду. Можно пропустить и сохранить её размер.</p><div class="card-reward-grid" id="rewardGrid">'+options.map((card,index)=>{const cost=card.costX?"X":Number(card.cost)||0,type=displayCardType(card),rarity=card.rarity||"common";return '<button type="button" class="v2-card '+esc(type)+' rarity-'+esc(rarity)+(card.isUpgraded?' is-upgraded':'')+'" data-card-reward-pick="'+index+'"><span class="card-cost">'+cost+'</span><span class="card-img-wrapper"><img src="'+esc(cardArtPath(card))+'" class="card-image" alt="" loading="eager" onerror="this.onerror=null;this.src=\'./assets/cards/strike.png\'"></span><span class="card-name">'+esc(card.name)+(card.isUpgraded?' <b class="tb-card-upgrade-mark">+</b>':'')+'</span><span class="card-type">'+esc(({attack:"АТАКА",defense:"ЗАЩИТА",skill:"НАВЫК",power:"СИЛА",curse:"ПРОКЛЯТИЕ"})[type]||"НАВЫК")+' · '+esc(cardRarityLabel(card))+'</span>'+(window.TowerboundDeckSynergy?'<span class="tb-card-tags">'+window.TowerboundDeckSynergy.tagsForCard(card).map(id=>{const t=window.TowerboundDeckSynergy.TAGS.find(x=>x.id===id);return t?t.icon+' '+t.label:'';}).filter(Boolean).join(' · ')+'</span>':'')+(window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.roleBadge(card):'')+'<span class="card-desc">'+esc(cardDescriptionWithTraits(card))+'</span></button>';}).join("")+'</div><div class="card-reward-actions"><button type="button" class="card-reward-skip" data-card-reward-skip>ПРОПУСТИТЬ</button>'+(risk?'<details class="tb-risk-preview" open><summary>Что даёт сделка и какова цена?</summary><p><b>'+esc(risk.gift.name)+'</b> · Энергия: '+esc(risk.gift.costX?"X":Number(risk.gift.cost)||0)+'<br>'+esc(risk.gift.description||"")+'</p><p><b>Цена:</b> '+esc(risk.curse.name)+' · '+esc(risk.curse.description||"Нельзя разыграть")+'. Обе карты добавятся в колоду; карты обычной награды не выдаются.</p></details><button type="button" class="card-reward-risk" data-card-reward-risk>ТЁМНАЯ СДЕЛКА · '+esc(risk.gift.name)+' ('+esc(({common:"обычная",rare:"редкая",epic:"эпическая",legendary:"легендарная"})[risk.gift.rarity]||risk.gift.rarity)+') + '+esc(risk.curse.name)+' · нельзя разыграть</button>':'')+'</div></section>';document.body.appendChild(overlay);}
 function showRelicAcquiredScreen(relic,source="RELIC"){
   if(!relic)return;document.querySelector(".tb-relic-acquired-overlay")?.remove();
   const rarity=String(relic.rarity||"ancient").toLowerCase(),classId=String(relic.classId||"").toLowerCase(),activeClassId=String(live()?.classId||"").toLowerCase(),art=relicIconHtml(relic),ownedClassPieces=(live()?.relics||[]).filter(id=>String(engine?.RELICS_DATABASE?.[id]?.classId||"").toLowerCase()===activeClassId).length,awakeningTier=classId&&classId===activeClassId&&ownedClassPieces>=2&&ownedClassPieces<=4?ownedClassPieces:0;
   const overlay=document.createElement("div");overlay.className="tb-relic-acquired-overlay rarity-"+esc(rarity);overlay.setAttribute("role","presentation");
   overlay.innerHTML='<section class="tb-relic-acquired-modal" role="dialog" aria-modal="true" aria-label="Получена реликвия"><div class="tb-relic-acquired-stars" aria-hidden="true">✦　✧　✦</div><span class="tb-eyebrow">'+esc(source)+'</span><div class="tb-relic-acquired-art class-'+esc(classId)+'"><i aria-hidden="true"></i>'+art+'</div><div class="tb-relic-acquired-kicker">НОВАЯ РЕЛИКВИЯ</div><h2>'+esc(relic.name||"Древний артефакт")+'</h2><span class="tb-relic-acquired-rarity">'+esc(String(relic.rarity||"ДРЕВНЯЯ").replace(/_/g," ").toUpperCase())+'</span><p>'+esc(relic.description||"Артефакт добавлен в коллекцию и будет усиливать персонажа.")+'</p><button type="button" data-relic-acquired-close'+(awakeningTier?' data-ancient-awakening="'+awakeningTier+'"':'')+'>ПРИНЯТЬ АРТЕФАКТ</button></section>';
   root.appendChild(overlay);
  }
  function showAncientSetAwakeningScreen(tier,classId){
   const tierNumber=Math.max(2,Math.min(4,Number(tier)||2));
   const classNames={assassin:"Безмолвной Охоты",bishop:"Первого Света",dragonkin:"Древнего Дракона",destroyer:"Прародителя",elemental:"Семи Истоков",duelist:"Последнего Выпада",shaman:"Корней Мира"};
   const classEffects={assassin:"Первая атакующая карта наносит двойной урон",bishop:"В начале боя дополнительно восстанавливается 8 здоровья",dragonkin:"В начале боя дополнительно появляется 8 брони",destroyer:"Атакующие карты получают ещё +2 урона",elemental:"Сила магических карт увеличивается ещё на 2",duelist:"Защитные карты дают ещё +2 брони",shaman:"В начале боя все враги получают ещё 1 слабость"};
   const stages={2:{title:"ПЕРВЫЙ РЕЗОНАНС",name:"Печать пробуждена",effect:"+1 карта в начале каждого боя"},3:{title:"ВТОРОЙ РЕЗОНАНС",name:"Сила Ордена крепнет",effect:"+6 брони в начале каждого боя"},4:{title:"ПОЛНОЕ ПРОБУЖДЕНИЕ",name:"Орден "+(classNames[classId]||"Древней Башни"),effect:classEffects[classId]||"Пробуждается истинная сила древнего комплекта"}};
   const stage=stages[tierNumber],overlay=document.createElement("div");
   overlay.className="tb-ancient-awakening-overlay tier-"+tierNumber+" class-"+esc(classId||"unknown");
   overlay.setAttribute("role","presentation");
   overlay.innerHTML='<section class="tb-ancient-awakening-modal" role="dialog" aria-modal="true" aria-label="'+esc(stage.title)+'"><div class="tb-ancient-awakening-runes" aria-hidden="true">✧　✦　✧　✦　✧</div><div class="tb-ancient-awakening-core" aria-hidden="true"><i></i><b>✦</b><span></span></div><span class="tb-ancient-awakening-kicker">ДРЕВНИЕ РЕЛИКВИИ · '+tierNumber+'/4</span><h2>'+esc(stage.title)+'</h2><strong class="tb-ancient-awakening-name">'+esc(stage.name)+'</strong><div class="tb-ancient-awakening-effect">'+esc(stage.effect)+'</div><p>'+(tierNumber===4?"Все четыре реликвии соединились. Истинная сила комплекта теперь с тобой.":"Новая ступень силы активирована. Собирай комплект дальше.")+'</p><div class="tb-ancient-awakening-progress" aria-label="'+tierNumber+' из 4 реликвий">'+[1,2,3,4].map(n=>'<i class="'+(n<=tierNumber?'is-lit':'')+'"></i>').join("")+'</div><button type="button" data-ancient-awakening-close>ПРОДОЛЖИТЬ</button></section>';
   root.appendChild(overlay);
  }
  function showPendingBossRelicOffer(c=live()){
   if(!c||live()?.id!==c.id||trainingSession||guildRaid||dailyBossSession||towerFloorSession||!c.run?.pendingRelicChoices?.length)return false;
   const before=c.run.pendingRelicOffer?.id,offer=engine.getBossRelicOffer(c.id);if(!offer)return false;
   if(before!==offer.id)save();
   showRelicRewardScreen(offer.available,offer,c);return true;
  }
  function showRelicRewardScreen(relicIds,offer=null,c=null){
   const existing=document.querySelector(".tb-relic-reward-overlay");
   if(existing&&offer&&existing.dataset.rewardOffer===offer.id&&existing._rewardHero===c)return;
   existing?.remove();
   const db=engine?.RELICS_DATABASE||{},options=(Array.isArray(relicIds)?relicIds:[]).map(id=>db[id]).filter(Boolean);
   if(!offer&&!options.length)return;
   const overlay=document.createElement("div");overlay.className="tb-relic-reward-overlay";overlay.setAttribute("role","presentation");
   if(offer){overlay.dataset.rewardCharacter=String(c.id);overlay.dataset.rewardOffer=offer.id;overlay._rewardHero=c;}
   const stage=offer?.stage?' · ЭТАЖ '+offer.stage:'',available=options.length?'<div class="tb-relic-reward-grid">'+options.map(relic=>'<button type="button" class="tb-relic-reward-card" '+(offer?'data-relic-reward-pick="'+esc(relic.id)+'"':'disabled')+'><span>'+relicIconHtml(relic)+'</span><b>'+esc(relic.name)+'</b><small>'+esc(relic.description)+'</small><strong>ВЫБРАТЬ</strong></button>').join("")+'</div>':'<p>Все предложенные реликвии уже получены или не подходят текущей специализации. Другие награды босса сохранены.</p><button type="button" class="tb-primary" data-relic-reward-dismiss>ПРОДОЛЖИТЬ</button>';
   overlay.innerHTML='<section class="tb-relic-reward-modal" role="dialog" aria-modal="true" aria-label="Выбор реликвии"><span class="tb-eyebrow">ГАРАНТИРОВАННЫЙ ВЫБОР'+stage+'</span><h2>Выбери одну реликвию</h2><p>Одна реликвия на выбор, без расходования серебра. Остальная добыча босса уже сохранена.</p>'+available+'</section>';
   document.body.appendChild(overlay);
  }
 function unlockedCardIds(){const account=engine?.state?.account;if(!account)return[];if(!Array.isArray(account.unlockedCards))account.unlockedCards=[];["strike","defend","dash"].forEach(id=>{if(CARD_DATABASE[id]&&!account.unlockedCards.includes(id))account.unlockedCards.push(id);});(engine?.state?.characters||[]).forEach(character=>{if(!Array.isArray(character.unlockedCards))character.unlockedCards=[];character.unlockedCards.forEach(id=>{if(CARD_DATABASE[id]&&!account.unlockedCards.includes(id))account.unlockedCards.push(id);});});return account.unlockedCards;}
 function noteCardDiscovery(character,cardId,source,kind="obtained",floor=null,instanceId=null){
  if(!character||trainingSession||guildRaid||dailyBossSession||towerFloorSession||character.run?.stage?.autoReplay)return false;
  return engine?.recordCardDiscovery?.(character.id,cardId,{kind,source,floor,instanceId})||false;
 }
 function noteRelicDiscovery(character,relicId,source,floor=null){
  if(!character||trainingSession||guildRaid||dailyBossSession||towerFloorSession||character.run?.stage?.autoReplay)return false;
  return engine?.recordRelicDiscovery?.(character.id,relicId,{source,floor})||false;
 }
 function noteSelectedDeckDiscoveries(character,floor){
  if(!character||trainingSession||guildRaid||dailyBossSession||towerFloorSession||character.run?.stage?.autoReplay)return;
  const ids=new Set(Array.isArray(character.run?.deckCardIds)?character.run.deckCardIds:[]);
  for(const card of [...(character.deck||[]),...(character.hand||[]),...(character.discard||[]),...(character.exhaustPile||[])])if(ids.has(card?.id))noteCardDiscovery(character,card.id,"starter_deck","obtained",floor,card.instanceId);
 }
 function unlockCardPermanently(cardId){if(!CARD_DATABASE[cardId])return false;const unlocked=unlockedCardIds();if(!unlocked.includes(cardId))unlocked.push(cardId);return true;}
function grantBossDeckProgress(c,stage){if(!c||Number(stage)%10!==0)return;const list=window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.signatureForClass(c.classId,c.branch):[];const locked=list.find(card=>!unlockedCardIds().includes(card.id));if(locked){unlockCardPermanently(locked.id);noteCardDiscovery(c,locked.id,"boss_access","accessed",stage);c.progress.lastSignatureUnlock=locked.id;notify("Сигнатурная карта открыта: "+locked.name);}const current=Math.max(1,Number(c.progress?.doctrinesUnlocked)||1);c.progress.doctrinesUnlocked=Math.min(3,current+1);}
 function renderStarterDeckModal(){
  const c=live();if(!c)return;
  document.querySelector(".tb-starter-deck-overlay")?.remove();
  const unlocked=new Set(unlockedCardIds()),rarityOrder={common:0,rare:1,epic:2,legendary:3};
  const available=Object.values(CARD_DATABASE).filter(card=>unlocked.has(card.id)&&!["strike","defend","dash"].includes(card.id)&&card.type!=="curse"&&!card.effects?.unplayable).sort((a,b)=>(rarityOrder[a.rarity]??0)-(rarityOrder[b.rarity]??0)||a.name.localeCompare(b.name,"ru"));
  const options=available.length?available.map(card=>{
   const selected=starterDeckSelection.includes(card.id),disabled=starterDeckSelection.length>=3&&!selected;
   const cost=card.costX?"X":Number(card.cost)||0,type=card.type||"skill";
   return '<button type="button" class="tb-starter-card-choice '+(selected?"is-selected":"")+'" data-starter-card="'+esc(card.id)+'" aria-pressed="'+selected+'" '+(disabled?"disabled":"")+'><span class="tb-starter-choice-cost">'+cost+'</span><b>'+esc(card.name)+'</b><small>'+esc(({attack:"АТАКА",defense:"ЗАЩИТА",skill:"НАВЫК",power:"СИЛА"})[type]||"НАВЫК")+' · '+esc(String(card.rarity||"common").toUpperCase())+'</small><span>'+esc(card.description||"")+'</span></button>';
  }).join(""):'<p class="tb-starter-empty">Базовая колода уже готова. Можно сразу начать забег; новые карты появятся в наградах после боя.</p>';
  const doctrineList=window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.doctrines(c.classId,CARD_DATABASE):[];const doctrineUnlocked=Math.max(1,Math.min(3,Number(c.progress?.doctrinesUnlocked)||1));const doctrineMarkup=doctrineList.length?'<div class="tb-starter-doctrine-head"><b>ДОКТРИНА ЗАБЕГА</b><small>Открыто '+Math.min(doctrineUnlocked,doctrineList.length)+' из '+doctrineList.length+'</small></div><div class="tb-starter-doctrine-grid">'+doctrineList.map((doc,index)=>{const locked=index>=doctrineUnlocked;return '<button type="button" class="tb-starter-doctrine-choice '+(locked?'is-locked ':'')+(starterDoctrineSelection===doc.id?'is-selected':'')+'" '+(locked?'disabled ':'data-starter-doctrine="'+esc(doc.id)+'" ')+'aria-pressed="'+(starterDoctrineSelection===doc.id)+'"><b>'+esc(doc.name)+'</b><small>'+(locked?'Откроется за победу над боссом':esc(doc.description))+'</small></button>';}).join("")+'</div>':'';const overlay=document.createElement("div");overlay.className="tb-starter-deck-overlay";overlay.setAttribute("role","presentation");
  overlay.innerHTML='<section class="tb-starter-deck-modal" role="dialog" aria-modal="true" aria-label="Сбор колоды"><div class="tb-eyebrow">ПОДГОТОВКА К ЗАБЕГУ</div><h2>Сбор колоды</h2><p class="tb-starter-intro">Базовые карты войдут в колоду автоматически. Добавь до трёх карт из своей постоянной коллекции.</p>'+doctrineMarkup+'<div class="tb-starter-base-grid"><article><b>Удар ×5</b><small>1 энергия · 6 урона</small></article><article><b>Защита ×4</b><small>1 энергия · 5 брони</small></article><article><b>Рывок ×1</b><small>0 энергии · 3 брони и добор</small></article></div><div class="tb-starter-choice-head"><b>ОТКРЫТЫЕ КАРТЫ</b><strong>'+starterDeckSelection.length+' / 3</strong></div><div class="tb-starter-choice-grid">'+options+'</div><div class="tb-starter-deck-actions"><button type="button" data-starter-deck-cancel>ОТМЕНА</button><button type="button" class="tb-primary" data-starter-deck-confirm>'+(starterDeckSelection.length?"НАЧАТЬ ЗАБЕГ":"НАЧАТЬ С БАЗОВОЙ КОЛОДОЙ")+'</button></div></section>';
  root.appendChild(overlay);
 }
 function showStarterDeckModal(){starterDeckSelection=[];starterDoctrineSelection="";renderStarterDeckModal();}
 function prepareStarterDeck(c,cardIds,doctrineId){
  const choices=[...new Set((Array.isArray(cardIds)?cardIds:[]).filter(id=>!["strike","defend","dash"].includes(id)&&unlockedCardIds().includes(id)&&CARD_DATABASE[id]&&CARD_DATABASE[id].type!=="curse"&&!CARD_DATABASE[id].effects?.unplayable))].slice(0,3);
  c.run.starterCardChoices=choices;c.run.runDoctrine=doctrineId||"";
  c.deck=makeStarterDeck(c.classId,choices,doctrineId||"");c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;
  c.energy=Math.max(1,Math.min(6,Number(c.energy)||3));c.currentEnergy=c.energy;
 }
 function confirmStarterDeck(){
  const c=live();if(!c)return;
  prepareStarterDeck(c,starterDeckSelection,starterDoctrineSelection);
  document.querySelector(".tb-starter-deck-overlay")?.remove();
  starterDeckSelection=[];save();if(pendingSkipStage){selectedStage=pendingSkipStage;showExpeditionMap();}else showExpeditionMap();starterDoctrineSelection="";
 }
  function skipCardReward(){document.querySelector(".card-reward-overlay")?.remove();const c=live();if(c){c.pendingCardReward=null;c.pendingCardRewardOffer=null;save();}render();}

 function displayCardType(card,effects=cardEffects(card)){
  if(["curse","status"].includes(card?.type))return card.type;
  if(isAttackCard(card,effects)||Number(effects?.damagePerCardPlayed)>0)return "attack";
  if(Number(effects?.block)>0||Number(effects?.shield)>0)return "defense";
  return card?.type==="power"?"power":"skill";
 }
 function cardRarityLabel(card){return({common:"Обычная",uncommon:"Необычная",rare:"Редкая",epic:"Эпическая",legendary:"Легендарная",godlike:"Богоподобная",ancient:"Древняя"})[String(card?.rarity||"common").toLowerCase()]||"Обычная";}
 function cardDescriptionWithTraits(card,description=card?.description||""){
  const parts=String(description||"").split(/\s*·\s*/).filter(Boolean),traits=[["Истощение",card?.exhaust||card?.isUpgraded&&card?.upgradedExhaust],["Сохранение",card?.retain],["Эфемерная",card?.ethereal],["Врождённая",card?.innate]];
  for(const [label,enabled] of traits){let seen=false;for(let i=0;i<parts.length;i++){if(parts[i].trim().toLowerCase()===label.toLowerCase()){if(seen){parts.splice(i,1);i--;}else seen=true;}}if(enabled&&!seen&&!parts.some(text=>text.toLowerCase().includes(label.toLowerCase())))parts.push(label);}
  return parts.join(" · ");
 }
 function cardDefinition(id){return CARD_DATABASE[id]||null;}
 function createCardInstance(id){const d=cardDefinition(id);return d?{...d,effects:{...d.effects},isUpgraded:false,...(Number.isFinite(Number(d.magicNumber))?{magicNumber:Number(d.magicNumber)}:{}),instanceId:id+"-"+gameRandom().toString(36).slice(2)}:null;}
 function inferredEquipmentCardId(item,character){
  if(item?.cardId&&CARD_DATABASE[item.cardId])return item.cardId;
  const slot=Number.isInteger(item?.slot)?(["weapon","chest","head","legs","hands","accessory"][item.slot]||""):String(item?.slot||"");
  const label=[item?.name,item?.weaponType,item?.armorType].filter(Boolean).join(" ").toLowerCase();
  if(slot==="weapon")return item?.weaponType==="staff"||/посох|жезл|staff|wand/.test(label)||Number(item?.stats?.spellPower)>0||(!item?.weaponType&&["bishop","elemental","shaman"].includes(character?.classId))?"gear_staff_bolt":"gear_sword_cleave";
  if(["chest","head","legs","hands"].includes(slot))return item?.armorType==="mantle"||/мантия|robe|mantle|одеяни/.test(label)||(!item?.armorType&&["bishop","dragonkin","elemental","shaman"].includes(character?.classId))?"gear_evasion":"gear_iron_wall";
  if(slot==="accessory")return "gear_power_surge";
  return null;
 }
 function syncEquipmentCards(character){
  if(!character)return{added:0,removed:0};
  ensureCardDeck(character);
  const piles=["deck","hand","discard","exhaustPile"],equipped=(character.gear||[]).filter(item=>item&&item.type!=="cosmetic"),byId=new Map();
  for(const item of equipped){item.cardId=item.cardId||inferredEquipmentCardId(item,character);if(item.cardId&&CARD_DATABASE[item.cardId])byId.set(String(item.id),item);}
  let removed=0,added=0;
  for(const pile of piles){
   const before=character[pile].length;
   character[pile]=character[pile].filter(card=>{
    if(card?.sourceType!=="equipment")return true;
    const item=byId.get(String(card.sourceItemId));
    return !!item&&card.id===item.cardId;
   });
   removed+=before-character[pile].length;
  }
  for(const item of equipped){
   if(!item.cardId||!CARD_DATABASE[item.cardId])continue;
   const exists=piles.some(pile=>character[pile].some(card=>card?.sourceType==="equipment"&&String(card.sourceItemId)===String(item.id)&&card.id===item.cardId));
   if(exists)continue;
   const card=createCardInstance(item.cardId);
   if(!card)continue;
   card.sourceType="equipment";card.sourceItemId=item.id;character.deck.push(card);added++;
  }
  return{added,removed};
 }
 function upgradeCardInstance(card){if(!card||card.isUpgraded)return false;card.isUpgraded=true;card.effects={...(card.upgradedEffects||card.effects)};if(card.upgradedDescription)card.description=card.upgradedDescription;if(card.upgradedExhaust)card.exhaust=true;return true;}
 function addCardToDeck(c,id){if(!c)return false;ensureCardDeck(c);const card=createCardInstance(id);if(!card)return false;c.deck.push(card);return true;}

 function grantSpecializationCards(character,branchId){
  if(!character)return 0;
  if(!Array.isArray(character.unlockedCards))character.unlockedCards=[];
  const definitions=Object.values(CARD_DATABASE).filter(card=>card.classId===character.classId&&card.branchId===branchId);
  let added=0;
  for(const definition of definitions)if(!character.unlockedCards.includes(definition.id))character.unlockedCards.push(definition.id);
  for(const definition of definitions.filter(card=>card.starter).slice(0,2))if(![...character.deck,...character.hand,...character.discard,...character.exhaustPile].some(card=>card.id===definition.id)&&addCardToDeck(character,definition.id)){added++;noteCardDiscovery(character,definition.id,"specialization_starter","obtained",null,character.deck[character.deck.length-1]?.instanceId);}
  return added;
 }
 function upgradeCardInDeck(c,instanceId){if(!c)return false;ensureCardDeck(c);const card=[...c.deck,...c.hand,...c.discard,...c.exhaustPile].find(item=>item.instanceId===instanceId);return upgradeCardInstance(card);}
 function collectDeckCards(character){
  if(!character)return[];
  ensureCardDeck(character);
  const piles=["deck","hand","discard","exhaustPile"],seen=new Set(),entries=[];
  for(const pile of piles)(character[pile]||[]).forEach((card,index)=>{
   if(!card)return;
   const key=String(card.instanceId||card.id||pile+"-"+index);
   if(seen.has(key))return;
   seen.add(key);entries.push({card,pile,key});
  });
  return entries;
 }
 function canRemoveRunCard(c,entry){
  if(!c||!entry?.card||entry.card.sourceType==="equipment"||isBattleTemporaryCard(entry.card))return false;
  const cards=collectDeckCards(c).map(row=>row.card).filter(card=>card.sourceType!=="equipment"&&!isBattleTemporaryCard(card));
  if(!cards.includes(entry.card))return false;
  if(["curse","status"].includes(entry.card.type))return true;
  const playable=cards.filter(card=>!["curse","status"].includes(card.type)&&!card.effects?.unplayable);
  if(playable.length<=DECK_MAX)return false;
  const required=(Array.isArray(c.run?.deckCardIds)?c.run.deckCardIds:[...defaultDeckIds(c.classId).slice(0,10),...(c.run?.starterCardChoices||[])]).filter(id=>id===entry.card.id).length;
  return playable.filter(card=>card.id===entry.card.id).length>required;
 }
 function removeRunCard(c,entry){
  if(!canRemoveRunCard(c,entry))return false;
  const pile=c[entry.pile],index=pile?.findIndex(card=>card===entry.card)??-1;if(index<0)return false;pile.splice(index,1);return true;
 }
 function campCardUpgrade(card){
  const definition=CARD_DATABASE[card?.id]||{},baseEffects=card?.effects||definition.effects||{};
  const configured=card?.upgradedEffects||definition.upgradedEffects;
  const hasConfigured=!!configured&&Object.keys(configured).length>0;
  const effects=hasConfigured?JSON.parse(JSON.stringify(configured)):JSON.parse(JSON.stringify(baseEffects));
  const percentKeys=new Set(["damage","damageAll","damagePerEnergy","damagePerPoison","damagePerBleed","damageMissingHp","block","shield","heal","healPerBleed","bonusDamageIfBlock","nextAttackDamage","spellPower"]);
  const additiveKeys=new Set(["poison","bleed","burn","conditionalBleed","weak","vulnerable","draw","energy","hits","nextCardCostReduction"]);
  const labels={damage:"урона",damageAll:"массового урона",damagePerEnergy:"урона за энергию",damagePerPoison:"урона за заряд яда",damagePerBleed:"урона за кровотечение",damageMissingHp:"урона за недостающее здоровье",block:"брони",shield:"щита",heal:"лечения",healPerBleed:"лечения за кровотечение",bonusDamageIfBlock:"условного урона",nextAttackDamage:"урона следующей атаки",spellPower:"силы магии",poison:"яда",bleed:"кровотечения",burn:"горения",conditionalBleed:"кровотечения при отравлении",weak:"слабости",vulnerable:"уязвимости",draw:"карты к добору",energy:"энергии",hits:"удара",nextCardCostReduction:"снижения стоимости следующей карты"};
  const changes=[];
  if(!hasConfigured){
   for(const key of Object.keys(effects)){
    const value=Number(effects[key]);if(!Number.isFinite(value)||value<=0)continue;
    let next=value;
    if(percentKeys.has(key))next=key==="fury"?Number((value*1.25).toFixed(2)):Math.max(value+1,Math.ceil(value*1.25));
    else if(additiveKeys.has(key))next=value+1;
    else if(key==="fury")next=Number((value*1.25).toFixed(2));
    if(next>value){effects[key]=next;const delta=Number((next-value).toFixed(2));changes.push({key,delta});}
   }
  }
  const baseGenerated=card?.generateCards||definition.generateCards;
  const configuredGenerated=card?.upgradedGenerateCards||definition.upgradedGenerateCards;
  const generateCards=Array.isArray(configuredGenerated)?JSON.parse(JSON.stringify(configuredGenerated)):Array.isArray(baseGenerated)?JSON.parse(JSON.stringify(baseGenerated)):null;
  if(generateCards&&!Array.isArray(configuredGenerated)){
   for(let i=0;i<generateCards.length;i++){
    const baseCount=Math.max(0,Number(baseGenerated?.[i]?.count)||0);
    if(baseCount>0){generateCards[i].count=baseCount+1;changes.push({key:"generatedCards",delta:1});}
   }
  }
  const changeLabels=changes.map(change=>change.key==="fury"?"+"+Math.round(change.delta*10)+"% к урону":change.key==="generatedCards"?"+1 создаваемая карта":"+"+change.delta+" "+(labels[change.key]||change.key));
  const baseDescription=card?.description||definition.description||card?.name||"Карта";
  const description=card?.upgradedDescription||definition.upgradedDescription||(baseDescription+" · Улучшено"+(changeLabels.length?": "+changeLabels.join(", "):""));
  return{effects,description,generateCards};
 }
 function renderCampStopOverlay(stage,view){
  const c=live();if(!c||!engine.canUseCampStop(c.id,stage)){document.querySelector(".tb-camp-overlay")?.remove();return;}
  campStopStage=Number(stage);document.querySelector(".tb-camp-overlay")?.remove();
  const overlay=document.createElement("div");overlay.className="tb-camp-overlay";overlay.dataset.campStage=String(stage);
  const allCards=collectDeckCards(c),cards=allCards.filter(entry=>!entry.card.isUpgraded&&!["curse","status"].includes(entry.card.type));
  if(view==="remove"){
   const removeMarkup=allCards.filter(entry=>canRemoveRunCard(c,entry)).map(entry=>{const card=entry.card;return '<button type="button" class="tb-camp-upgrade-card v2-card '+esc(card.type||"skill")+' rarity-'+esc(card.rarity||"common")+'" data-camp-remove="'+esc(entry.key)+'"><img class="tb-camp-card-art" src="'+esc(cardArtPath(card))+'" loading="lazy" decoding="async" alt=""><span class="card-cost">'+((card.isXCost||card.costX)?"X":Number(card.cost)||0)+'</span><b class="card-name">'+esc(card.name||card.id)+'</b><small class="card-desc">'+esc(card.description||"")+'</small><span class="tb-camp-card-source">'+esc(({deck:"Колода",hand:"Рука",discard:"Сброс",exhaustPile:"Истощение"})[entry.pile]||"Колода")+'</span></button>';}).join("");
   overlay.innerHTML='<section class="tb-camp-modal tb-camp-forge" role="dialog" aria-modal="true" aria-label="Удаление карты"><div class="tb-camp-eyebrow">ПРИВАЛ · ЭТАП '+stage+'</div><h2>Удалить карту</h2><p>Убери лишнюю карту или проклятие из этого забега. Базовые 15 и экипировка защищены. Стоимость: 50 серебра · У тебя: '+Math.max(0,Number(c.silver)||0)+'</p><div class="tb-camp-card-grid">'+(removeMarkup||'<p class="tb-camp-empty">В колоде нет карт.</p>')+'</div><div class="tb-camp-actions"><button type="button" data-camp-back>НАЗАД</button><button type="button" data-camp-close>ЗАКРЫТЬ</button></div></section>';
  }else if(view==="forge"){
   const groups=[["attack","АТАКА"],["defense","ЗАЩИТА"],["skill","НАВЫКИ"],["power","СИЛЫ"]];
   const cardsMarkup=groups.map(([type,label])=>{
    const items=cards.filter(entry=>(entry.card.type||"skill")===type);
    return items.length?'<section class="tb-camp-card-group"><h4>'+label+' · '+items.length+'</h4><div class="tb-camp-card-grid">'+items.map(entry=>{
     const card=entry.card,cost=card.costX?"X":Number(card.cost)||0;
     return '<button type="button" class="tb-camp-upgrade-card v2-card '+esc(card.type||"skill")+' rarity-'+esc(card.rarity||"common")+'" data-camp-upgrade="'+esc(entry.key)+'"><img class="tb-camp-card-art" src="'+esc(cardArtPath(card))+'" loading="lazy" decoding="async" alt=""><span class="card-cost">'+cost+'</span><b class="card-name">'+esc(card.name||card.id)+'</b><small class="card-desc">'+esc(card.description||"")+'</small><span class="tb-camp-card-source">'+esc(({deck:"Колода",hand:"Рука",discard:"Сброс",exhaustPile:"Истощение"})[entry.pile]||"Колода")+'</span></button>';
    }).join("")+'</div></section>':'';
   }).join("");
   overlay.innerHTML='<section class="tb-camp-modal tb-camp-forge" role="dialog" aria-modal="true" aria-label="Кузница"><div class="tb-camp-eyebrow">ПРИВАЛ · ЭТАП '+stage+'</div><h2>Кузница карт</h2><p>Выбери одну неулучшенную карту. Её описание и боевые эффекты станут сильнее.</p>'+(cardsMarkup||'<p class="tb-camp-empty">Нет карт, которые можно улучшить. Карты проклятий и статусов не улучшаются.</p>')+'<div class="tb-camp-actions"><button type="button" data-camp-back>НАЗАД</button><button type="button" data-camp-close>ЗАКРЫТЬ</button></div></section>';
  }else{
   overlay.innerHTML='<section class="tb-camp-modal" role="dialog" aria-modal="true" aria-label="Привал"><div class="tb-camp-eyebrow">БЕЗОПАСНОЕ МЕСТО · ЭТАП '+stage+'</div><h2>Привал</h2><p>Перед следующим этапом можно восстановить силы или подготовить одну карту к будущим сражениям.</p><div class="tb-camp-options"><button type="button" class="tb-camp-option" data-camp-rest><span>🔥</span><b>Отдохнуть</b><small>Восстановить 30% максимального здоровья</small></button><button type="button" class="tb-camp-option" data-camp-forge><span>⚒</span><b>Кузница</b><small>Улучшить одну карту в колоде</small></button><button type="button" class="tb-camp-option" data-camp-remove-open><span>🗑</span><b>Удалить карту</b><small>Удалить навсегда · 50 серебра</small></button></div><div class="tb-camp-actions"><button type="button" data-camp-close>ПОЗЖЕ</button></div></section>';
  }
  root.appendChild(overlay);
 }
 function showDeckViewer(){
  const c=live();if(!c)return;
  const entries=collectDeckCards(c),typeLabels={attack:"АТАКА",defense:"ЗАЩИТА",skill:"НАВЫКИ",power:"СИЛЫ",curse:"ПРОКЛЯТИЯ",status:"СТАТУСЫ"},order=["attack","defense","skill","power","curse","status"];
  const groups=order.map(type=>{
   const cards=entries.filter(entry=>(entry.card.type||"skill")===type);if(!cards.length)return"";
   return '<section class="tb-deck-group"><h3>'+typeLabels[type]+' <span>'+cards.length+'</span></h3><div class="tb-deck-grid">'+cards.map(entry=>{
    const card=entry.card,cost=card.costX?"X":Number(card.cost)||0;
    return '<article class="tb-deck-card v2-card '+esc(card.type||"skill")+' rarity-'+esc(card.rarity||"common")+(card.isUpgraded?" is-upgraded":"")+'"><span class="tb-card-art-frame"><img src="'+esc(cardArtPath(card))+'" loading="lazy" decoding="async" alt=""></span><span class="card-cost">'+cost+'</span><b class="card-name">'+esc(card.name||card.id)+(card.isUpgraded?' <i class="tb-card-upgrade-mark">+</i>':"")+'</b>'+(window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.roleBadge(card):'')+'<small class="card-desc">'+esc(card.description||"")+'</small><span class="tb-deck-card-pile">'+esc((({deck:"Добор",hand:"Рука",discard:"Сброс",exhaustPile:"Истощение"})[entry.pile]||"Колода")+(isBattleTemporaryCard(card)?" · до конца боя":card.sourceType==="equipment"?" · снаряжение":["curse","status"].includes(card.type)?" · до очистки":""))+'</span></article>';
   }).join("")+'</div></section>';
  }).join("");
  document.querySelector(".tb-deck-viewer-overlay")?.remove();
  const overlay=document.createElement("div");overlay.className="tb-deck-viewer-overlay";
  overlay.innerHTML='<section class="tb-deck-viewer-modal" role="dialog" aria-modal="true" aria-label="Текущая колода"><header><div><span class="tb-camp-eyebrow">БОЕВАЯ БИБЛИОТЕКА</span><h2>Колода · '+entries.length+' карт</h2><p>Добор '+c.deck.length+' · Рука '+c.hand.length+' · Сброс '+c.discard.length+' · Истощение '+c.exhaustPile.length+'</p></div><button type="button" class="tb-deck-viewer-close" data-deck-viewer-close aria-label="Закрыть">×</button></header>'+(window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.summaryHtml(c):'')+(groups||'<p class="tb-camp-empty">Колода пуста.</p>')+'<footer><button type="button" data-deck-viewer-close>ЗАКРЫТЬ</button></footer></section>';
  document.body.appendChild(overlay);
 }
  function hasBattleMod(card){return !!card&&(!!card.battleUpgraded||Number(card.battleBonus?.damage)>0||Number(card.battleBonus?.block)>0);}
  function clearBattleCardMods(list){for(const card of list||[]){if(!card||typeof card!=="object")continue;delete card.battleBonus;delete card.battleUpgraded;if(Number(card.magicNumberIncrement)>0)card.magicNumber=0;}}
  function cardEffects(card){const source=(card?.isUpgraded||card?.battleUpgraded)?(card.upgradedEffects||card.effects||{}):(card.effects||{}),effects={...source};if(card?.battleBonus){if(Number(effects.damage)>0&&Number(card.battleBonus.damage)>0)effects.damage=Number(effects.damage)+Number(card.battleBonus.damage);if(Number(effects.block)>0&&Number(card.battleBonus.block)>0)effects.block=Number(effects.block)+Number(card.battleBonus.block);}if(Number.isFinite(Number(card?.magicNumber))&&Number(card?.magicNumber)!==0){if(Number(effects.damage)>0)effects.damage=Number(effects.damage)+Number(card.magicNumber);if(Number(effects.block)>0)effects.block=Number(effects.block)+Number(card.magicNumber);}return effects;}
 function applyTreeCardBonuses(card,effects,cache){
  if(!card||!effects||!cache)return effects;
  const id=String(card.id||"");
  const mappings=[
   ["cardDamage_","damage"],["cardBleed_","bleed"],["cardPoison_","poison"],["cardBurn_","burn"],
   ["cardWeak_","weak"],["cardVulnerable_","vulnerable"],["cardBlock_","block"],["cardHeal_","heal"],
   ["cardDraw_","draw"],["cardFury_","fury"],["cardSpellPower_","spellPower"],["cardNextAttackDamage_","nextAttackDamage"],
   ["cardDamagePerPoison_","damagePerPoison"],["cardDamagePerBleed_","damagePerBleed"],["cardHealPerBleed_","healPerBleed"],
   ["cardEnergy_","energy"]
  ];
  for(const [prefix,property] of mappings){const amount=Number(cache[prefix+id])||0;if(amount)effects[property]=(Number(effects[property])||0)+amount;}
  const percent=Math.max(0,Number(cache["cardDamagePercent_"+id])||0);
  if(percent){for(const property of ["damage","damageAll","damagePerEnergy","damagePerPoison","damagePerBleed","damageMissingHp"])if(Number(effects[property])>0)effects[property]=Number(effects[property])*(1+percent);}
  return effects;
 }
 function treeCardBonusDescription(card,cache){
  if(!card||!cache)return "";
  const id=String(card.id||""),labels=[["cardDamagePercent_","урона","%"],["cardDamage_","урона",""],["cardBleed_","кровотечения",""],["cardPoison_","яда",""],["cardBurn_","горения",""],["cardWeak_","слабости",""],["cardVulnerable_","уязвимости",""],["cardBlock_","брони",""],["cardHeal_","лечения",""],["cardDraw_","добора карт",""],["cardFury_","ярости",""],["cardSpellPower_","силы магии",""],["cardNextAttackDamage_","к следующей атаке",""],["cardDamagePerPoison_","урона за яд",""],["cardDamagePerBleed_","урона за кровотечение",""],["cardHealPerBleed_","лечения за кровотечение",""],["cardEnergy_","энергии",""]];
  const parts=[];
  for(const [prefix,label,unit] of labels){const value=Number(cache[prefix+id])||0;if(!value)continue;const shown=unit==="%"?Math.round(value*100):Math.round(value);parts.push("+"+shown+(unit==="%"?"% ":" ")+label);}
  return parts.join(" · ");
 }

 const DECK_MIN=10,DECK_MAX=15,DECK_SLOTS=5;
 function defaultDeckIds(classId){const lists={assassin:["strike","strike","strike","defend","defend","dash","assassin_poison_blade","assassin_bleed","assassin_shadow","precise_shot"],bishop:["strike","strike","defend","defend","defend","dash","dash","bishop_prayer","bishop_divine_shield","bishop_smite"],dragonkin:["strike","strike","defend","defend","defend","dash","dash","dragonkin_flame","dragonkin_frost","rampage"],destroyer:["strike","strike","strike","strike","defend","defend","dash","destroyer_crush","destroyer_warcry","heavy_blow"],elemental:["strike","strike","defend","defend","dash","dash","elemental_chain","elemental_storm","elemental_meditation","inspiration"],duelist:["strike","strike","strike","strike","defend","defend","dash","duelist_parry","duelist_riposte","backstab"],shaman:["strike","strike","defend","defend","defend","dash","dash","shaman_totem","shaman_spirit","shaman_nature"]};const extras={assassin:["defend","dash","assassin_poison_blade","assassin_bleed","assassin_shadow"],bishop:["strike","defend","bishop_prayer","bishop_divine_shield","bishop_smite"],dragonkin:["strike","defend","dragonkin_flame","dragonkin_frost","rampage"],destroyer:["defend","dash","destroyer_crush","destroyer_warcry","heavy_blow"],elemental:["defend","elemental_chain","elemental_storm","elemental_meditation","inspiration"],duelist:["defend","dash","duelist_parry","duelist_riposte","backstab"],shaman:["strike","defend","shaman_totem","shaman_spirit","shaman_nature"]};return[...(lists[classId]||lists.assassin),...(extras[classId]||extras.assassin)];}
 function deckCardLimit(card){if(!card)return 0;if(["strike","defend","dash"].includes(card.id))return 5;return card.rarity==="legendary"?1:2;}
 function ensureCardDecks(c){
  if(!c)return null;
  if(!c.cardDecks||!Array.isArray(c.cardDecks.list)||!c.cardDecks.list.length)c.cardDecks={active:"deck-1",equipped:null,list:[{id:"deck-1",name:"Основная колода",icon:0,cards:defaultDeckIds(c.classId)}]};
  const d=c.cardDecks;
  d.list=d.list.filter(Boolean);
  if(!d.list.length)d.list=[{id:"deck-1",name:"Основная колода",icon:0,cards:defaultDeckIds(c.classId)}];
  d.list.forEach(deck=>{deck.cards=(Array.isArray(deck.cards)?deck.cards:defaultDeckIds(c.classId)).filter(id=>CARD_DATABASE[id]);});
  if(!d.list.some(deck=>deck.id===d.active))d.active=d.list[0]?.id||null;
  if(!d.list.some(deck=>deck.id===d.equipped))d.equipped=null;
  engine.migrateEquippedDeck(c.id);
  if(!Array.isArray(d.drafts))d.drafts=[];
  const seen=new Set();d.drafts=d.drafts.filter(x=>x&&typeof x.id==="string"&&d.list.filter(row=>row.id===x.id).length===1&&!seen.has(x.id)&&typeof x.name==="string"&&Array.isArray(x.cards)&&x.cards.length<=DECK_MAX&&x.cards.every(id=>typeof id==="string"&&Object.hasOwn(CARD_DATABASE,id))&&(seen.add(x.id),true)).slice(0,DECK_SLOTS);
  return d;
 }
 function savedActiveCardDeck(d){return d?.list.find(deck=>deck.id===d.active)||null;}
 function deckDraft(d,id){return d.drafts.find(x=>x.id===id)||null;}
 function activeCardDeck(c){const d=ensureCardDecks(c);return d?deckDraft(d,d.active)||savedActiveCardDeck(d):null;}
 function startDeckDraft(d,saved){let draft=deckDraft(d,saved.id);if(!draft){draft={id:saved.id,name:saved.name,icon:saved.icon,cards:saved.cards.slice()};d.drafts.push(draft);}return draft;}
 function deckDraftValidation(c,d,draft){const validation=validateCardDeck(c,draft);if(!validation.valid)return validation;const name=normalizeLoadoutName(draft.name);
  if(name.length<2||name.length>24||d.list.some(row=>row.id!==draft.id&&normalizeLoadoutName(row.name).toLocaleLowerCase("ru")===name.toLocaleLowerCase("ru")))return{valid:false,reason:"Название уже используется или имеет недопустимую длину"};
  return{valid:true,reason:""};
 }
 function normalizeLoadoutName(value){return String(value??"").normalize("NFC").trim().replace(/\s+/g," ");}
 function deckCardAllowed(c,card){return !!card&&![card.classId,card.class_id].some(value=>value&&value!=="common"&&value!==c.classId)&&!["curse","status"].includes(card.type)&&!card.effects?.unplayable;}
 function linkedPresetDeck(c,preset){
  if(preset.deckId==null||preset.deckId==="")return{valid:true,deck:null,reason:""};
  const matches=(c.cardDecks?.list||[]).filter(deck=>String(deck?.id)===String(preset.deckId));
  if(matches.length!==1)return{valid:false,deck:null,reason:"Связанная колода не найдена или её ID повторяется"};
  return{deck:matches[0],...validateCardDeck(c,matches[0])};
 }
 function deckDeletionReason(c,d,deck){
  if(d.list.length<2)return "Нельзя удалить последнюю колоду";
  if(d.equipped===deck.id)return "Сначала выбери другую колоду для следующего забега";
  const linked=(c.equipmentPresets||[]).filter(p=>p&&String(p.deckId)===String(deck.id));
  if(linked.length)return "Колода связана с набором: "+linked.map(p=>p.name).join(", ")+". Сначала обнови или удали набор.";
  return "";
 }
 function registerLoadoutCardRules(target){target.configureLoadoutCardRules(CARD_DATABASE,Object.fromEntries(Object.keys(balance.classes.classes).map(id=>[id,defaultDeckIds(id)])));target.registerDiscoveryCatalog?.(CARD_DATABASE);}
 function validateCardDeck(c,deck){return engine.validateSavedDeck(c.id,deck);}

 function equippedCardDeckState(c){
  const decks=ensureCardDecks(c),deck=engine.equippedSavedDeck(c.id);
  return{decks,deck,...validateCardDeck(c,deck)};
 }
 function openDeckBuilderForSelection(message){
  pendingBranchId=null;profileTab="skills";statsOverlayOpen=false;screen="profile";render();
  notify(message||"Сначала выбери колоду в разделе Персонаж → Колода.");
 }
 function quickDeckCandidate(c,d=ensureCardDecks(c)){
  if(!c||!d)return null;
  const valid=d.list.find(deck=>deck.id===d.active&&validateCardDeck(c,deck).valid)||d.list.find(deck=>validateCardDeck(c,deck).valid);
  if(valid)return{deck:valid,create:false};
  if(d.list.length>=DECK_SLOTS)return null;
  let id="starter-ready",suffix=1;while(d.list.some(deck=>deck.id===id))id="starter-ready-"+suffix++;
  let name="Готовая колода",number=2;while(d.list.some(deck=>normalizeLoadoutName(deck.name).toLocaleLowerCase("ru")===name.toLocaleLowerCase("ru")))name="Готовая колода "+number++;
  const deck={id,name,icon:0,cards:defaultDeckIds(c.classId)};
  return validateCardDeck(c,deck).valid?{deck,create:true}:null;
 }
 function applyQuickDeck(c){
  if(!c||c.run?.active||c.run?.stage)return false;
  const current=equippedCardDeckState(c);if(current.valid)return true;
  const offer=quickDeckCandidate(c,current.decks);if(!offer)return false;
  if(offer.create)current.decks.list.push(offer.deck);
  try{engine.selectSavedDeck(c.id,offer.deck.id);current.decks.active=offer.deck.id;return true;}
  catch(error){if(offer.create)current.decks.list=current.decks.list.filter(deck=>deck!==offer.deck);notify(error.message);return false;}
 }
 function showQuickDeckStart(c){
  const offer=quickDeckCandidate(c);if(!offer){openDeckBuilderForSelection("Все места колод заняты · освободи одно место или собери 15 карт.");return;}
  document.querySelector(".tb-quick-deck-overlay")?.remove();
  const deck=offer.deck,counts=new Map();for(const id of deck.cards)counts.set(id,(counts.get(id)||0)+1);
  const overlay=document.createElement("div");overlay.className="tb-starter-deck-overlay tb-quick-deck-overlay";
  overlay.innerHTML='<section class="tb-starter-deck-modal tb-quick-deck-modal" role="dialog" aria-modal="true" aria-label="Готовая колода"><div class="tb-eyebrow">ПЕРЕД ПЕРВЫМ СРАЖЕНИЕМ</div><h2>'+esc(deck.name)+' · 15/15</h2><p>Колода готова для класса '+esc(clsName(c))+'. Играй сразу или настрой её под себя. Карты, полученные во время забега, не изменяют эту сборку.</p><div class="tb-starter-base-grid">'+Array.from(counts,([id,count])=>'<article><b>'+esc(CARD_DATABASE[id]?.name||id)+' ×'+count+'</b></article>').join("")+'</div><div class="tb-starter-deck-actions"><button type="button" class="tb-primary" data-quick-deck-play>ИГРАТЬ ЭТОЙ КОЛОДОЙ</button><button type="button" data-quick-deck-configure>НАСТРОИТЬ</button><button type="button" data-quick-deck-cancel>НАЗАД</button></div></section>';
  overlay.addEventListener("click",event=>{const target=event.target?.closest?.("[data-quick-deck-play],[data-quick-deck-configure],[data-quick-deck-cancel]");if(!target||!overlay.isConnected)return;event.preventDefault();event.stopPropagation();if(live()!==c||c.run?.active||c.run?.stage){overlay.remove();return;}if(target.dataset.quickDeckPlay!==undefined){if(!applyQuickDeck(c))return;overlay.remove();save();showExpeditionMap();return;}overlay.remove();if(target.dataset.quickDeckConfigure!==undefined){const d=ensureCardDecks(c);if(offer.create&&d.list.length<DECK_SLOTS&&!d.list.some(row=>row.id===deck.id)){d.list.push({...deck,cards:deck.cards.slice()});d.active=deck.id;save();}else if(!offer.create&&d.list.some(row=>row.id===deck.id))d.active=deck.id;openDeckBuilderForSelection("Настрой готовую колоду, затем примени её для следующего забега.");}});
  document.body.appendChild(overlay);
 }
 function prepareBattleDeckForNewRun(c,quickStart=false){
  if(!c)return false;
  if(c.run?.active||c.run?.stage)return true;
  const selected=equippedCardDeckState(c);
  if(!selected.valid){if(quickStart)showQuickDeckStart(c);else openDeckBuilderForSelection(selected.reason||"Перед забегом выбери и примени колоду из 15 карт во вкладке Персонаж → Колода.");return false;}
  c.run=c.run||{};c.run.starterCardChoices=[];c.run.runDoctrine="";
  c.run.deckCardIds=selected.deck.cards.slice();c.run.deckId=selected.deck.id;c.run.deckName=selected.deck.name;
  c.deck=selected.deck.cards.map(createCardInstance).filter(Boolean);
  if(!c.deck.length){notify("Не удалось загрузить выбранную колоду. Проверь её состав.");return false;}
  c.hand=[];c.discard=[];c.exhaustPile=[];c.cardDeckVersion=3;
  c.energy=Math.max(1,Math.min(6,Number(c.energy)||3));c.currentEnergy=c.energy;
  return true;
 }
 function customDeckIds(classId){
  try{
   const c=live();if(!c||(classId&&c.classId!==classId))return null;
   if(c.run&&Object.prototype.hasOwnProperty.call(c.run,"deckCardIds"))return Array.isArray(c.run.deckCardIds)&&c.run.deckCardIds.length===DECK_MAX?c.run.deckCardIds.slice():null;
   if(c.run?.active||c.run?.stage)return null;
   const selected=equippedCardDeckState(c);
   return selected.valid?selected.deck.cards.slice():null;
  }catch(_){return null;}
 }
 function deckAction(t){
  const c=live();if(!c||t.dataset.deckOwner!==undefined&&t.dataset.deckOwner!==String(c.id))return;const d=ensureCardDecks(c),saved=savedActiveCardDeck(d),deck=activeCardDeck(c);if(!saved||!deck||t.dataset.deckTarget!==undefined&&t.dataset.deckTarget!==String(saved.id))return;
  if(t.dataset.deckEquip!==undefined){
   const chosen=d.list.find(entry=>entry.id===t.dataset.deckEquip);
   if(!chosen){notify("Эта колода больше не существует");return;}
   const validation=validateCardDeck(c,chosen);
   if(!validation.valid){notify(validation.reason);return;}
   try{engine.selectSavedDeck(c.id,chosen.id);}catch(error){notify(error.message);return;}d.active=chosen.id;
   save();renderWithScrollSave();notify("Колода «"+chosen.name+"» используется для новых забегов");return;
  }
  if(t.dataset.deckSave!==undefined||t.dataset.deckCancel!==undefined){
   const requested=t.dataset.deckSave??t.dataset.deckCancel,draft=deckDraft(d,requested);
   if(requested!==d.active||!draft||d.list.filter(row=>row.id===requested).length!==1){notify("Черновик уже изменился");return;}
   if(t.dataset.deckSave!==undefined){const result=deckDraftValidation(c,d,draft);if(!result.valid){notify(result.reason);return;}saved.name=normalizeLoadoutName(draft.name);saved.cards=draft.cards.slice();}
   d.drafts=d.drafts.filter(row=>row.id!==requested);deckSelectedCard=null;save();renderWithScrollSave();notify(t.dataset.deckSave!==undefined?"Колода сохранена. Выбор следующего забега не изменён.":"Черновик отменён");return;
  }
  if(t.dataset.deckInfo!==undefined){notify("Черновик сохраняется автоматически, но не меняет сохранённую или выбранную колоду. Собери ровно "+DECK_MAX+" карт, нажми «Сохранить», затем «Использовать колоду». Для нового забега необходима выбранная колода из 15 карт. Текущий забег не изменится.");return;}
  if(t.dataset.deckPick!==undefined){if(!d.list.some(entry=>entry.id===t.dataset.deckPick))return;d.active=t.dataset.deckPick;deckSelectedCard=null;save();renderWithScrollSave();return;}
  if(t.dataset.deckNew!==undefined){if(d.list.length>=DECK_SLOTS){notify("Максимум колод: "+DECK_SLOTS);return;}const baseId="deck-"+Date.now().toString(36);let id=baseId,suffix=1;while(d.list.some(entry=>entry.id===id))id=baseId+"-"+(suffix++);let number=d.list.length+1;while(d.list.some(entry=>normalizeLoadoutName(entry.name).toLocaleLowerCase("ru")===("Колода "+number).toLocaleLowerCase("ru")))number++;d.list.push({id,name:"Колода "+number,icon:d.list.length%4,cards:defaultDeckIds(c.classId)});d.active=id;deckSelectedCard=null;save();renderWithScrollSave();return;}
  if(t.dataset.deckRename!==undefined){const answer=window.prompt("Название колоды",deck.name);if(answer===null)return;const name=normalizeLoadoutName(answer);if(name.length<2||name.length>24){notify("Название колоды: от 2 до 24 символов");return;}if(d.list.some(entry=>entry.id!==saved.id&&normalizeLoadoutName(entry.name).toLocaleLowerCase("ru")===name.toLocaleLowerCase("ru"))){notify("Колода с таким названием уже есть");return;}startDeckDraft(d,saved).name=name;save();renderWithScrollSave();return;}
  if(t.dataset.deckDelete!==undefined){const reason=deckDeletionReason(c,d,deck);if(reason){notify(reason);return;}d.list=d.list.filter(x=>x.id!==deck.id);d.drafts=d.drafts.filter(x=>x.id!==deck.id);d.active=d.list[0].id;deckSelectedCard=null;save();renderWithScrollSave();notify("Колода удалена");return;}
  if(t.dataset.deckReset!==undefined){startDeckDraft(d,saved).cards=defaultDeckIds(c.classId);save();renderWithScrollSave();notify("Колода сброшена к базовой");return;}
  const id=t.dataset.deckAdd||t.dataset.deckRemove,card=CARD_DATABASE[id];if(!card)return;
  if(t.dataset.deckAdd){
   if(!deckCardAllowed(c,card)){notify("Карта не предназначена для колоды этого героя");return;}
   if(!unlockedCardIds().includes(id)&&!defaultDeckIds(c.classId).includes(id)){notify("Карта ещё не открыта");return;}
   if(deck.cards.length>=DECK_MAX){notify("Колода заполнена ("+DECK_MAX+")");return;}
   if(deck.cards.filter(x=>x===id).length>=deckCardLimit(card)){notify("Больше копий этой карты нельзя");return;}
   startDeckDraft(d,saved).cards.push(id);save();renderWithScrollSave();return;
  }
  if(deck.cards.length<=DECK_MIN){notify("В колоде должно быть минимум "+DECK_MIN+" карт");return;}
  const at=deck.cards.lastIndexOf(id);if(at>=0){startDeckDraft(d,saved).cards.splice(at,1);save();renderWithScrollSave();}
 }
 function makeStarterDeck(classId,extraIds,doctrineId){const activeClass=classId||selectedClass,lists={assassin:["strike","strike","strike","defend","defend","dash","assassin_poison_blade","assassin_bleed","assassin_shadow","precise_shot"],bishop:["strike","strike","defend","defend","defend","dash","dash","bishop_prayer","bishop_divine_shield","bishop_smite"],dragonkin:["strike","strike","defend","defend","defend","dash","dash","dragonkin_flame","dragonkin_frost","rampage"],destroyer:["strike","strike","strike","strike","defend","defend","dash","destroyer_crush","destroyer_warcry","heavy_blow"],elemental:["strike","strike","defend","defend","dash","dash","elemental_chain","elemental_storm","elemental_meditation","inspiration"],duelist:["strike","strike","strike","strike","defend","defend","dash","duelist_parry","duelist_riposte","backstab"],shaman:["strike","strike","defend","defend","defend","dash","dash","shaman_totem","shaman_spirit","shaman_nature"]};const wantDoctrine=doctrineId!==undefined?doctrineId:(live()?.run?.runDoctrine||"");const doctrineList=wantDoctrine&&window.TowerboundDeckSynergy?window.TowerboundDeckSynergy.doctrines(activeClass,CARD_DATABASE):[];const doctrine=doctrineList.find(item=>item.id===wantDoctrine)||null;const custom=doctrine?null:customDeckIds(activeClass);const ids=custom||(lists[activeClass]||lists.assassin).slice(),extras=[];(doctrine?doctrine.cards:[]).forEach(id=>{const card=createCardInstance(id);if(card)extras.push(card);});(extraIds||[]).forEach(id=>{const card=createCardInstance(id);if(card)extras.push(card);});ids.splice(Math.max(0,ids.length-extras.length),extras.length);return ids.map(createCardInstance).filter(Boolean).concat(extras);}
 function ensureCardDeck(c){if(!c)return;if(!Array.isArray(c.deck))c.deck=[];if(!Array.isArray(c.hand))c.hand=[];if(!Array.isArray(c.discard))c.discard=[];if(!Array.isArray(c.exhaustPile))c.exhaustPile=[];if(!Array.isArray(c.cardArchive))c.cardArchive=[];c.energy=Math.max(1,Math.min(6,Number(c.energy)||3));c.currentEnergy=Math.max(0,Math.min(currentEnergyLimit(c),Number.isFinite(Number(c.currentEnergy))?Number(c.currentEnergy):c.energy));if(c.cardDeckVersion!==3){if(c.deck.length+c.hand.length+c.discard.length===0)c.deck=makeStarterDeck(c.classId,c.run?.starterCardChoices||[]);else{[...c.deck,...c.hand,...c.discard].forEach(card=>{const d=CARD_DATABASE[card?.id];if(d){Object.assign(card,d,{instanceId:card.instanceId||d.id+"-"+gameRandom().toString(36).slice(2),isUpgraded:!!card.isUpgraded,effects:{...(card.isUpgraded?(d.upgradedEffects||d.effects):d.effects)}});if(card.isUpgraded)card.description=d.upgradedDescription||d.description;}});}const classIds=({assassin:["assassin_poison_blade","assassin_bleed"],bishop:["bishop_prayer","bishop_divine_shield"],dragonkin:["dragonkin_flame","dragonkin_frost"],destroyer:["destroyer_crush","destroyer_warcry"],elemental:["elemental_chain","elemental_storm"],duelist:["duelist_parry","duelist_riposte"],shaman:["shaman_totem","shaman_spirit"]})[c.classId]||[];for(const id of classIds){if(![...c.deck,...c.hand,...c.discard].some(card=>card.id===id))c.deck.push(createCardInstance(id));}c.cardDeckVersion=3;}if(c.deck.length+c.hand.length+c.discard.length+c.exhaustPile.length===0){c.deck=makeStarterDeck(c.classId,c.run?.starterCardChoices||[]);c.cardDeckVersion=3;}const starterDeck=makeStarterDeck(c.classId,c.run?.starterCardChoices||[]),pileCards=[...c.deck,...c.hand,...c.discard,...c.exhaustPile],starterCounts=new Map();for(const card of pileCards)if(card?.id)starterCounts.set(card.id,(starterCounts.get(card.id)||0)+1);for(const starter of starterDeck){const have=starterCounts.get(starter.id)||0,required=starterDeck.filter(card=>card.id===starter.id).length;if(have<required){for(let n=0;n<required-have;n++)c.deck.push(createCardInstance(starter.id));starterCounts.set(starter.id,required);}}const cardRefs=new Set();for(const pile of ["deck","hand","discard","exhaustPile"])for(const card of c[pile])if(card&&typeof card==="object"){if(cardRefs.has(card))continue;cardRefs.add(card);if(!card.instanceId)card.instanceId=String(card.id||"card")+"-"+gameRandom().toString(36).slice(2)+"-"+cardRefs.size;}}
 function shuffleCards(cards){const result=cards.slice();for(let i=result.length-1;i>0;i--){const j=Math.floor(gameRandom()*(i+1));[result[i],result[j]]=[result[j],result[i]];}return result;}
 function isBattleTemporaryCard(card){return !!(card&&(card.battleGenerated||card.sabotageSource||card.autoTemporary));}
 function stripBattleTemporaryCards(c){if(!c)return;for(const pile of ["deck","hand","discard","exhaustPile"])if(Array.isArray(c[pile]))c[pile]=c[pile].filter(card=>!isBattleTemporaryCard(card));}
 function resetCardBattle(c){stripBattleTemporaryCards(c);ensureCardDeck(c);const combined=[...(c.deck||[]),...(c.hand||[]),...(c.discard||[]),...(c.exhaustPile||[])],seenObjects=new Set(),cards=[];clearBattleCardMods(combined);for(const card of combined){if(!card||typeof card!=="object"||seenObjects.has(card))continue;seenObjects.add(card);if(!card.instanceId)card.instanceId=String(card.id||"card")+"-"+gameRandom().toString(36).slice(2)+"-"+cards.length;cards.push(card);}c.deck=shuffleCards(cards.length?cards:makeStarterDeck(c.classId,c.run?.starterCardChoices||[]));c.hand=[];c.discard=[];c.exhaustPile=[];c.currentEnergy=c.energy;}
 function cardDrawBonus(character){const branch=(classData(character).branches||[]).find(item=>item.id===character.branch);const ranks=(branch?.talents||[]).filter(item=>item.effect_template==="card_draw").reduce((sum,item)=>sum+(Number(character.talents?.[item.id])||0),0);return Math.floor(ranks/3);}
 function drawCards(amount){const c=live();if(!c)return 0;ensureCardDeck(c);let drawn=0;const count=Math.max(0,Math.floor(Number(amount)||0));for(let n=0;n<count;n++){if(c.hand.length>=10){if(!c.deck.length&&c.discard.length){c.deck=shuffleCards(c.discard);c.discard=[];}if(c.deck.length)c.discard.push(c.deck.shift());continue;}if(!c.deck.length&&c.discard.length){c.deck=shuffleCards(c.discard);c.discard=[];}if(!c.deck.length)break;c.hand.push(c.deck.shift());drawn++;}return drawn;}
 function logExpeditionEvent(message,color){
  const c=live();if(!c?.run)return;
  c.run.expeditionLog=Array.isArray(c.run.expeditionLog)?c.run.expeditionLog:[];
  c.run.expeditionLog.push({text:String(message||""),color:String(color||"#d9d2c5"),time:Date.now()});
  if(c.run.expeditionLog.length>40)c.run.expeditionLog.splice(0,c.run.expeditionLog.length-40);
 }
 function logCombatEvent(message,color){
  if(!battle)return;
  battle.combatLog=Array.isArray(battle.combatLog)?battle.combatLog:[];
  const entry={text:String(message||""),color:String(color||"#d9d2c5"),time:Date.now()};
  battle.combatLog.push(entry);if(battle.combatLog.length>20)battle.combatLog.splice(0,battle.combatLog.length-20);
  logExpeditionEvent(entry.text,entry.color);
  const box=root.querySelector("#tbCombatLogList"),entries=(live()?.run?.expeditionLog||battle.combatLog).slice(-20);
  if(box){box.innerHTML=entries.map(item=>'<div class="tb-combat-log-entry" style="color:'+esc(item.color)+'">'+esc(item.text)+'</div>').join("");box.scrollLeft=box.scrollWidth;box.scrollTop=box.scrollHeight;}
 }
  function styleHintMarkup(c){
  const api=window.TowerboundCombos,style=api?.SIGNATURES[c?.branch],mastery=api?.MASTERIES?.[c?.branch];if(!style||battle?.guildRaid)return "";
  const used=!!battle?.comboUsed?.["mastery:"+c.branch],masteryText=mastery?'<li><b>Мастерство · '+esc(mastery.name)+' ('+(used?"использовано":"доступно")+')</b> — '+esc(mastery.text)+'</li>':"";
  return '<details class="tb-style-hint'+(c.branch==="bleed"?' tb-style-hint-assassin':'')+'"><summary>⚡ '+(mastery?'Мастерство: <b>'+esc(mastery.name)+'</b> · '+(used?"потрачено":"готово"):'Твой приём: <b>'+esc(style.name)+'</b>')+'</summary><ul>'+masteryText+'<li><b>'+esc(style.name)+':</b> '+esc(style.text)+'</li>'+api.COMMON.map(rule=>'<li><b>'+esc(rule.name)+':</b> '+esc(rule.text)+'</li>').join("")+'</ul></details>';
 }
 function combatLogMarkup(){const history=live()?.run?.expeditionLog||battle?.combatLog||[],entries=history.slice(-20),latest=entries.length?entries[entries.length-1]:null;return '<details class="tb-combat-log v2-combat-log"><summary><span class="tb-log-title">📜 ЖУРНАЛ ЭКСПЕДИЦИИ <span>'+history.length+'/40</span></span><span class="tb-log-latest" style="color:'+esc(latest?.color||"#f1dfbd")+'">'+esc(latest?latest.text:"Бой начинается")+'</span></summary><div class="tb-combat-log-list" id="tbCombatLogList">'+entries.map(entry=>'<div class="tb-combat-log-entry" style="color:'+esc(entry.color)+'">'+esc(entry.text)+'</div>').join("")+'</div></details>';}
 function handPrimaryText(card,plan,target){
  const effects=plan.effects,parts=[];
  if(plan.lock)return plan.lock;
  if(plan.deadFromCost)return "Летальная стоимость";
  const row=plan.byTarget[target?.index];
  if(isAttackCard(card,effects)||Number(effects.damagePerCardPlayed)>0)parts.push((Number(effects.damageAll)>0?"Урон по цели ":"Урон сейчас: ")+previewDamageText(row));
  if(Number(plan.combo?.blockCost)>0)parts.push("Расход брони −"+plan.combo.blockCost);
  if(plan.block>0)parts.push("Броня "+(plan.blockConditional?"≈":"")+plan.block);
  if(Number(effects.heal)>0)parts.push("Лечение +"+Number(effects.heal));
  if(Number(effects.draw)>0)parts.push("Добор "+Math.floor(Number(effects.draw)));
  if(Number(effects.energy)>0)parts.push("Энергия +"+Number(effects.energy));
  if(!parts.length){const status=previewEffectSummary(plan,target).replace(/^ · /,"");if(status)parts.push(status);else parts.push(cardDescriptionWithTraits(card));}
  return parts.slice(0,3).join(" · ");
 }
  function renderHand(){const c=live();if(!c)return "";ensureCardDeck(c);const handTreeCache=readTreeCache(c);return c.hand.map((card,index)=>{const previewTarget=(battle?.enemies||[]).find(enemy=>enemy.index===battle?.targetIndex&&enemy.alive&&enemy.hp>0),outcome=previewCardOutcome(card,previewTarget,prepareCardPreview(card,c,previewTarget,handTreeCache)),price=outcome.price,cost=price.isXCost?"X":price.cost,displayEffects=outcome.effects,talentCardBonus=treeCardBonusDescription(card,handTreeCache),refineAttack=Math.max(0,Number((c.gear||[]).find(item=>item&&(item.slot==="weapon"||item.slot===0))?.refine)||0),refineArmor=(c.gear||[]).filter(item=>item&&["chest","head","legs","hands",1,2,3,4].includes(item.slot)).reduce((sum,item)=>sum+Math.max(0,Number(item.refine)||0),0),previewRow=outcome.byTarget[previewTarget?.index],previewDamage=previewRow?.damage||0,previewBlock=outcome.block,baseDescription=(card.battleUpgraded&&card.upgradedDescription)?card.upgradedDescription:(card.description||""),dynamicDescription=(Number.isFinite(Number(card.magicNumber))&&Number(card.magicNumber)!==0)||hasBattleMod(card)?String(baseDescription).replace(/\d+(?=\s+(?:\S+\s+)?урона|\s+брони)/i,String(Number(displayEffects.damage)||Number(displayEffects.block)||0)):baseDescription,disabled=!!outcome.lock||battle?.actor?.type!=="player"||battle?.busy||battle?.paused||battle?.isCardAnimating,type=displayCardType(card,displayEffects),rarity=card.rarity||"common",image=cardArtPath(card),hasChoice=cardChoiceOptions(card,c,previewTarget,battle).length>1,comboResult=disabled?null:outcome.combo,comboText=window.TowerboundCombos?.label(comboResult)||"",comboHint=window.TowerboundCombos?.describe(comboResult)||"";return '<button type="button" class="v2-card '+esc(type)+' rarity-'+esc(rarity)+(disabled?' is-disabled':'')+(comboText?' tb-combo-ready':'')+(card.isUpgraded?' is-upgraded':'')+(hasBattleMod(card)?' is-battle-modded':'')+'" data-card-play="'+index+'" data-v210-card-class="'+esc(card.classId&&card.classId!=="common"?card.classId:c.classId)+'" data-card-type="'+esc(type)+'" '+(Number(displayEffects.block)>0?'data-card-block="true" ':'')+(disabled?'disabled':'')+' aria-label="'+esc(card.name)+', '+cost+' энергии. '+esc(handPrimaryText(card,outcome,previewTarget))+'. Подробности: значок i или удержание.'+'"><span class="card-cost">'+cost+'</span>'+(comboText?'<span class="tb-combo-badge" title="'+esc(comboHint)+'" style="border-color:#f5d37b;background:linear-gradient(135deg,#594322,#282033);box-shadow:0 0 12px #f5d37b33">⚡ '+esc(comboText)+'</span><span class="tb-combo-hint" style="display:block;color:#f2dca6;font-size:9px;line-height:1.25;margin:3px 2px 0">'+esc(comboHint)+'</span>':'')+'<span class="card-img-wrapper"><img src="'+esc(image)+'" class="card-image" alt="" loading="eager" onerror="this.onerror=null;this.src=\'./assets/cards/strike.png\'">'+(window.TowerboundCardGallery210?.typeBadge(type)||"")+'</span><span class="card-name">'+esc(card.name)+(card.isUpgraded?' <b class="tb-card-upgrade-mark">+</b>':'')+'</span><span class="tb-card-inspect-trigger" data-card-inspect="'+index+'" title="Подробности" aria-hidden="true">i</span><span class="card-desc"><b class="tb-card-live-effect">'+esc(handPrimaryText(card,outcome,previewTarget))+'</b>'+(price.isXCost?'<small class="tb-card-live-cost">Цена: '+price.cost+' энергии, X='+price.xEnergy+'</small>':'')+(hasChoice?'<small class="tb-card-live-cost">Выбор эффекта</small>':'')+(card.exhaust||card.retain?'<small class="tb-card-live-cost">'+(card.exhaust?'Истощение':'')+(card.exhaust&&card.retain?' · ':'')+(card.retain?'Сохранение':'')+'</small>':'')+'</span></button>';}).join("");}

 function cardDynamicDamage(c,effects,target,state){
  if(!target)return 0;
  return Math.max(0,Number(effects.damagePerPoison)||0)*(Number(target.poison)||0)+Math.max(0,Number(effects.damagePerBleed)||0)*(Number(target.bleed)||0)+Math.max(0,Number(effects.damageMissingHp)||0)*Math.max(0,engine.maxHp(c)-Number(c.run.playerHp||0))+Math.max(0,Number(effects.damagePerCardPlayed)||0)*Math.max(0,(Number(state.cardsPlayedThisTurn)||0)-1);
 }
 function cardCritChance(stats,treeCache){return Math.min(.8,Math.max(0,Number(stats.critChance)||0)+(Number(treeCache.critChance)||0));}
 function rawCardHit(base,context,state,critical){
  const {attackCard,magicCard,weaponRefine,classFlat,classMultiplier,stats,scale,weakScale,furyScale,guildMagic,guildCrit}=context;
  const spellPower=magicCard?Math.max(0,Number(state.cardSpellPower)||0):0,nextAttackBonus=Math.max(0,Number(state.nextAttackDamageBonus)||0);
  const procMultiplier=(attackCard?Math.max(1,Number(state.nextHitDamageMultiplier)||1):1)*(magicCard?Math.max(1,Number(state.nextSkillDamageMultiplier)||1):1);
  return Math.max(1,Math.round((base+nextAttackBonus+(attackCard?weaponRefine*2:0)+classFlat)*(1+(Math.max(0,Number(stats.attack)||0)+spellPower)/100)*scale*weakScale*furyScale*classMultiplier*guildMagic*(state.firstAttackDouble?2:1)*(critical?1.75*guildCrit:1)*procMultiplier));
 }
 function cardHitContext(c,card,effects,stats,state){
  const attackCard=isAttackCard(card,effects),magicCard=isMagicCard(card,effects),finisher=!!(card.finisher||effects.finisher||(Array.isArray(card.tags)&&card.tags.includes("finisher")));
  let classMultiplier=1,classFlat=Math.max(0,Number(state.strength)||0);
  if(c.classId==="destroyer")classFlat+=Math.max(0,Number(c.rage)||0);
  if(c.classId==="bishop"&&attackCard)classFlat+=Math.max(0,Number(c.faith)||0)*3;
  if(c.classId==="assassin"&&attackCard&&Number(c.combo)>0)classMultiplier*=1+Math.min(3,Number(c.combo)||0)*.5;
  if(c.classId==="duelist"&&attackCard&&finisher&&Number(c.charges)>=3)classMultiplier*=3;
  if(c.classId==="elemental"&&magicCard&&Number(c.magicCharge)>0)classMultiplier*=1+Math.min(10,Number(c.magicCharge)||0)*.1;
  return{attackCard,magicCard,classMultiplier,classFlat,stats,weaponRefine:Math.max(0,Number((c.gear||[]).find(item=>item&&(item.slot==="weapon"||item.slot===0))?.refine)||0),scale:Math.max(.1,Number(stats.damageMultiplier)||1),weakScale:Number(state.playerWeakTurns)>0?.75:1,furyScale:Number(state.playerDamageBuffTurns)>0?1+Math.max(0,Number(state.playerDamageBuff)||0):1,guildMagic:magicCard?1+Math.max(0,Number(c.guildBuffs?.magic_attack)||0)*.02:1,guildCrit:1+Math.max(0,Number(c.guildBuffs?.crit_damage)||0)*.05};
 }
 function previewCardOutcome(card,selectedTarget,prepared=null,hypothetical=false,modeId="default"){
  const c=live();if(!card||!c||!battle)return null;
  if(modeId!=="default"){card=cardChoiceView(card,c,selectedTarget,battle,modeId);if(!card)return null;prepared=null;}
  const plan=prepared||prepareCardPreview(card,c,selectedTarget),{effects,combo,price,treeCache}=plan,stats=engine.getCombatStats(c),ctx=cardHitContext(c,card,effects,stats,battle);
  const dynamic=cardDynamicDamage(c,effects,selectedTarget,battle),calculated=getCardDamageWithTalents(card,c,price.xEnergy,effects,treeCache),single=Number(effects.damage)>0||Number(effects.damagePerEnergy)>0||dynamic>0?calculated+dynamic:0,area=Number(effects.damageAll)>0?calculated:0;
  const comboScale=1+(Number(combo?.damageBonus)||0),type=effects.damageType||card.damageType||"physical",chance=ctx.attackCard?cardCritChance(stats,treeCache):0,maxHp=engine.maxHp(c),hpBefore=Math.max(0,Number(c.run.playerHp)||0);
  const deadFromCost=price.healthCost>=hpBefore&&price.healthCost>0;
  const lock=plan.lock||(!hypothetical&&Number(c.currentEnergy)<price.cost?"Недостаточно энергии":"")||((Number(battle.cardsPlayedThisTurn)||0)>=20?"Лимит карт":"")||((Number(effects.damage)>0||Number(effects.damageAll)>0||Number(effects.damagePerEnergy)>0||Number(effects.damagePerPoison)>0||Number(effects.damagePerBleed)>0||Number(effects.damageMissingHp)>0)&&!selectedTarget?"Нет цели":"");
  let conditional=false;
  function simulate(assumeCritical){
   const enemies=(battle.enemies||[]).map(enemy=>({...enemy})),target=enemies.find(enemy=>enemy.index===selectedTarget?.index),state={...battle,enemies,actionDamageLedger:{},actionIsPrimaryHit:true,cardsPlayedThisTurn:(Number(battle.cardsPlayedThisTurn)||0)+1};
   const dealtByTarget=Object.create(null),plateByTarget=Object.create(null);let critical=false,playerHp=hpBefore-price.healthCost;
   if(lock||deadFromCost)return {dealtByTarget,plateByTarget};
   const hit=(enemy,base,scale,applyRule)=>{
    if(!enemy||playerHp<=0)return;
    const guaranteed=ctx.attackCard&&!!state.nextHitGuaranteedCrit,crit=ctx.attackCard&&(guaranteed||(assumeCritical&&chance>0));
    if(guaranteed)state.nextHitGuaranteedCrit=false;
    if(crit){critical=true;if(Number(treeCache.critCausesBleed)>0&&target)target.bleed=Math.max(0,Number(target.bleed)||0)+Number(treeCache.critCausesBleed);}
    let raw=rawCardHit(base,ctx,state,crit)*scale;
    if(applyRule)raw*=cardRuleScale(c,enemy,state,treeCache,playerHp);
    if(ctx.attackCard&&Number(state.nextHitDamageMultiplier)>1)state.nextHitDamageMultiplier=1;
    if(ctx.magicCard&&Number(state.nextSkillDamageMultiplier)>1)state.nextSkillDamageMultiplier=1;
    const result=planTargetDamage(enemy,raw,type,state);enemy.hp=result.hp;enemy.shield=result.shield;enemy.mirrorRound=result.mirrorRound;
    if(result.armorPartMax){Object.assign(enemy,{armorPartMax:result.armorPartMax,armorPartHp:result.armorPartHp,armorPartBroken:result.armorPartBroken});plateByTarget[enemy.index]=(plateByTarget[enemy.index]||0)+result.armorPartDamage;}
    dealtByTarget[enemy.index]=(dealtByTarget[enemy.index]||0)+result.dealt;
    if(enemy.type==="boss"){
     state.actionDamageLedger[enemy.index]=result.used+result.dealt;
     // A phase transition restores a shield, may summon a new target and changes subsequent hit ordering.
     if(enemy.hp>0&&engine.bossPhaseInfo){const phase=Math.max(1,Number(engine.bossPhaseInfo(enemy.hp,enemy.maxHp).phase)||1);if(phase>Math.max(1,Number(enemy.phase)||1)){conditional=true;restorePhaseBarrier(enemy,state,Math.max(1,Number(enemy.phase)||1),phase);enemy.phase=phase;}}
    }
    if(result.dealt>0){
     let fraction=balance.combat.vampirism?.default_fraction??.01;
     if(c.classId==="bishop")fraction=0;else if(["destroyer","assassin","duelist"].includes(c.classId))fraction=balance.combat.vampirism?.damage_dealer_fraction??.0175;else if(c.classId==="dragonkin"&&c.branch==="ice_dragon")fraction=balance.combat.vampirism?.ice_tank_fraction??.01;
     const branch=balance.combat.vampirism?.by_branch?.[c.classId]?.[c.branch];if(Number.isFinite(Number(branch)))fraction=Number(branch);
     playerHp=Math.min(maxHp,playerHp+Math.max(0,Math.floor(result.dealt*fraction)));
     const reflect=Number(enemy.reflectTurns)>0?.25:(enemy.champion&&enemy.mechanic==="reflect"?.15:0);
     if(reflect>0){conditional=true;playerHp=Math.max(0,playerHp-Math.max(1,Math.round(result.dealt*reflect)));if(Number(enemy.reflectTurns)>0)enemy.reflectTurns=0;}
    }
   };
   if(single>0&&target){hit(target,single,comboScale,true);state.actionIsPrimaryHit=false;}
   if(area>0){for(const enemy of enemies.filter(e=>e.alive&&e.hp>0))hit(enemy,area,enemy===target?comboScale:1,false);state.actionIsPrimaryHit=false;}
   // Match the real proc placement: critical before the extra single hits can arm the Assassin proc.
   if(critical&&c.classId==="assassin")state.nextHitDamageMultiplier=Number(balance.procs.assassin.value)||1.5;
   if(Number(effects.hits)>1&&single>0&&target)for(let n=1;n<Number(effects.hits)&&playerHp>0;n++)hit(target,single,comboScale,true);
   return {dealtByTarget,plateByTarget};
  }
  const baseline=simulate(false),critical=chance>0?simulate(true):baseline,byTarget={};
  // With several hits or interacting targets, all/none critical scenarios are estimates, not mathematical extrema.
  if(chance>0&&(Number(effects.hits)>1||area>0||(single>0&&area>0)))conditional=true;
  const guaranteedCrit=ctx.attackCard&&!!battle.nextHitGuaranteedCrit&&(single>0||area>0)&&!lock&&!deadFromCost,mayCrit=chance>0&&!lock&&!deadFromCost&&(!guaranteedCrit||Number(effects.hits)>1||area>0);
  for(const enemy of battle.enemies||[]){const plain=baseline.dealtByTarget[enemy.index]||0,high=critical.dealtByTarget[enemy.index]||0;byTarget[enemy.index]={damage:plain,critical:high,conditional,mayCrit,armorPartDamage:baseline.plateByTarget[enemy.index]||0,armorPartCritical:critical.plateByTarget[enemy.index]||0};}
  const dexterity=(Number(battle.dexterity)||0)+(Number(effects.dexterity)||0),blockState={...battle,dexterity};
  let block=previewArmor(c,effects,stats,undefined,blockState,treeCache)+Math.round((Number(combo?.blockBonus)||0)*(1+Math.max(0,Number(stats.defense)||0)/100))+Math.max(0,Number(treeCache.ruleCardBlockFlat)||0);
  if(c.classId==="dragonkin"&&cardElement(card,effects)&&cardElement(card,effects)!==String(c.element||"fire"))block+=5;
  if(lock||deadFromCost)block=0;
  return{...plan,reaction:card.reaction||null,byTarget,block,blockConditional:!!combo?.overhealToBlock||conditional,conditional,mayCrit,guaranteedCrit,critChance:chance,deadFromCost,lock};
 }
 function previewEffectSummary(plan,target){
  const effects=plan.effects,price=plan.price,parts=[];
  if(price.isXCost)parts.push("Цена: "+price.cost+" энергии, X="+price.xEnergy);
  if(price.healthCost)parts.push("−"+price.healthCost+" ОЗ"+(plan.deadFromCost?" (летально)":""));
  if(plan.lock)parts.push(plan.lock);
  if(plan.guaranteedCrit)parts.push("Первый крит гарантирован");
  if(plan.lock||plan.deadFromCost)return parts.length?" · "+parts.join(" · "):"";
  const plate=plan.byTarget[target?.index];if(plate?.armorPartDamage||plate?.armorPartCritical)parts.push("Нагрудник: −"+plate.armorPartDamage+(plate.armorPartCritical!==plate.armorPartDamage?" (крит: −"+plate.armorPartCritical+")":""));
  if(plan.reaction?.active)parts.push("Прерывание: "+plan.reaction.label+" · оглушение на 1 действие вместо слабости и добора");
  else if(Number(effects.stun)>0)parts.push("Оглушение на 1 действие");
  const statusLabels={poison:"Яд",bleed:"Кровотечение",burn:"Горение",weak:"Слабость",vulnerable:"Уязвимость"};
  for(const [key,label] of Object.entries(statusLabels)){
   const conditionalBleed=key==="bleed"&&Number(target?.poison)>0?Number(effects.conditionalBleed)||0:0;
   const amount=Math.max(0,(Number(effects.statuses?.[key])||0)+(Number(effects[key])||0)+conditionalBleed);
   if(amount>0){const whole=Math.floor(amount),fraction=amount-whole;parts.push(label+" +"+whole+(fraction>0?" (ещё +1: "+Math.round(fraction*100)+"%)":""));}
  }
  if(Number(plan.combo?.blockCost)>0)parts.push("Расход текущей брони: −"+plan.combo.blockCost);
  const mastery=plan.combo?.list?.find(item=>item.mastery);if(mastery)parts.push("Мастерство: "+mastery.name+" — "+mastery.text);
  if(Number(effects.energy)>0)parts.push("Энергия +"+Number(effects.energy)+" (до лимита)");
  if(Number(effects.draw)>0){const n=Number(effects.draw),whole=Math.floor(n);parts.push("Добор "+whole+(n>whole?" (ещё +1: "+Math.round((n-whole)*100)+"%)":""));}
  if(Number(effects.heal)>0||Number(effects.healPerBleed)>0)parts.push("Лечение "+(Number(effects.heal)>0?"+"+Math.round(engine.cardHealAmount(live(),effects.heal)):"")+(Number(effects.healPerBleed)>0?" за кровотечение":"")+" (до бонусов талантов и лимита ОЗ)");
  return parts.length?" · "+parts.join(" · "):"";
 }
 function cardPreviewDamage(card,target){return previewCardOutcome(card,target)?.byTarget[target?.index]?.damage||0;}
 function previewDamageText(row){if(!row)return "0";const fmt=x=>String(Math.round(x*10)/10);if(row.conditional)return "≈"+fmt(row.damage)+(row.mayCrit&&row.critical!==row.damage?" / с критами ≈"+fmt(row.critical):"");return row.mayCrit&&row.critical!==row.damage?fmt(row.damage)+"–"+fmt(row.critical)+" (крит)":fmt(row.damage);}
 // Presentation-only provenance: retain only the last positive application.
 // Unknown old-save sources intentionally remain unknown; never infer a source from a status value.
 const STATUS_ART={
  poison:["status-poison.png","Яд"],bleed:["status-bleed.png","Кровотечение"],
  burn:["status-fire.png","Горение"],weak:["status-weakness.png","Слабость"],
  vulnerable:["status-vulnerability.png","Уязвимость"],shield:["status-armor.png","Барьер"],
  stunned:["","Оглушение"],reflectTurns:["","Зеркальный барьер"]
 };
 const HERO_STATUS_FIELDS={poison:"poisonStacks",bleed:"playerBleed",weak:"playerWeakTurns"};
 function statusNumber(value){const n=Number(value);return Number.isFinite(n)?Math.max(0,n):0;}
 function statusSourceName(enemy){return String(enemy?.name||balance.mobs?.roles?.[enemy?.role]?.name||enemy?.mobId||"Враг");}
 function cardStatusSource(card){return "Карта «"+String(card?.name||card?.id||"Без названия")+"»";}
 function trackStatusValue(owner,field,value,source){
  if(!owner)return value;
  const before=owner[field];owner[field]=value;recordStatusChange(owner,field,before,source);return value;
 }
 function recordStatusChange(owner,field,previous,source){
  const before=statusNumber(previous),after=statusNumber(owner[field]);
  if(after>before&&typeof source==="string"&&source.trim()){
   if(!owner.statusSources||typeof owner.statusSources!=="object"||Array.isArray(owner.statusSources))owner.statusSources={};
   owner.statusSources[field]={label:source.slice(0,200),amount:after-before,round:Math.max(1,Number(battle?.round)||1)};
  }else if(after===0&&owner.statusSources&&typeof owner.statusSources==="object")delete owner.statusSources[field];
 }
 function statusDescription(side,key,owner,character,rules){
  const hero=side==="hero",field=hero?HERO_STATUS_FIELDS[key]:key;
  if(!STATUS_ART[key]||!field||!owner)return null;
  const value=statusNumber(owner[field]);if(!value)return null;
  const count=String(Number(value.toFixed(2))),ticks=Math.ceil(value),record=owner.statusSources?.[field];
  const timingSummary={burn:"Горение: в конце хода игрока наносит урон, затем снимается."};
  const info={key,name:STATUS_ART[key][1],value,count,source:typeof record?.label==="string"&&record.label.trim()?record.label:"Неизвестен (старое сохранение или неотслеживаемое наложение)",round:statusNumber(record?.round),amount:statusNumber(record?.amount),duration:"",stackLabel:"Стаков: "+count,mechanic:""};
  const percent=n=>String(Number((n*100).toFixed(2))).replace(".",",")+"%";
  if(hero&&(key==="poison"||key==="bleed")){
   rules=engine.playerStatusRules(battle?.stage);
   const poison=key==="poison",per=Math.max(0,Number(poison?(rules?.poison_per_stack_max_hp_fraction??.02):(rules?.bleed_per_stack_max_hp_fraction??.0125)));
   const cap=Math.max(0,Math.min(.25,Number(rules?.combined_max_hp_fraction??.1)));
   const maxStacks=Math.max(1,Math.floor(Number(poison?rules?.poison_max_stacks:rules?.bleed_max_stacks)||(poison?4:3)));
   info.stackLabel="Стаков: "+count+" / "+maxStacks;
   info.duration="До "+ticks+" следующих ходов героя без обновления или очищения.";
   info.mechanic="После всей очереди врагов, перед новым ходом героя: "+percent(per)+" максимального здоровья за стак (с округлением); яд и кровь вместе ограничены "+percent(cap)+" максимального здоровья за эту обработку. Затем снимается по 1 стаку каждого эффекта.";
  }else if(hero&&key==="weak"){
   info.stackLabel="Ходов: "+count;info.duration="Уменьшается на 1 после очереди врагов, перед ходом героя.";
   info.mechanic="Умножает урон карт героя на 0,75 (−25%; не складывается по силе). Статус может закончиться до следующей карты.";
  }else if(!hero&&(key==="poison"||key==="bleed")){
   const lingering=key==="poison"&&character&&treeEffect(character,"rulePoisonLinger")>0;
   info.duration=lingering?"Не спадает за ход врага из-за таланта; до снятия или конца боя.":"До "+ticks+" ходов этого врага без нового наложения.";
   info.mechanic="В начале собственного хода врага яд и кровотечение вместе отнимают ОЗ напрямую, минуя барьер. Базовый урон равен сумме стаков; "+(character?.classId==="assassin"&&character?.branch==="poison"?"ветка «Яд» усиливает обе составляющие на 50%, общий результат округляется.":"общий результат округляется.")+" "+(lingering?"Яд при активном таланте сохраняет стаки.":"После обработки снимается 1 стак этого эффекта.");
  }else if(key==="burn"){
   info.duration="До конца ближайшего хода игрока (если цель выживет).";
   info.mechanic=timingSummary.burn+" Наносит огненный урон с базой "+count+"; сопротивления, уязвимость, барьер и ограничения босса могут изменить фактический урон. Затем весь эффект снимается.";
  }else if(key==="weak"){
   info.stackLabel="Ходов: "+count;info.duration="До "+ticks+" ходов этого врага; уменьшается на 1 по его ходу.";
   info.mechanic="Сила обычного удара этого врага ×0,75 (−25%; не складывается по силе).";
  }else if(key==="vulnerable"){
   info.stackLabel="Ходов: "+count;info.duration="До "+ticks+" ходов этого врага; уменьшается на 1 по его ходу.";
   info.mechanic="В обычном расчёте входящего урона применяется множитель ×1,5 (+50%; не складывается по силе). Прямой тик яда/крови не усиливается.";
  }else if(key==="stunned"){
   info.stackLabel="Пропуск хода: 1";info.duration="До следующего собственного хода врага.";
   info.mechanic="Пропускает следующее действие, но яд и кровь срабатывают до оглушения. Повторное оглушение не складывается.";
  }else if(key==="shield"){
   info.stackLabel="Барьер: "+count+" ОЗ";info.duration="Пока барьер не израсходован или бой не окончен.";
   info.mechanic="Поглощает рассчитанный входящий урон до здоровья. Прямой тик яда и кровотечения проходит мимо барьера.";
  }else if(key==="reflectTurns"){
   info.stackLabel="Заряд: "+count;info.duration="До следующего удара с фактическим уроном.";
   info.mechanic="Возвращает герою 25% фактически нанесённого урона (минимум 1 ОЗ), затем снимается.";
  }
  return info;
 }
 function combatStatusMarkup(side,key,owner,index){
  const info=statusDescription(side,key,owner,live(),balance.combat?.turn_based?.status_damage);
  if(!info)return "";
  const icon=STATUS_ART[key][0],symbol=key==="stunned"?"✦":"◈";
  return '<button type="button" class="new-enemy-status tb-combat-status" data-combat-status="'+key+'" data-status-side="'+side+'"'+(side==="enemy"?' data-status-index="'+Number(index)+'"':'')+' aria-haspopup="dialog" aria-label="'+esc(info.name+" · "+info.stackLabel+" · подробнее")+'">'+(icon?'<img class="new-enemy-status-icon" src="./art/assets/'+icon+'" alt="">':'<span class="tb-combat-status-symbol" aria-hidden="true">'+symbol+'</span>')+'<b class="tb-combat-status-count">'+esc(info.count)+'</b></button>';
 }
 function closeStatusTooltip(overlay=document.querySelector(".tb-status-tooltip-overlay"),restoreFocus=true){
  if(!overlay)return;
  const data=overlay.dataset;overlay.remove();
  if(restoreFocus&&screen==="battle")root.querySelector('[data-combat-status="'+data.statusKey+'"][data-status-side="'+data.statusSide+'"]'+(data.statusSide==="enemy"?'[data-status-index="'+Number(data.statusIndex)+'"]':""))?.focus({preventScroll:true});
 }
 function refreshStatusTooltip(){
  const o=document.querySelector(".tb-status-tooltip-overlay");if(!o)return;
  if(screen!=="battle"||!battle){closeStatusTooltip(o,false);return;}
  const side=o.dataset.statusSide,key=o.dataset.statusKey,index=Number(o.dataset.statusIndex);
  const target=side==="hero"?battle:(battle.enemies||[]).find(e=>e.index===index&&e.alive&&e.hp>0);
  const info=statusDescription(side,key,target,live(),balance.combat?.turn_based?.status_damage);
  if(!info){closeStatusTooltip(o,false);return;}
  const content=o.querySelector("[data-status-tooltip-content]");if(!content)return;
  const signature=JSON.stringify(info);if(o.dataset.signature===signature)return;o.dataset.signature=signature;
  content.innerHTML='<h2 id="tbCombatStatusTitle">'+esc(info.name)+'</h2><p class="tb-status-owner">'+esc(side==="hero"?(live()?.name||"Герой"):statusSourceName(target))+'</p><dl><div><dt>Количество</dt><dd>'+esc(info.stackLabel)+'</dd></div><div><dt>Длительность</dt><dd>'+esc(info.duration)+'</dd></div><div><dt>Последнее наложение</dt><dd>'+esc(info.source)+(info.round?' · раунд '+info.round:'')+(info.amount?' · +'+esc(String(Number(info.amount.toFixed(2)))):'')+'</dd></div></dl><p>'+esc(info.mechanic)+'</p>';
 }
 function showStatusTooltip(side,key,index){
  if(screen!=="battle"||!battle||!(side==="hero"||side==="enemy")||!STATUS_ART[key])return;
  const target=side==="hero"?battle:(battle.enemies||[]).find(e=>e.index===Number(index)&&e.alive&&e.hp>0);
  if(!statusDescription(side,key,target,live(),balance.combat?.turn_based?.status_damage))return;
  closeStatusTooltip(undefined,false);
  const o=document.createElement("div");o.className="tb-status-tooltip-overlay tb-combat-status-overlay";o.dataset.statusSide=side;o.dataset.statusKey=key;o.dataset.statusIndex=String(index??"");
  o.innerHTML='<section class="tb-status-tooltip" role="dialog" aria-modal="true" aria-labelledby="tbCombatStatusTitle"><div data-status-tooltip-content></div><button type="button" class="tb-event-choice" data-status-tooltip-close>ПОНЯТНО</button></section>';
  document.body.appendChild(o);refreshStatusTooltip();
  o.addEventListener("click",e=>{if(e.target===o||e.target.closest("[data-status-tooltip-close]")){e.preventDefault();e.stopPropagation();closeStatusTooltip(o);}});
  o.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();closeStatusTooltip(o);}else if(e.key==="Tab"){e.preventDefault();o.querySelector("[data-status-tooltip-close]")?.focus();}});
  o.querySelector("[data-status-tooltip-close]")?.focus({preventScroll:true});
 }
 function showCardInspect(index){if(battle?.pendingCardChoice)return;const c=live(),card=c?.hand?.[Number(index)];if(!card||!battle)return;const target=(battle.enemies||[]).find(x=>x.index===battle.targetIndex&&x.alive&&x.hp>0),plan=previewCardOutcome(card,target),effects=plan.effects,damage=previewDamageText(plan.byTarget[target?.index]),description=card.isUpgraded?(card.upgradedDescription||card.description||""):(card.description||"");document.querySelector(".tb-card-inspect-overlay")?.remove();const o=document.createElement("div");o.className="tb-card-inspect-overlay";o.innerHTML='<section class="tb-card-inspect-modal" role="dialog" aria-modal="true"><div class="tb-eyebrow">ПОДРОБНОЕ ОПИСАНИЕ</div><article class="v2-card '+esc(displayCardType(card,effects))+' rarity-'+esc(card.rarity||"common")+(card.isUpgraded?" is-upgraded":"")+'"><span class="tb-card-art-frame"><img src="'+esc(cardArtPath(card))+'" alt=""></span><span class="card-cost">'+(plan.price.isXCost?"X":plan.price.cost)+'</span><b class="card-name">'+esc(card.name)+(card.isUpgraded?' <i class="tb-card-upgrade-mark">+</i>':"")+'</b><small class="card-type">'+esc(cardRarityLabel(card).toUpperCase())+(card.isUpgraded?" · УЛУЧШЕНА":"")+'</small><p class="card-desc">'+esc(cardDescriptionWithTraits(card,description))+'</p></article><p class="tb-card-inspect-live">Сейчас: <b>'+esc(handPrimaryText(card,plan,target))+'</b>'+esc(previewEffectSummary(plan,target))+'</p><p>'+((Number(effects.damage)>0||Number(effects.damageAll)>0||Number(effects.damagePerEnergy)>0||Number(effects.damagePerPoison)>0||Number(effects.damagePerBleed)>0||Number(effects.damageMissingHp)>0||Number(effects.damagePerCardPlayed)>0)?("Урон по выбранной цели: <b>"+damage+"</b>"+(plan.conditional?" · зависит от порядка ударов и эффектов":"")+(plan.guaranteedCrit?" · первый крит гарантирован":"")+(plan.mayCrit?" · шанс случайного крита "+Math.round(plan.critChance*100)+"%":"")):"")+'</p>'+((cardChoiceOptions(card,c,target,battle).length>1)?'<div style="font-size:13px;line-height:1.5">'+cardChoiceOptions(card,c,target,battle).map(option=>'<p><b>'+esc(option.label)+':</b> '+esc(cardChoiceSummary(previewCardOutcome(card,target,null,false,option.id),target))+'</p>').join('')+'</div>':'')+'<button type="button" class="tb-event-choice" data-card-inspect-close>ЗАКРЫТЬ</button></section>';document.body.appendChild(o);o.addEventListener("click",e=>{if(e.target===o||e.target.closest("[data-card-inspect-close]")){o.remove();cardLongPressTriggered=false;}});}
 function showCardDamagePreview(index,previewTarget=battle?.targetIndex){
  if(!battle||battle.actor?.type!=="player")return;const c=live(),card=c?.hand?.[index];if(!card)return;
  const selected=(battle.enemies||[]).find(x=>x.index===previewTarget&&x.alive&&x.hp>0),plan=previewCardOutcome(card,selected);if(!plan)return;
  const targets=Number(plan.effects.damageAll)>0?(battle.enemies||[]).filter(x=>x.alive&&x.hp>0):selected?[selected]:[];
  for(const target of targets){const node=root.querySelector('.new-enemy-item[data-target="'+target.index+'"]');if(!node)continue;let preview=node.querySelector(".v2-damage-preview");if(!preview){preview=document.createElement("div");preview.className="v2-damage-preview";node.appendChild(preview);}const row=plan.byTarget[target.index],choices=cardChoiceOptions(card,c,target,battle);if(choices.length>1){preview.textContent=choices.map(option=>{const p=previewCardOutcome(card,target,null,false,option.id);return option.label+": "+(p?.lock||previewDamageText(p?.byTarget[target.index]));}).join(" / ");preview.classList.remove("lethal");continue;}preview.textContent=plan.lock?plan.lock:plan.deadFromCost?"Цена: смерть":(row?.damage>0||row?.critical>0)?"−"+previewDamageText(row)+" ОЗ":"БЕЗ УРОНА";preview.classList.toggle("lethal",!plan.conditional&&!plan.lock&&!plan.deadFromCost&&row?.damage>=target.hp);}
 }
 function clearCardDamagePreview(){root.querySelectorAll(".v2-damage-preview").forEach(node=>node.remove());}
 const BOSS_PHASE_PRESENTATION=Object.freeze({
  "abyss-queen":{icon:"✦",phases:["Трон Бездны","Зов свиты","Ядовитая ярость","Последний яд"],accent:"#b582ed"},
  "ash-patriarch":{icon:"♨",phases:["Пепельная печать","Восстание пепла","Огненная ярость","Последнее пламя"],accent:"#efac69"},
  "bone-colossus":{icon:"◆",phases:["Костяной заслон","Костяная свита","Гнев колосса","Последний раскол"],accent:"#e0cba7"},
  "ice-abbot":{icon:"❄",phases:["Ледяная клятва","Холодная свита","Морозная ярость","Последний лёд"],accent:"#87d8f8"},
  "mirror-executioner":{icon:"◇",phases:["Зеркальный суд","Осколки зеркала","Ярость палача","Последний приговор"],accent:"#c8d2f6"},
  "root-titan":{icon:"✿",phases:["Древние корни","Зов корней","Гнев земли","Последний корень"],accent:"#b4ce80"},
  "soul-devourer":{icon:"☾",phases:["Голод душ","Свита душ","Ненасытная ярость","Последняя душа"],accent:"#91d5bd"},
  "void-hunter-boss":{icon:"✧",phases:["Тихая охота","Охотничья свита","Ярость охоты","Последняя добыча"],accent:"#9b93e1"},
  "crimson-regent":{icon:"♦",phases:["Багровая печать","Кровавая свита","Кровавая ярость","Последняя кровь"],accent:"#fb8b91"},
  "heart-of-tower":{icon:"♜",phases:["Пульс Башни","Стражи сердца","Гнев Башни","Последний удар"],accent:"#efbf76"}
 });
 function bossArchetypeForStage(stage,target){
  const gate=engine.gateFor?.(target,stage);
  if(gate)return gate;
  const roster=balance.bosses.archetypes||[],bossNo=Math.max(0,Math.floor((Number(stage)||1)/(Number(balance.map?.boss_every)||10))-1);
  return roster[bossNo%Math.max(1,roster.length)]||{id:"warden",name:"Босс",pattern:["heavy","guard","double"]};
 }
 function bossProfile(target,stage=battle?.stage){
  const archetype=bossArchetypeForStage(stage,target),theme=archetype.cycles?archetype:BOSS_PHASE_PRESENTATION[archetype.id]||{icon:"♛",phases:["Страж","Свита","Ярость","Последний рубеж"],accent:"#e5ad76"};
  const name=String(target?.name||"").trim();
  return{...theme,id:archetype.id,name:name&&name!=="Босс"?name:archetype.name||"Босс",styleName:archetype.name||"Босс"};
 }
 function bossReactionEnabled(c,state=battle){return !!state&&!state.guildRaid&&!state.dailyBoss&&!state.towerFloor&&!state.endlessChallenge&&!c?.run?.stage?.temporaryEncounterType&&!c?.run?.stage?.autoReplay&&!c?.run?.dailyChallengeActive;}
 function bossReactionGuide(target,c=live(),state=battle){
  return bossReactionEnabled(c,state)?window.TowerboundCombatDepth?.BOSS_REACTIONS?.[bossArchetypeForStage(state.stage,target).id]||null:null;
 }
 function bossReactionText(outcome,enemyList){
  if(!outcome)return null;
  let label=outcome.name,detail=outcome.detail;
  const ally=(enemyList||[]).find(e=>e.index===outcome.targetIndex&&e.alive&&e.hp>0);
  switch(outcome.type){
   case "boss_poison":label+=" · Яд +1";break;
   case "boss_bleed":label+=" · Кровь +1";break;
   case "boss_quake":label+=" · Кровь +2";break;
   case "boss_hex":label+=" · Слабость";break;
   case "boss_heavy":label+=" · Мощный удар";break;
   case "boss_double":label+=" · Два удара";break;
   case "boss_drain":label+=" · Вампиризм";break;
   case "boss_adaptive_shell":label+=" · Щит +"+outcome.amount;detail+=" Сейчас: +"+outcome.amount+" щита, без атаки.";break;
   case "boss_adaptive_rally":
   case "boss_adaptive_mend":{const healing=outcome.type==="boss_adaptive_mend",effect=healing?"Лечение":"Щит";label+=ally?" · "+effect+" +"+outcome.amount:" · нет цели";detail+=ally?" Цель: "+enemySupportName(ally)+". "+effect+" +"+outcome.amount+". Если союзник погибнет, действие пропадёт.":" Объявленная цель потеряна, действие будет пропущено.";break;}
   case "boss_adaptive_purge":{const names={poison:"яд",bleed:"кровотечение",weak:"слабость",vulnerable:"уязвимость"};label+=" · Очищение";detail+=" Снимет после тика: "+Object.entries(outcome.remove||{}).map(([k,n])=>(names[k]||k)+" до "+n).join(", ")+". Без атаки.";break;}
   case "boss_adaptive_veil":label+=" · Зеркало";detail+=" Отражение 25% одного следующего удара. Сними его слабым ударом. Без атаки.";break;
   case "boss_adaptive_jam":label+=" · "+(CARD_DATABASE[outcome.cardId]?.name||"Помеха");detail+=" Карта «"+(CARD_DATABASE[outcome.cardId]?.name||"Помеха")+"» исчезнет после боя. Без атаки.";break;
  }
  return{label,detail};
 }
 function bossPhaseTitle(target,phase=target?.phase){const profile=bossProfile(target);return profile.phases[Math.max(0,Math.min(3,(Number(phase)||1)-1))];}
 function bossDeadlineLeft(target,state=battle){
  const global=Math.max(0,16-(Number(state?.bossTurns)||0)),phase4=Number(target?.phase)===4&&state?.bossDeadlineTurns!=null?Math.max(0,Number(state.bossDeadlineTurns)-(Number(state.playerTurnCount)||0)):Infinity;
  return Math.min(global,phase4);
 }
 function bossPhaseMarkup(target){
  const profile=bossProfile(target),phase=Math.max(1,Number(target.phase)||1),left=bossDeadlineLeft(target),title=bossPhaseTitle(target,phase),globalLeft=Math.max(0,16-(Number(battle.bossTurns)||0)),phaseLeft=phase===4&&battle.bossDeadlineTurns!=null?Math.max(0,battle.bossDeadlineTurns-(Number(battle.playerTurnCount)||0)):Infinity,
  warning=globalLeft<=1?"СМЕРТЬ на следующем ходу босса":phaseLeft<=1?"СМЕРТЬ в конце этого раунда":"До смерти: "+left+" ход. · лимит 16 ходов босса";
  const plate=bossPlateState(target),plateLabel=plate?(plate.armorPartBroken?"Нагрудник разрушен · защита −50%":"Костяной нагрудник "+plate.armorPartHp+"/"+plate.armorPartMax):bonePlateEligible(target,battle)&&phase<2?"Фаза 2: нагрудник":"";
  const phaseInfo=["70% ОЗ: 2-я фаза, 2 прислужника и щит","40% ОЗ: 3-я фаза, мощный удар и слабость","10% ОЗ: 4-я фаза, ещё "+Math.max(1,Number((balance.bosses.phases||[]).find(p=>p.phase===4)?.player_turn_deadline??4))+" хода до поражения","Победи до конца срока, иначе поражение"][phase-1]||"";
  const plateDetail=plateLabel+(plate&&!plate.armorPartBroken?" · сначала обычный щит":"");
  const reaction=bossReactionGuide(target),details=profile.name+(profile.name!==profile.styleName?" · Стиль: "+profile.styleName:"")+" · Фаза "+phase+" / "+(target.maxPhases||4)+" · "+title+" · "+warning+" · "+phaseInfo+" · 16-й ход босса убивает независимо от брони и оглушения."+(plateDetail?" · "+plateDetail:"")+(reaction?" · "+reaction.name+": "+reaction.hint:"");
  return '<div class="tb-boss-phase" data-boss-urgent="'+(left<=1?'true':'false')+'" aria-label="'+esc(details)+'" title="'+esc(details)+'"><b>'+profile.icon+' ФАЗА '+phase+' / '+(target.maxPhases||4)+' · '+esc(title)+'</b><small>'+esc(warning)+'</small><small>'+esc(phaseInfo)+'</small>'+(plateLabel?'<small data-boss-armor-part="'+(plate?(plate.armorPartBroken?"broken":"active"):"pending")+'" title="'+esc(plateDetail)+'">'+esc(plateLabel)+'</small>':'')+'</div>';
 }
 function bossDotDamage(enemy,c){
  const damage=Math.max(0,Number(enemy.poison)||0)+Math.max(0,Number(enemy.bleed)||0);
  return damage>0?Math.max(1,Math.round(damage*(c.classId==="assassin"&&c.branch==="poison"?1.5:1))):0;
 }
 // Detached forecast: end-turn burn/dots occur before the intent is selected again;
 // poison/bleed on the boss's own turn occur after selection, before its strike(s).
 // Preserve the actual phase, patterns, armor and action order in the live resolver.
 function forecastBossIntent(enemy,c,state=battle){
  const enemies=(state.enemies||[]).map(e=>({...e})),copy=enemies.find(e=>e.index===enemy.index)||{...enemy},sim={...state,enemies,actionDamageLedger:{},actionIsPrimaryHit:false};
  let uncertain=false,bossDamage=Math.max(0,Number(state.bossBreak)||0),surge=!!enemy.phaseSurgePending,deadline=state.bossDeadlineTurns,adds=!!state.bossAddsSummoned;
  const initial=Math.max(1,Number(copy.phase)||1);
  function updatePhase(afterOwnTick){
   if(copy.hp<=0)return;
   const old=Math.max(1,Number(copy.phase)||1),phase=Math.max(1,Number(engine.bossPhaseInfo(copy.hp,copy.maxHp).phase)||1);
   if(phase>old){if(old<2&&phase>=2)adds=true;if(old<3&&phase>=3)surge=true;
    if(old<4&&phase>=4){const cfg=(balance.bosses.phases||[]).find(x=>Number(x.phase)===4)||{};deadline=(Number(state.playerTurnCount)||0)+Math.max(1,Number(cfg.player_turn_deadline??balance.bosses.player_turn_deadline??4))+(afterOwnTick?1:0);}
    restorePhaseBarrier(copy,sim,old,phase);
   }copy.phase=phase;
  }
  function hit(target,damage,type){
   if(!target||target.hp<=0)return;
   const result=planTargetDamage(target,damage,type,sim);target.hp=result.hp;target.shield=result.shield;target.mirrorRound=result.mirrorRound;if(result.armorPartMax)Object.assign(target,{armorPartMax:result.armorPartMax,armorPartHp:result.armorPartHp,armorPartBroken:result.armorPartBroken});
   if(target.type==="boss"){sim.actionDamageLedger[target.index]=result.used+result.dealt;if(target.index===enemy.index){bossDamage+=result.dealt;updatePhase(false);}}
   if(result.dealt>0&&(Number(target.reflectTurns)>0||target.champion&&target.mechanic==="reflect"))uncertain=true;
   if(target!==copy&&target.hp<=0){uncertain=true;target.alive=false;}
  }
  if(state.isPlayerTurn&&!state.enemyQueueState){
   for(const e of enemies.filter(e=>e.alive&&e.hp>0&&Number(e.burn)>0))hit(e,Math.max(0,Number(e.burn)||0),"fire");
   const dots=Array.isArray(state.dots)?state.dots:(state.dot?[state.dot]:[]);
   for(const dot of dots)if(Number(dot?.ticks)>0){const index=Number.isFinite(Number(dot.targetIndex))?Number(dot.targetIndex):Number(state.targetIndex);hit(enemies.find(e=>e.alive&&e.hp>0&&Number(e.index)===index),dot.damage,"dark");}
   if(copy.hp>0&&bossDamage>=Math.max(1,Number(copy.maxHp)||1)*.2)copy.stunned=true;
  }
  const selectionPhase=Math.max(1,Number(copy.phase)||1),selectionSurge=surge,selectionAdds=adds;
  const ownDot=bossDotDamage(copy,c);
  if(ownDot>0&&copy.hp>0){copy.hp=Math.max(0,copy.hp-ownDot);updatePhase(true);}
  const attackPhase=Math.max(1,Number(copy.phase)||1),fatalTurn=copy.hp>0&&(Number(state.bossTurns)||0)>=15;
  const fatalDeadline=copy.hp>0&&attackPhase===4&&deadline!=null&&(Number(state.playerTurnCount)||0)+1>=Number(deadline);
  return{enemy:copy,selectionPhase,selectionSurge,selectionAdds,attackAdds:adds,attackPhase,fatalTurn,fatalDeadline,uncertain,phaseBefore:initial,phaseChange:selectionPhase!==initial||attackPhase!==selectionPhase,surgeDeferred:surge&&!selectionSurge,bossDamage};
 }
 function bossIntentEffects(intent,forecast){
  const details=[];
  if(intent.type==="boss_guard")details.push("Щит +"+(Number(intent.amount)||0)+" · без атаки"+(bossPlateState(forecast?.enemy)?.armorPartBroken?" · нагрудник разрушен":""));
  if(intent.type==="boss_mirror")details.push("Следующий удар отразит 25% урона");
  if(intent.type==="boss_summon")details.push(forecast?.attackAdds?"Призыв исчерпан; босс атакует":"Призыв двух прислужников + атака");
  if(intent.type==="boss_poison")details.push("Яд +1 (до лимита)");
  if(intent.type==="boss_bleed"||intent.type==="boss_quake")details.push("Кровотечение +"+(intent.type==="boss_quake"?2:1)+" (до лимита)");
  if(intent.type==="boss_hex")details.push("Слабость до 2 ходов");
  if(intent.type==="boss_drain")details.push("Лечение за 50% первого нанесённого урона");
  if(intent.bossReactionDetail)details.push(intent.bossReactionDetail);
  if(intent.bossReactionId&&forecast?.selectionSurge)details.push("Приём уже объявлен; ярость отложена.");
  if(forecast?.attackPhase>=3&&!window.TowerboundCombatDepth?.NON_ATTACK.has(intent.type))details.push("Дополнительное ослабление героя");
  if(forecast?.phaseChange)details.push("Эффекты: фаза "+forecast.phaseBefore+" → "+forecast.attackPhase);
  if(forecast?.surgeDeferred)details.push("Ярость подготовится к следующему ходу");
  if(forecast?.uncertain)details.push("Итог зависит от эффектов в конце хода");
  if(forecast?.fatalDeadline)details.push("Если босс останется в фазе 4, в конце хода время истечёт");
  if(forecast?.fatalTurn)details.push("Наступит смертельная ярость до атаки, даже при оглушении");
  return details.join(" · ");
 }
 function enemyIntentHits(target,action){
  const c=live(),type=action||target.intent?.type||"attack";
  if(target.type==="boss"&&(!action||action===target.intent?.type)&&Array.isArray(target.intent?.hits))return target.intent.hits.slice();
  const preview=target.type==="boss"?forecastBossIntent(target,c):null,foe=preview?.enemy||target;
  if(preview&&(foe.hp<=0||preview.fatalTurn))return [];
  if(["adaptive_brace","adaptive_cleanse"].includes(type))return [];
  const raw=enemyStrike(c,foe,type,(Number(target.turnsTaken)||0)+1);
  return window.TowerboundCombatDepth.strikeSequence(foe,type,raw).map(hit=>mitigatedStrike(c,foe,hit,1,engine.getCombatStats(c)));
 }
 function enemyIntentDamage(target,action){return enemyIntentHits(target,action).reduce((total,hit)=>total+hit,0);}
 function enemyIntentText(target){return target?.intent?.label||target?.telegraph?.label||(target?"⚔ "+enemyIntentDamage(target):"Ожидает");}
 function healTarget(enemy,enemies,preferredIndex){
  const candidates=(enemies||[]).filter(x=>x.alive&&x.hp>0&&x.index!==enemy.index&&x.hp<x.maxHp);
  return candidates.find(x=>preferredIndex!=null&&x.index===preferredIndex)||candidates.sort((a,b)=>a.hp/a.maxHp-b.hp/b.maxHp)[0]||null;
 }
 function enemySupportName(enemy){return statusSourceName(enemy);}
 function enemyActionBaseLabel(intent){
  if(intent.type==="sabotage")return "🃏 "+(CARD_DATABASE[intent.cardId]?.name||"Помеха");
  if(intent.phaseSurge)return "💥 Ярость";
  const labels={adaptive_feint:"⚔ Обход 25% брони",adaptive_brace:"🛡 Стойка",adaptive_cleanse:"✦ Очищение",attack:"⚔",bleed:"🩸 Кровь +1",poison:"☠ Яд +1",defend:"🛡 Защита",summon_minion:"☠ Призыв",shield_ally:"🧱 Щит",heal:"💚 Лечение",boss_heavy:"💥 Удар",boss_double:"⚔ Двойной",boss_bleed:"🩸 Кровь",boss_hex:"🌑 Проклятие",boss_guard:"🛡 Щит +"+(Number(intent.amount)||0),boss_drain:"🩸 Вампиризм",boss_summon:"☠ Призыв",boss_mirror:"🪞 Зеркало",boss_quake:"🌋 Сотрясение",boss_poison:"☠ Яд"};
  return labels[intent.type]||"⚔";
 }
 function mobAdaptivePlan(c,state){
  const disabled=!state||state.guildRaid||state.dailyBoss||state.towerFloor||state.endlessChallenge||c?.run?.dailyChallengeActive||c?.run?.stage?.temporaryEncounterType||(typeof trainingSession!=="undefined"&&trainingSession);
  if(disabled)return {};
  const round=Math.max(1,Number(state.round)||1);
  if(state.adaptiveMobPlan?.round===round&&state.adaptiveMobPlan.choices&&typeof state.adaptiveMobPlan.choices==="object"&&!Array.isArray(state.adaptiveMobPlan.choices))return state.adaptiveMobPlan.choices;
  if(state.isPlayerTurn===false||state.enemyQueueState||state.actor?.type!=="player")return {};
  // A legacy/incomplete save can be restored after the hero already played
  // cards. Start new adaptation next round rather than changing the shown threat.
  if(Number(state.cardsPlayedThisTurn)>0||(state.turnCards||[]).length){state.adaptiveMobPlan={round,choices:{}};return state.adaptiveMobPlan.choices;}
  const choices=window.TowerboundTactics?.planAdaptiveMobs?.({stage:state.stage,enemies:state.enemies,history:state.lastPlayerTactics})||{};
  for(const enemy of state.enemies||[]){const chosen=choices[enemy.index];if(chosen)enemy.adaptiveLastPlannedTurn=chosen.turn;}
  state.adaptiveMobPlan={round,choices};return choices;
 }
 function planEnemyIntents(){
  if(!battle)return;
  const c=live(),D=window.TowerboundCombatDepth,enemyList=battle.enemies||[],mobPlan=mobAdaptivePlan(c,battle);
  const labelHits=hits=>hits.map(x=>Math.max(0,x)).join("+");
  const inEnemyQueue=!!battle.enemyQueueState&&!battle.isPlayerTurn;
  const remaining=inEnemyQueue?new Set((battle.enemyQueueState.indices||[]).slice(Math.max(0,Number(battle.enemyQueueState.cursor)||0))):null;
  for(const enemy of enemyList){
   if(!enemy.alive||enemy.hp<=0){enemy.intent=null;continue;}
   const prior=enemy.intent,turn=(Number(enemy.turnsTaken)||0)+1;
   // An action type has already been announced before the hero ended the turn.
   // Deaths, poison, healing and freed slots may change conditions, never the chosen action.
   if(inEnemyQueue&&!remaining.has(enemy.index)&&prior)continue;
   if(inEnemyQueue&&prior?.turn!=null&&Number(prior.turn)<turn)continue;
   const frozen=inEnemyQueue&&prior&&(prior.turn==null||Number(prior.turn)===turn);
   let intent=frozen?{...prior,turn}:{type:"attack",turn,label:"⚔"};
   const bossForecast=enemy.type==="boss"?forecastBossIntent(enemy,c):null;
   if(enemy.type==="boss")enemy.bossArchetype=bossArchetypeForStage(battle.stage,enemy).id;
   if(!frozen&&enemy.type==="boss"){
    const archetype=bossArchetypeForStage(battle.stage,enemy);
    const phase=bossForecast.selectionPhase,pattern=archetype.cycles?.[phase-1]||window.TowerboundCombatDepth.bossPattern(archetype,phase,balance.bosses.phases),phaseSurge=bossForecast.selectionSurge;
    const chosen=D.planBossReaction?.(archetype.id,{enabled:bossReactionEnabled(c,battle),enemy,enemies:enemyList,turn,phase,phaseSurge,fatal:bossForecast.fatalTurn||bossForecast.fatalDeadline,history:battle.lastPlayerTactics});
    if(chosen)enemy.bossReactionPlan=chosen;
    if(chosen?.type){intent={type:chosen.type,turn,bossReactionId:chosen.profileId,targetIndex:chosen.targetIndex,phaseSurge:false,label:"♛ Приём"};}
    else{
     const action=phaseSurge?"heavy":pattern[(turn-1)%pattern.length];
     const labels={heavy:"💥 Удар",double:"⚔ Двойной",bleed:"🩸 Кровь",hex:"🌑 Проклятие",guard:"🛡 Щит",drain:"🩸 Вампиризм",summon:"☠ Призыв",mirror:"🪞 Зеркало",quake:"🌋 Сотрясение",poison:"☠ Яд"};
     intent={type:"boss_"+action,turn,phaseSurge,label:phaseSurge?"💥 Ярость":labels[action]||"♛ Атака"};
     if(action==="guard"){intent.amount=bossGuardAmount(bossForecast.enemy);intent.label+=" +"+intent.amount;}
    }
   }else if(!frozen&&enemy.role==="saboteur"&&!mobPlan[enemy.index]){
    const cardId=D.stableSabotage(prior,turn,gameRandom),card=CARD_DATABASE[cardId];
    intent={type:"sabotage",turn,cardId,label:"🃏 "+(card?.name||"Помеха")};
   }else if(!frozen&&enemy.role==="healer"&&!enemy.provoked&&turn%2===0){
    const ally=healTarget(enemy,enemyList);
    if(ally){const amount=Math.min(ally.maxHp-ally.hp,Math.round(ally.maxHp*.2));intent={type:"heal",turn,targetIndex:ally.index,amount,label:"💚 +"+amount};}
   }else if(!frozen&&enemy.role==="bleed"){intent={type:"bleed",turn,label:"🩸 Кровь +1"};}
   else if(!frozen&&(enemy.mechanic==="poison"||enemy.role==="poison")){intent={type:"poison",turn,label:"☠ Яд +1"};}
   else if(!frozen&&enemy.role==="tank"&&turn%3===0){intent={type:"defend",turn,label:"🛡 Защита"};}
   if(!frozen&&window.TowerboundTactics?.willSummonNext(enemy,enemyList))intent={type:"summon_minion",turn,label:"☠ Призыв"};
   else if(!frozen&&window.TowerboundTactics?.willShieldNext(enemy,enemyList))intent={type:"shield_ally",turn};
   if(!frozen&&enemy.type!=="boss"&&mobPlan[enemy.index]?.turn===turn)intent={...mobPlan[enemy.index]};
   if(intent.adaptive)intent.adaptiveDetails=window.TowerboundTactics?.ADAPTIVE_HELP?.[intent.adaptive]?.text||"";
   if(intent.type==="boss_guard"&&bossForecast)intent.amount=bossGuardAmount(bossForecast.enemy);
   intent.label=enemyActionBaseLabel(intent);
   if(intent.adaptive&&["heal","shield_ally","adaptive_brace","adaptive_cleanse"].includes(intent.type)){
    const info=window.TowerboundTactics.adaptiveSupport(intent,enemy,enemyList),ally=info.target,amount=info.amount;
    intent.amount=amount;intent.announcedTargetIndex=intent.targetIndex;
    const supportLabel=intent.type==="heal"?"💚 Лечение":intent.type==="adaptive_cleanse"?"✦ Очищение":intent.type==="adaptive_brace"?"🛡 Стойка":"🧱 Прикрытие";
    const effect=intent.type==="adaptive_cleanse"?(intent.status==="poison"?" яд":" кровь"):"";
    intent.label=amount>0? supportLabel+" "+(effect?"−":"+")+amount+effect+(ally===enemy?"":" → "+enemySupportName(ally)) : supportLabel+" · сорвано";
   }else if(intent.type==="heal"||intent.type==="shield_ally"){
    const oldTarget=intent.targetIndex,announced=frozen?(intent.announcedTargetIndex??oldTarget):undefined;
    const ally=intent.type==="heal"?healTarget(enemy,enemyList,frozen?oldTarget:undefined):window.TowerboundTactics?.shieldTarget({...enemy,turnsTaken:turn},enemyList,frozen?oldTarget:undefined);
    intent.targetIndex=ally?.index??null;
    intent.announcedTargetIndex=announced??intent.targetIndex;
    intent.amount=ally?(intent.type==="heal"?Math.min(ally.maxHp-ally.hp,Math.round(ally.maxHp*.2)):Math.max(1,Math.round((Number(ally.maxHp)||1)*.2))):0;
    intent.label=ally?((intent.type==="heal"?"💚 +":"🧱 Щит +")+intent.amount+" → "+enemySupportName(ally)):"✦ Нет цели";
   }
   if(intent.type==="summon_minion"&&!window.TowerboundTactics?.willSummonNext(enemy,enemyList))intent.label="☠ Нет места для призыва";
   const forecastEnemy=bossForecast?.enemy||enemy;
   if(bossForecast){
    if(intent.bossReactionId){const reaction=D.bossReactionOutcome?.(enemy.bossReactionPlan,bossForecast.enemy,enemyList),text=bossReactionText(reaction,enemyList);if(text){intent.label=text.label;intent.bossReactionDetail=text.detail;intent.amount=reaction.amount;}}
    if(intent.type==="boss_summon")intent.label=bossForecast.attackAdds?"Удар · без призыва":"☠ Призыв +2";
    intent.bossPhase=bossForecast.attackPhase;intent.bossPhaseChange=bossForecast.phaseChange;intent.bossUncertain=bossForecast.uncertain;
    intent.bossFatal=!!(bossForecast.fatalTurn||bossForecast.fatalDeadline);intent.bossDetails=bossIntentEffects(intent,bossForecast);
   }
   const hits=(bossForecast&&(forecastEnemy.hp<=0||bossForecast.fatalTurn)||["adaptive_brace","adaptive_cleanse"].includes(intent.type))?[]:window.TowerboundCombatDepth.strikeSequence(forecastEnemy,intent.type,enemyStrike(c,forecastEnemy,intent.type,turn)).map(hit=>mitigatedStrike(c,{...forecastEnemy,intent},hit,1,engine.getCombatStats(c)));
   intent.damage=hits.reduce((sum,hit)=>sum+hit,0);intent.hits=hits;
   if(bossForecast?.fatalTurn)intent.label="☠ ЯРОСТЬ · СМЕРТЬ";
   else if(bossForecast&&forecastEnemy.hp<=0)intent.label="☠ Эффекты добьют";
   else if(forecastEnemy.stunned)intent.label="✦ Оглушён"+(bossForecast&&(intent.phaseSurge||bossForecast.surgeDeferred)?" · ярость отложена":"");
   else if(hits.length){
    intent.label+=(intent.label==="⚔"?" ":" · ")+labelHits(hits);
    if(enemy.tactic==="executioner")intent.label+=(Number(battle.poisonStacks)>0||Number(battle.playerBleed)>0)?" · Казнь +60%":" · +60% при яде/крови";
   }
   const dotDamage=bossDotDamage(enemy,c);
   if(!bossForecast&&dotDamage>=enemy.hp&&!enemy.stunned)intent.label="☠ Яд/кровь могут добить · "+intent.label;
   if(bossForecast&&!bossForecast.fatalTurn&&forecastEnemy.hp>0){
    if(bossForecast.phaseChange)intent.label="Ф"+bossForecast.attackPhase+" · "+intent.label;
    if(bossForecast.fatalDeadline)intent.label="☠ Срок · "+intent.label;
    if(bossForecast.uncertain)intent.label="≈ "+intent.label;
   }
   enemy.intent=intent;
  }
 }

 function ruPoints(n){const v=Math.abs(Number(n)||0),d=v%10,t=v%100;return (t>=11&&t<=14)?"очков":d===1?"очко":(d>=2&&d<=4)?"очка":"очков";}
function artPolishLabel(value){return window.TowerboundArtPolish?.label(value)??esc(value);}
function esc(value){return String(value===undefined||value===null?"":value).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;","'":"&#39;"}[ch]));}
 const itemTypeNames={megaphone:"Рупор",antidote:"Противоядие",healing_potion:"Зелье исцеления",craft_material:"Ядро монстра · материал для крафта",enhancement_stone:"Камень усиления",refine_stone:"Камень заточки",chisel:"Долото для гнёзд",enchant_scroll:"Свиток зачарования",epic_chest:"Сундук эпического снаряжения",secret_chest:"Сундук тайной комнаты",secret_room_chest:"Сундук тайной комнаты",secret_cache:"Сундук тайной комнаты",treasure_chest:"Сундук с сокровищами",treasure_cache:"Сундук с сокровищами",stone_cache:"Сундук камней"};
 const SHOP_ITEM_DETAILS=Object.freeze({
  xp_10:{name:"Настой знания",description:"+10% к получаемому опыту на 60 минут."},
  xp_20:{name:"Эликсир знания",description:"+20% к получаемому опыту на 60 минут."},
  xp_50:{name:"Радужный эликсир опыта · III",description:"+50% к получаемому опыту на 60 минут."},
  xp_100:{name:"Песочные часы опыта · IV",description:"Удваивают получаемый опыт на 60 минут."},
  drop_20:{name:"Знак искателя",description:"+20% к шансу добычи экипировки и трофеев на 60 минут."},
  drop_50:{name:"Звёздный компас",description:"+50% к шансу добычи экипировки и трофеев на 60 минут."},
  drop_75:{name:"Чаша удачи",description:"+75% к шансу добычи экипировки и трофеев на 60 минут."},
  drop_100:{name:"Сундук удачи",description:"Удваивает шанс добычи экипировки и трофеев на 60 минут."},
  repair_kit:{name:"Набор полевого кузнеца",description:"Между боями восстанавливает 10% максимального здоровья."},
  silver_charm:{name:"Амулет серебряной жилы",description:"+10% серебра за победы в течение 60 минут."},
  potion_case:{name:"Пояс алхимика",description:"Навсегда увеличивает максимальный размер стопки лечебных зелий на 5."},
  refine_10:{name:"Точильный камень · I",description:"+10 процентных пунктов к шансу заточки на 60 минут."},
  refine_20:{name:"Кристалл мастерства",description:"+20 процентных пунктов к шансу заточки на 60 минут."},
  refine_guard:{name:"Печать кузнеца",description:"Сохраняет уровень предмета при одной неудачной заточке."},
  stone_cache:{name:"Сундук камней усиления",description:"Даёт 3 камня усиления для выбранной специализации. Сначала выбери ветку."},
  extra_socket:{name:"Алмазный резец",description:"Добавляет 1 гнездо первому надетому предмету, у которого есть свободное место."},
  pity_token:{name:"Звезда судьбы",description:"Подводит счётчик гарантии к следующему боссу: его легендарная добыча становится гарантированной."},
  megaphone:{name:"Рупор",description:"Позволяет отправить одно сообщение в мировой чат. Покупается в магазине алмазов."}
 });
 const itemTypeDescriptions={
  healing_potion:"В бою восстанавливает 35% максимального здоровья. Используй в свой ход или назначь зелье в пояс.",
  craft_material:"Ядро поверженных существ. Используется для ковки камней усиления и создания экипировки.",
  chisel:"Инструмент мастера: открывает дополнительное гнездо в экипировке, чтобы установить камень усиления.",
  secret_chest:"Сундук Ордена, найденный в тайной комнате. Внутри — материалы для улучшения экипировки.",
  secret_room_chest:"Сундук Ордена, найденный в тайной комнате. Внутри — материалы для улучшения экипировки.",
  secret_cache:"Сундук Ордена, найденный в тайной комнате. Внутри — материалы для улучшения экипировки.",
  treasure_chest:"Сундук с сокровищами. Открой его, чтобы получить спрятанную награду.",
  treasure_cache:"Сундук с сокровищами. Открой его, чтобы получить спрятанную награду.",
  epic_chest:"Содержит случайный предмет эпической экипировки. Открой сундук, чтобы получить добычу.",
  stone_cache:"Содержит камни усиления для гнёзд экипировки.",
  refine_stone:"Расходуется при заточке экипировки в мастерской. Повышает уровень заточки предмета.",
  enhancement_stone:"Камень для гнезда экипировки. Даёт бонусы характеристик в зависимости от класса и специализации.",
  enchant_scroll:"Свиток для зачарования экипировки и усиления её свойств.",
  antidote:"Автоматически обезвреживает ловушку на каждом 13-м этапе забега. Расходуется при срабатывании."
 };
 function itemTypeName(value){return itemTypeNames[value]||String(value||"Предмет").replace(/_/g," ");}
 function healingPotionName(item){
  const fraction=Number(item?.healFraction);
  if(!Number.isFinite(fraction)||fraction<=0)return "Зелье исцеления";
  if(fraction<=0.1)return "Малое зелье лечения";
  if(fraction<=0.25)return "Зелье лечения";
  if(fraction<=0.35)return "Большое зелье лечения";
  return "Свиток большого исцеления";
 }
 function itemDisplayName(item){
  if(!item)return "Неизвестный предмет";
  const catalog=SHOP_ITEM_DETAILS[item.itemId||item.type];
  let name=String(item.name||item.title||catalog?.name||(item.type==="healing_potion"?healingPotionName(item):itemTypeName(item.type))||"Неизвестный предмет").trim();
  if(!name||/^(undefined|null)$/i.test(name))name=itemTypeName(item.type);
  const rarityPrefixes={"Обычная":["Обычный ","Обычная "],"Редкая":["Редкий ","Редкая "],"Эпическая":["Эпический ","Эпическая "],"Легендарная":["Легендарный ","Легендарная "],"Богоподобная":["Богоподобный ","Богоподобная "]};
  for(const prefix of rarityPrefixes[item.rarity]||[]){if(name.startsWith(prefix)){name=name.slice(prefix.length);break;}}
  name=name.replace(/\s*[·•]\s*(head|helmet|helm|chest|weapon|legs|hands|accessory)\s*$/i,"");
  return name||itemTypeName(item.type);
 }
 function itemBagTitle(item){
  if(!item)return "Неизвестный предмет";
  if(item.type==="healing_potion")return item.name||item.title||healingPotionName(item);
  const catalog=SHOP_ITEM_DETAILS[item.itemId||item.type];
  if(catalog)return catalog.name;
  const equipment=item.type==="equipment"&&item.stats&&item.rarity;
  const slotNames={weapon:"Оружие",chest:"Броня",head:"Шлем",legs:"Ботинки",boots:"Ботинки",hands:"Перчатки",accessory:"Ожерелье",amulet:"Ожерелье",offhand:"Вторая рука",ring:"Кольцо",belt:"Пояс"};
  const rarity=String(item.rarity||"Обычная"),kind=equipment?(slotNames[item.slot]||"Экипировка"):(item.type==="enhancement_stone"?"Камень":itemTypeName(item.type));
  let name=item.name||item.title?itemDisplayName(item):itemTypeName(item.type);
  for(const prefix of [rarity,kind])if(name.toLocaleLowerCase("ru").startsWith((prefix+" · ").toLocaleLowerCase("ru")))name=name.slice(prefix.length+3).trim();
  {const lc=(x)=>String(x).toLocaleLowerCase("ru");const dropped=[rarity,kind].map(lc);const segs=name.split(/\s*·\s*/).map(x=>x.trim()).filter(x=>x&&!dropped.includes(lc(x)));if(segs.length)name=segs.join(" · ");}
  name=name.replace(/\s*[·•]\s*(камень|камень усиления)$/i,"").trim()||itemTypeName(item.type);
  if(name.toLocaleLowerCase("ru")===kind.toLocaleLowerCase("ru"))return [rarity,kind].join(" · ");
  return [rarity,kind,name].join(" · ");
 }
 function uniqueEquipmentDescription(item){
  const property=engine?.getUniqueEquipmentProperty?.(item);
  return property?"УНИКАЛЬНОЕ СВОЙСТВО · "+property.label+". "+property.description:"";
 }
 function uniqueEquipmentMarkup(item){
  const description=uniqueEquipmentDescription(item);
  return description?'<p class="tb-item-detail-lore tb-unique-property">'+esc(description)+'</p>':"";
 }
 function itemDescriptionText(item){
  if(!item)return "Описание предмета отсутствует.";
  const chestDescription=engine?.inventoryChestDescription(item);if(chestDescription)return chestDescription;
  const uniqueDescription=uniqueEquipmentDescription(item);if(uniqueDescription)return uniqueDescription;
  if(item.type==="healing_potion"){
   const percent=Math.round((Number(item.healFraction)||0.35)*100);
   return "В бою восстанавливает "+percent+"% максимального здоровья. Используй в свой ход или назначь зелье в пояс.";
  }
  if(item.type==="enhancement_stone")return stoneDescription(item)||item.description||itemTypeDescriptions.enhancement_stone;
  const catalog=SHOP_ITEM_DETAILS[item.itemId||item.type];
  const description=String(item.description||catalog?.description||itemTypeDescriptions[item.type]||"").trim();
  return description||"Предмет из рюкзака. Нажми, чтобы посмотреть подробности.";
 }
 function effectiveEquipmentStats(item){
  const stats={...(item?.stats||{})},multiplier=1+Math.max(0,Number(item?.refine)||0)*0.05;
  for(const key of ["attack","defense","health"])if(stats[key]!==undefined)stats[key]=Number(stats[key]||0)*multiplier;
  return stats;
 }
 function matchingStonesForItem(character,item){
  if(!character||!item)return [];
  const activeBranch=typeof character.branch==="object"?character.branch?.id:character.branch,weapon=item.slot==="weapon"||item.slot===0;
  return (character.bag||[]).filter(stone=>{
   if(stone.type!=="enhancement_stone"||stone.locked===true)return false;
   const type=stone.stoneType||stone.stone_type||{},branch=type.branch_id||type.branchId;
   return (type.class_id||type.classId)===character.classId&&String(branch||"")===String(activeBranch||"")&&(!type.slot||(type.slot==="weapon")===weapon);
  });
 }
 function installedGemsOf(item){
  if(Array.isArray(item?.installedGems)&&item.installedGems.length)return item.installedGems;
  return Array.isArray(item?.sockets)?item.sockets:[];
 }
 function stoneTypeIdentity(stoneType){
  if(stoneType==null)return "";
  if(typeof stoneType!=="object")return String(stoneType);
  return String(stoneType.id||[stoneType.class_id||stoneType.classId||"",stoneType.branch_id||stoneType.branchId||"",stoneType.slot||""].join("|"));
 }
 function stoneMergeKey(item){return String(Number(item?.level)||1)+":"+stoneTypeIdentity(item?.stoneType);}
 function stoneMergeCount(c,item){const key=stoneMergeKey(item);return ((c?.bag)||[]).filter(x=>x.type==="enhancement_stone"&&!x.locked&&stoneMergeKey(x)===key).reduce((sum,x)=>sum+Math.max(1,Number(x.quantity)||1),0);}
 function stoneDescription(stone){
  const t=stone?.stoneType||{},level=Math.max(1,Number(stone?.level)||1);
  if(level===1&&typeof t.description==="string"&&t.description.trim())return t.description.trim();
  const parts=[];
  for(const [key,label,percent] of [["attack_per_level","к атаке",false],["defense_per_level","к защите",false],["health_per_level","к здоровью",false],["crit_per_level","к критическому шансу",true],["spell_power_per_level","к силе магии",false],["fire_damage_per_level","к урону огнём",true],["ice_damage_per_level","к урону льдом",true],["dark_damage_per_level","к урону тьмой",true]]){
   const value=Number(t[key]||0)*level;
   if(value)parts.push("+"+(percent?(value*100).toFixed(1).replace(/\.0$/,"")+"%":Number(value.toFixed(2)))+" "+label);
  }
  return parts.join(", ")||"Уникальный бонус специализации";
 }
 function rarityClass(value){return ({Обычная:"common",Редкая:"rare",Эпическая:"epic",Легендарная:"legendary",Богоподобная:"godlike"}[value]||"common");}
 function eventTypeForStage(character,stageValue){const stage=Number(stageValue),run=character?.run;if(!run||!Number.isInteger(stage)||stage<1)return null;const bossEvery=Math.max(1,Number(balance?.map?.boss_every)||10);if(stage%bossEvery===0||(Array.isArray(run.completedMapEvents)&&run.completedMapEvents.includes(stage)))return null;const type=run.mapEvents?.[stage];return typeof type==="string"&&type?type:null;}
  function restoreLoginFormDraft(){const form=root.querySelector(".tb-login-gate .tb-character-login");if(!form)return;const login=form.querySelector("#login"),password=form.querySelector("#pass"),remember=form.querySelector("#rememberMe");if(login)login.value=loginFormDraft.login;if(password)password.value=loginFormDraft.password;if(remember)remember.checked=!!loginFormDraft.remember;}
  function captureLoginFormDraft(){const form=root.querySelector(".tb-login-gate .tb-character-login");if(!form)return;const login=form.querySelector("#login"),password=form.querySelector("#pass"),remember=form.querySelector("#rememberMe");if(login)loginFormDraft.login=login.value;if(password)loginFormDraft.password=password.value;if(remember)loginFormDraft.remember=!!remember.checked;}
  function live(){return engine&&engine.state.characters.find(c=>c.id===selectedId);}
 function classData(c){return balance.classes.classes[c.classId];}
 function clsName(c){return classData(c).name;}
 const specializationDescriptions={
  assassin:{bleed:"Сражается сериями быстрых ударов и накладывает кровотечение. Урон нарастает с каждым ходом, поэтому ветка особенно сильна против одной живучей цели. Требует постоянного давления и точного выбора момента для добивания.",poison:"Использует яды, которые накапливают периодический урон и ослабляют врагов. Лучше всего раскрывается в затяжных боях и против групп целей, но уступает в мгновенном взрывном уроне.",execution:"Специализируется на критических попаданиях и добивании ослабленных противников. Способен резко завершить бой одним мощным выпадом, но наиболее эффективен после подготовки цели."},
  bishop:{exorcism:"Изгоняет тёмные силы, прерывает опасные действия и наносит стабильный магический урон. Подходит для контроля элитных врагов и боссов, особенно когда важно сорвать их усиленную атаку.",healing:"Поддерживает себя и союзников исцелением, защитными эффектами и постепенным восстановлением. Наносит меньше урона, зато позволяет переживать длинные сражения и исправлять ошибки.",buffs:"Поднимает боевые характеристики благословениями и усиливает эффективность умений. Это универсальная ветка поддержки: она помогает наносить больше урона и дольше держаться под давлением."},
  dragonkin:{fire_dragon:"Преобразует ярость дракона в огненные заклинания и горение. Наносит высокий прямой и периодический урон одной или нескольким целям, но полагается на атаку и требует осторожности из-за слабой защиты.",ice_dragon:"Окутывает себя ледяной бронёй, замедляет и контролирует противников. Урон более размеренный, зато ветка заметно повышает стойкость и помогает безопасно переживать опасные ходы врагов.",black_dragon:"Призывает тёмную магию, проклятия и эффекты истощения. Силен в продолжительных боях: ослабляет ключевую цель и превращает накопленные отрицательные эффекты в высокий магический урон."},
  destroyer:{fists:"Давит врага быстрыми ударами кастетов и непрерывными сериями. Наращивает темп комбо, часто атакует и пробивает защиту, но нуждается в постоянной близкой дистанции и поддержании серии.",greatsword:"Использует тяжёлый двуручный меч для медленных, но разрушительных ударов. Эффективен против плотных групп и крупных целей благодаря урону по площади и сильным критическим попаданиям.",wand_shield:"Сочетает боевой жезл с надёжным щитом. Жертвует частью урона ради блокирования, защиты и устойчивости, поэтому хорошо переносит сильные атаки и подходит для осторожного стиля."},
  elemental:{darkness:"Плетёт тёмные проклятия, снижает возможности противников и поражает группы магией по площади. Особенно полезен в боях с несколькими врагами, где эффекты ослабления работают сразу на всю группу.",water:"Использует быстрые водные заклинания с короткими промежутками между действиями. Каждое заклинание слабее тяжёлой магии, но высокий темп позволяет стабильно наносить урон и чаще использовать умения.",earth:"Управляет землёй, создаёт защитные печати и накладывает эффект оглушения на опасные цели. Контроль прерывает вражеский темп, а прочная защита помогает выдерживать длинные схватки с элитными противниками."},
  duelist:{dual_swords:"Фокус на высоком темпе атак. Наносит урон сериями ударов, накапливая заряды для мощных добивающих умений. Хорош против одиночных целей, но требует внимания к защите.",sword_shield:"Сражается мечом и щитом, получая заряды за точные попадания и превращая их в усиленные ответные выпады. Сочетает стабильный урон с блокированием и подходит для сбалансированной игры.",rapier:"Мастерски владеет шпагой, использует точные выпады и парирование. Наказывает врага за неверный ход контратакой, но требует точного расчёта момента и внимательного чтения намерений противника."},
  shaman:{spirits:"Призывает духов предков, получает поддержку, использует самолечение и восстанавливает здоровье во время боя. Ветка рассчитана на выживание и постепенное преимущество: чем дольше длится сражение, тем больше пользы от духов.",dark_gods:"Заключает договоры с тёмными богами и насылает проклятия, поражающие сразу несколько целей. Обладает мощным магическим уроном и ослаблением врагов, но делает меньший упор на прямое исцеление.",nature:"Использует силу природы, тотемы и живые корни для урона, контроля и восстановления. Универсальная специализация, которая удерживает противников на месте и постепенно возвращает здоровье."}
 };
 function specializationDescription(classId,branchId){const base=specializationDescriptions[classId]?.[branchId]||"Уникальная специализация: "+(balance.classes.classes[classId]?.branches||[]).find(b=>b.id===branchId)?.name+". Изучай умения ветки и подбирай экипировку под её стиль.";const mastery=window.TowerboundCombos?.MASTERIES?.[branchId];return base+(mastery?" Мастерство «"+mastery.name+"»: "+mastery.text:"");}

 const heroFullBody={assassin:"image-Photoroom.png",bishop:"image_2-Photoroom(1).png",dragonkin:"image_3-Photoroom.png",destroyer:"image_4-Photoroom.png",elemental:"image_5-Photoroom.png",shaman:"image_6-Photoroom.png",duelist:"image_7-Photoroom.png"};
 const heroPortraits={assassin:"hero-assassin.png",bishop:"hero-bishop.png",dragonkin:"hero-dragonkin.png",destroyer:"hero-destroyer.png",elemental:"hero-elemental-lord.png",shaman:"hero-shaman.png",duelist:"hero-duelist.png"};
 function portrait(id){return CHARACTER_ART_ROOT+"portraits/portrait-"+(id||"assassin")+".webp";}
 // Only optimized male portrait paths fall back to their original PNG;
 // female portraits, full-body sprites and other artwork remain untouched.
 function originalPortraitPath(path){return /(?:^|\/)assets\/characters\/portraits\/portrait-(?:assassin|bishop|dragonkin|destroyer|elemental|duelist|shaman)\.webp$/.test(path)?path.replace(/\.webp$/,".png"):"";}
 document.addEventListener("error",event=>{const img=event.target;if(img?.tagName!=="IMG")return;const fallback=originalPortraitPath(img.getAttribute("src")||"");if(fallback)img.src=fallback;},true);
 function fullBody(id){const file=heroFullBody[id]||heroFullBody.assassin;return "./assets/characters/heroes/"+encodeURIComponent(file).replace(/%28/g,"(").replace(/%29/g,")");}
 function wardenArt(id){return CHARACTER_ART_ROOT+"wardens/"+id.split("-")[1].padStart(2,"0")+".webp";}
 function enemyPortrait(target){
  if(target?.type==="boss"&&engine.gateFor?.(target,battle?.stage))return wardenArt(target.mobId);
  if(target?.type!=="boss"&&!target?.champion&&/^sentry-(?:[0-9]|1[0-9])$/.test(target?.mobId))return wardenArt(target.mobId);
  const key=String(target?.mobId||target?.id||target?.name||"").toLowerCase().replace(/_/g,"-");
  if(target?.type==="boss"||target?.role==="boss"){
   const archetype=bossArchetypeForStage(battle?.stage);
   if((!target?.name||target.name==="Босс")&&bossPortraitsById[archetype.id])return CHARACTER_ART_ROOT+bossPortraitsById[archetype.id];
   const premiumBoss=key.includes("abyssal-wyrm")?"boss-abyssal-wyrm-cutout.png":key.includes("executioner-knight")?"boss-executioner-knight-cutout.png":key.includes("frostbound-sentinel")?"boss-frostbound-sentinel-cutout.png":key.includes("plague-hierophant")?"boss-plague-hierophant-cutout.png":null;
   if(premiumBoss)return "./art/assets/"+premiumBoss;
   const direct=bossPortraitsById[key]||(/багров|crimson regent/i.test(key)?bossPortraitsById["crimson-regent"]:null);
   if(direct)return CHARACTER_ART_ROOT+direct;
   return CHARACTER_ART_ROOT+(bossPortraitsById[archetype.id]||bossPortraits[0]);
  }
  if(mobPortraits[key])return CHARACTER_ART_ROOT+mobPortraits[key];
  const role=target?.role||"normal";
  return CHARACTER_ART_ROOT+(rolePortraits[role]||rolePortraits.normal);
 }
 const PERSISTED_BATTLE_FIELDS=["lastPlayerTactics","pendingPlayerTactics","adaptiveMobPlan","uiRewardReceipt","classResourceSpentRound","arcaneHuntDiscount","pendingCardChoice","cardChoiceSerial","guildRaid","dailyBoss","cardFloorBefore","objective","objectiveStats","prisonerRescue","path","alternativeWin","chapterEnvironment","strength","dexterity","trialPotionUsed","playerTurnCount","bossDeadlineTurns","bossTurns","bossAddsSummoned","poisonStacks","playerWeakTurns","statusSources","playerDamageBuffTurns","playerDamageBuff","enemyDamageReductionTurns","enemyDamageReduction","potionUsedThisTurn","firstAttackDouble","bossPhase","assassinAttacksThisTurn","shamanFreeMode","playerBleed","counterCooldownTurns","ultimateCooldownTurns","counterPrimed","counterConsumed","counterTargetIndex","counterAction","nextDamageShield","nextAttackDamageBonus","cardSpellPower","cardsPlayedThisTurn","playerSkillUsed","enemyStunned","parryChance","dots","dot","hot","teleportUsed","comboStacks","overkillBonus","equipmentGodlikeEnergyActive","equipmentLegendaryEnergyActive","energyCapacity","turnCards","comboUsed","nextCardCostReduction","nextCardCostReductionCards","duelistFreeSkill","elementalElements","duelistAttackCount","dragonkinAttackCount","bishopProcCooldownTurns","shamanBuffCount","nextHitDamageMultiplier","nextHitGuaranteedCrit","nextSkillDamageMultiplier","specializationResonance","bossBreak","attacksThisFight","relicStartingDraw","relicBlockBonus","relicBranchSynergyBonus","relicDamageBonus","relicHealBonus","relicSynergyBonus","lowHpWarningLogged"];
 function save(){try{
  // Guild raids use a temporary boss stage; never persist it as the character's Tower run.
  // finishGuildRaid restores the captured run, clears guildRaid, and then performs the real save.
  if(temporaryDisplayRender||trainingSession||guildRaid||dailyBossSession||towerFloorSession)return;
  if(!engine||!engine.state)throw new Error('Игровое состояние ещё загружается');
  for(const character of engine.state.characters||[]){character.deck=Array.isArray(character.deck)?character.deck:[];character.unlockedCards=Array.isArray(character.unlockedCards)?character.unlockedCards:[];character.relics=Array.isArray(character.relics)?character.relics:[];character.hand=Array.isArray(character.hand)?character.hand:[];character.discard=Array.isArray(character.discard)?character.discard:[];character.exhaustPile=Array.isArray(character.exhaustPile)?character.exhaustPile:[];character.combo=Math.max(0,Number(character.combo)||0);character.rage=Math.max(0,Number(character.rage)||0);character.charges=Math.max(0,Number(character.charges)||0);engine.syncCheckpointSnapshot?.(character.id);}
  const c=live();
  if(c?.run?.stage&&battle){
   c.run.stage.uiBattleSnapshot={enemies:JSON.parse(JSON.stringify(battle.enemies||[])),targetIndex:battle.targetIndex,round:battle.round||1,comboStacks:battle.comboStacks||0,skillCooldowns:JSON.parse(JSON.stringify(battle.skillCooldowns||{})),comboProgress:JSON.parse(JSON.stringify(battle.comboProgress||{})),combatState:Object.fromEntries(PERSISTED_BATTLE_FIELDS.filter(key=>battle[key]!==undefined).map(key=>[key,battle[key]])),cardState:{deck:JSON.parse(JSON.stringify(c.deck||[])),hand:JSON.parse(JSON.stringify(c.hand||[])),discard:JSON.parse(JSON.stringify(c.discard||[])),exhaustPile:JSON.parse(JSON.stringify(c.exhaustPile||[])),currentEnergy:Number(c.currentEnergy)||0,cardBlock:Number(battle.cardBlock)||0,actorType:battle.actor?.type||"player"},enemyQueueState:battle.enemyQueueState?{indices:[...(battle.enemyQueueState.indices||[])],cursor:Math.max(0,Number(battle.enemyQueueState.cursor)||0)}:null};
  }
  if(window.__TB_BALANCE_TEST_MODE)return;window.TowerboundSaveManager.save(engine.state);diagnosticLocalWriteObserved=true;diagnosticLocalSaveFailed=false;window.TowerboundCloud?.queueSave?.();window.TowerboundOnline?.queuePublish();
 }catch(e){diagnosticLocalSaveFailed=true;window.TowerboundErrorJournal?.record("LOCAL_WRITE_FAILED",{screen,error:e});notify("Не удалось сохранить прогресс · LOCAL_WRITE_FAILED");}}
 function notify(message){if(window.__TB_BALANCE_TEST_MODE)return;toastMessage=String(message??"");syncGameToast();clearTimeout(toastTimer);toastTimer=setTimeout(()=>{toastMessage="";root.querySelector(".tb-toast")?.classList.remove("show");},3800);}
 function button(action,label,attrs){return '<button type="button" data-action="'+action+'" '+(attrs||"")+'>'+label+'</button>';}
 function header(){return '<header class="tb-header" aria-label="TowerBound Relic Arena"><div class="tb-brand"><img class="game-logo" src="./assets/icons/image.png" alt="T" width="34" height="34" decoding="async"><strong class="tb-brand-title">TowerBound Relic Arena</strong></div></header>';}
 function heroProfileTopBar(c,gearAttrs){
  const heroLevel=Math.max(1,Number(c.level)||1),maxHeroLevel=Math.max(1,Number(balance.xp_curve?.max_level)||100),heroTotal=Math.max(0,Number(c.xp)||0);
  let xpBefore=0;for(let lx=1;lx<heroLevel&&lx<maxHeroLevel;lx++)xpBefore+=engine.requiredXp(lx);
  const atCap=heroLevel>=maxHeroLevel,xpNeed=atCap?0:Math.max(1,Number(engine.requiredXp(heroLevel))||1),xpInto=atCap?0:Math.max(0,heroTotal-xpBefore),xpPercent=atCap?100:Math.max(0,Math.min(100,xpInto/xpNeed*100));
  return '<header class="tb-home-topbar tb-ch-topbar" style="position:relative!important;left:auto!important;right:auto!important;width:100%!important;min-width:0!important;max-width:100%!important;flex:0 0 auto!important;align-self:stretch!important;box-sizing:border-box!important;margin-left:0!important;margin-right:0!important" aria-label="Профиль и ресурсы персонажа">'+
   '<div class="tb-home-profile"><span class="tb-home-avatar"><img src="'+esc(characterPortrait(c))+'" alt="'+esc(clsName(c))+'" loading="eager" decoding="async"><i>'+heroLevel+'</i></span>'+
   '<div class="tb-home-profile-copy"><b>'+esc(c.name)+'</b><small class="tb-home-sub">'+esc(clsName(c))+' • УРОВЕНЬ '+heroLevel+'</small><div class="tb-home-xp-track" role="progressbar" aria-label="Опыт персонажа" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(xpPercent)+'"><i style="width:'+xpPercent.toFixed(2)+'%"></i></div><em class="tb-home-xp-num">'+(atCap?'МАКС.':Number(xpInto).toLocaleString("ru-RU")+' / '+Number(xpNeed).toLocaleString("ru-RU"))+'</em></div></div>'+
   '<div class="tb-home-wallet" aria-label="Игровая валюта"><div class="tb-home-currency"><i class="tb-home-coin">◉</i><b>'+Number(c.silver||0).toLocaleString("ru-RU")+'</b><span class="tb-home-currency-plus" aria-hidden="true">+</span></div><div class="tb-home-currency tb-ch-gem-pill"><i class="tb-home-gem">◆</i><b>'+Number(engine.state.account.diamonds||0).toLocaleString("ru-RU")+'</b><span class="tb-home-currency-plus" aria-hidden="true">+</span></div>'+
   '<button type="button" class="tb-home-settings" '+(gearAttrs||'data-action="bottom-account" aria-label="Настройки и аккаунт"')+'><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.8 2h4.4l.6 2.2 1.7 1 2.1-.7 2.2 3.8-1.6 1.7v2l1.6 1.7-2.2 3.8-2.1-.7-1.7 1-.6 2.2H9.8l-.6-2.2-1.7-1-2.1.7-2.2-3.8 1.6-1.7v-2L3.2 8.3l2.2-3.8 2.1.7 1.7-1Z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/><circle cx="12" cy="11" r="3" fill="none" stroke="currentColor" stroke-width="1.5"/></svg></button></div></header>';
 }
 window.TowerboundTopBar=function(c,gearAttrs){try{return heroProfileTopBar(c,gearAttrs);}catch(_){return '';}};

 function characterList(){
  const chars=engine.state.characters;
  const selected=chars.find(c=>c.id===selectedId)||chars[0];
  const cloud=window.TowerboundCloud,authenticated=!!cloud?.signedIn,cloudReady=!!cloud?.savesReady,cloudStatus=cloud?.status?.()||{},remoteHasCharacters=!!cloudStatus.remoteHasCharacters,hasCloudOnlyCharacter=cloudStatus.remoteHasCharacters&&!engine.state.characters?.length,engineHasCharacters=!!engine?.state?.characters?.length,localBackup=cloudStatus.localBackup;
  if(selected&&!selectedId)selectedId=selected.id;
  const awaitingCloud=authenticated&&(!cloudReady||hasCloudOnlyCharacter);
  const foreignSave=cloudStatus.detail==="SAVE_OWNER_MISMATCH",loadFailed=cloudStatus.kind==="error";
  const cloudMessage=foreignSave?"На устройстве есть сохранение, принадлежащее другому аккаунту. Оно осталось нетронутым. Войди в прежний аккаунт или открой новый в отдельном профиле браузера.":loadFailed?"Не удалось подтвердить облачное сохранение. Прогресс на устройстве не изменён. Повтори загрузку или войди заново.":"Проверяем облачное сохранение. Дождись подтверждения, чтобы не потерять прогресс.";
  const emptyContent=awaitingCloud
   ? '<div class="tb-empty"><div class="tb-empty-crest">✦</div><h2>Синхронизация сохранения</h2><p role="status">'+esc(cloudMessage)+'</p><button type="button" data-action="cloud-retry" class="tb-primary">ПОВТОРИТЬ ЗАГРУЗКУ</button><button type="button" data-action="account-logout" class="tb-secondary">ВОЙТИ В ДРУГОЙ АККАУНТ</button>'+(cloudReady&&localBackup?.available&&localBackup?.userMatch?'<button type="button" data-action="cloud-recover-local" class="tb-secondary">ПРОВЕРИТЬ РЕЗЕРВНУЮ КОПИЮ</button>':'')+'</div>'
   : authenticated
   ? '<div class="tb-empty"><div class="tb-empty-crest">✦</div><h2>Башня ждёт своего героя</h2><p>Создай персонажа одного из семи классов. Прогресс персонажа сохраняется между забегами.</p><button type="button" data-action="new" class="tb-primary">СОЗДАТЬ ПЕРВОГО ПЕРСОНАЖА</button></div>'
   : '<div class="tb-empty tb-login-gate"><div class="tb-login-wordmark" aria-hidden="true"><span>TowerBound</span><small>Relic Arena</small></div><div class="tb-empty-crest">✦</div><h2>Вход в игру</h2><p>Войди в аккаунт или зарегистрируйся, чтобы создать персонажа и сохранить прогресс.</p><form class="tb-character-login" novalidate><label for="login">Логин</label><input id="login" name="login" type="text" autocomplete="username" autocapitalize="none" spellcheck="false" placeholder="Логин"><label for="pass">Пароль</label><input id="pass" name="password" type="password" autocomplete="current-password" placeholder="Пароль"><label class="tb-login-remember"><input id="rememberMe" type="checkbox"> Запомнить меня</label><button type="button" data-action="empty-login" class="tb-primary tb-login-submit">ВОЙТИ</button><div class="tb-login-or" aria-hidden="true">или</div><button type="button" data-action="empty-register" class="tb-text-link tb-login-register">Зарегистрироваться</button><p class="tb-login-message" role="status" aria-live="polite"></p></form><ul class="tb-login-perks" aria-hidden="true"><li><i>☁</i><span>Сохранение<br>в облаке</span></li><li><i>⛨</i><span>Прогресс<br>в безопасности</span></li><li><i>⟳</i><span>Синхронизация<br>на всех устройствах</span></li></ul></div>';
  if(!authenticated||!chars.length||awaitingCloud)return header()+ '<section class="tb-character-select-shell"><div class="tb-character-select-heading"><span>АРЕНА РЕЛИКВИЙ</span><h1>ВЫБОР ГЕРОЯ</h1><p>Твой путь в Башне начинается здесь</p></div>'+emptyContent+'</section>'+createDialog();
  const max=Number(balance.account.max_characters)||6;
  const selectedData=selected?balance.classes.classes[selected.classId]:null;
  const branch=selected?.branch?selectedData?.branches?.find(b=>b.id===selected.branch)?.name||selected.branch:"Специализация не выбрана";
  const stage=Number(selected?.progress?.highestEver)||1;
  const roster=Array.from({length:max},(_,i)=>{
   const c=chars[i];
   if(!c)return '<button type="button" class="tb-hero-slot tb-hero-slot-empty" data-action="new" aria-label="Создать персонажа, слот '+(i+1)+'"><span class="tb-hero-slot-plus">+</span><b>СОЗДАТЬ</b><small>СЛОТ '+(i+1)+'</small></button>';
   const data=balance.classes.classes[c.classId],isSelected=c.id===selected.id;
   return '<button type="button" class="tb-hero-slot '+(isSelected?'is-selected':'')+'" data-pick="'+esc(c.id)+'" aria-pressed="'+(isSelected?'true':'false')+'"><span class="tb-hero-slot-art"><img src="'+characterPortrait(c)+'" alt="" loading="eager"></span><span class="tb-hero-slot-copy"><b>'+esc(c.name)+'</b></span><i>'+(isSelected?'<img src="./assets/ui/hero-select/icon_checkmark_gold.png" alt="">':'')+'</i></button>';
  }).join("");
  return header()+
   '<main class="tb-character-select-shell">'+
    '<div class="tb-character-select-heading"><span>АРЕНА РЕЛИКВИЙ • '+chars.length+' / '+max+'</span><h1>ВЫБОР ГЕРОЯ</h1><button type="button" class="tb-delete-hero-open tb-hs-trash" data-action="delete-hero-open" aria-label="Удалить героя"><svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><path d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h1.6v-8H10zm3.4 0v8H15v-8h-1.6z" fill="currentColor"/></svg><span>Удалить</span></button></div>'+
    '<section class="tb-selected-hero" aria-label="Выбранный персонаж">'+
     '<div class="tb-selected-hero-art"><div class="tb-selected-hero-vignette"></div><img src="'+characterArt(selected)+'"'+heroArtFallbackAttrs(selected)+' alt="'+esc(selectedData?.name||"Герой")+'" fetchpriority="high"></div>'+
     '<div class="tb-selected-hero-panel">'+
      '<h2>'+esc(selected.name)+'</h2><div class="tb-selected-hero-class"><i></i><span>'+esc(selectedData?.name||selected.classId)+' • Уровень '+Number(selected.level||1)+'</span><i></i></div>'+
      (selected?.branch?(branchBadgePath(selected.classId,selected.branch)?'<div class="tb-selected-hero-branch is-badge"><img class="tb-hs-branch-badge" src="'+esc(branchBadgePath(selected.classId,selected.branch))+'" alt="'+esc(branch)+'" loading="eager"></div>':'<div class="tb-selected-hero-branch"><img src="./assets/ui/hero-select/icon_effect_bleed.png" alt="" width="18" height="17"><span>'+esc(branch)+'</span></div>'):'')+
      '<div class="tb-selected-hero-stats"><div><img src="./assets/ui/hero-select/icon_class_duelist.png" alt="" width="40" height="44"><span><small>БОЕВАЯ МОЩЬ:</small><b>'+engine.combatPower(selected)+'</b></span></div><div><svg viewBox="0 0 24 24" width="38" height="38" aria-hidden="true"><path d="M3 3h3v2h2V3h3v2h2V3h3v2h2V3h3v7l-2 2v8h3v2H2v-2h3v-8L3 10V3zm7 11v6h4v-6a2 2 0 0 0-4 0z" fill="currentColor"/></svg><span><small>ЭТАЖ БАШНИ:</small><b>'+stage+'</b></span></div></div>'+
      '<button type="button" data-action="play" class="tb-enter-tower">ВОЙТИ В БАШНЮ <span>›</span></button>'+
     '</div>'+
    '</section>'+
    '<section class="tb-hero-roster-section"><div class="tb-hero-roster">'+roster+'</div></section>'+(deleteHeroMode?deleteHeroPanel(chars):'')+
   '</main>'+createDialog();
 }

function deleteHeroPanel(chars){
 const picked=chars.find(item=>item.id===deleteHeroPickId);
 const list=chars.map(item=>{const data=balance.classes.classes[item.classId];return '<button type="button" class="tb-delete-hero-pick '+(item.id===deleteHeroPickId?'is-picked':'')+'" data-delete-pick="'+esc(item.id)+'" aria-pressed="'+(item.id===deleteHeroPickId?'true':'false')+'"><b>'+esc(item.name)+'</b><small>'+esc(data?.name||item.classId)+' · ур. '+Number(item.level||1)+'</small></button>';}).join("");
 return '<section class="tb-delete-hero-panel" role="dialog" aria-label="Удаление героя"><div class="tb-delete-hero-head"><h3>УДАЛЕНИЕ ГЕРОЯ</h3><p>Выбери героя и подтверди. Удаление необратимо.</p></div><div class="tb-delete-hero-list">'+list+'</div><div class="tb-delete-hero-actions"><button type="button" class="tb-delete-hero-cancel" data-action="delete-hero-cancel">ОТМЕНА</button><button type="button" class="tb-delete-hero-confirm" data-action="delete-hero-confirm"'+(picked?'':' disabled')+'>ПОДТВЕРДИТЬ'+(picked?': '+esc(picked.name):'')+'</button></div></section>';
}
function createDialog(){
  if(!dialogOpen)return "";
  const classes=Object.entries(balance.classes.classes);
  const current=balance.classes.classes[selectedClass]||balance.classes.classes.assassin;
  const femaleAvailable=FEMALE_HERO_ART_CLASSES.has(selectedClass);
  const preview=characterArt({classId:selectedClass,gender:creationGender});
  const branchItems=(current.branches||[]).map((branch,index)=>{
    const item=typeof branch==="string"?{id:branch,name:branch}:branch;
    const art=branchBadgePath(selectedClass,item.id);
    return '<article class="tb-forge-path tb-create-path-card-readonly" title="'+esc(specializationDescription(selectedClass,item.id))+'">'+(art?'<img class="tb-forge-path-art" src="'+esc(art)+'" alt="" loading="eager">':'<span>0'+(index+1)+'</span>')+'<b>'+esc(item.name||item.id)+'</b></article>';
  }).join("");
  const classIconFiles={assassin:"assassin",bishop:"bishop",dragonkin:"dragoon",destroyer:"destroyer",elemental:"elementalist",duelist:"duelist",shaman:"shaman"};
  const classIcon=id=>'./assets/ui/hero-select/icon_class_'+classIconFiles[id]+'.png';
  const classCards=classes.map(([id,data])=>'<button type="button" data-class="'+esc(id)+'" class="tb-forge-class '+(id===selectedClass?"is-active":"")+'" aria-pressed="'+(id===selectedClass?"true":"false")+'"><span class="tb-forge-class-portrait"><img src="'+esc(characterPortrait({classId:id,gender:creationGender}))+'" alt="" loading="eager"></span><img class="tb-forge-class-icon" src="'+classIcon(id)+'" alt=""><b>'+esc(data.name)+'</b></button>').join("");
  return '<div class="tb-modal tb-create-modal tb-forge-modal"><section class="tb-dialog tb-create-dialog tb-forge-dialog" role="dialog" aria-modal="true" aria-labelledby="tbCreateTitle">'+
   '<header class="tb-forge-header"><img src="./assets/ui/hero-select/title_logo.png" alt="TowerBound Relic Arena"><h2 id="tbCreateTitle">Создание героя</h2></header>'+
   '<div class="tb-forge-main"><div class="tb-forge-classes" role="group" aria-label="Выбор класса">'+classCards+'</div>'+
   '<figure class="tb-forge-stage"><img class="tb-forge-hero" src="'+esc(preview)+'" alt="'+esc(current.name)+'" fetchpriority="high"><figcaption>'+esc(current.name)+'</figcaption></figure>'+
   '<div class="tb-forge-details"><section class="tb-forge-info"><h3><img src="'+classIcon(selectedClass)+'" alt="">'+esc(current.name)+'</h3><p>'+esc(creationDescriptions[selectedClass]||current.role)+'</p><div class="tb-create-paths-overview"><div class="tb-forge-path-grid tb-create-path-grid">'+branchItems+'</div><small>Специализация открывается на 5 уровне</small></div></section>'+
   '<section class="tb-forge-settings"><h3>Настройка героя</h3><label for="name">Имя героя</label><input id="name" maxlength="18" minlength="2" autocomplete="off" placeholder="Введите имя" value="'+esc(creationName)+'">'+
   (femaleAvailable?'<div class="tb-forge-gender" role="group" aria-label="Пол героя"><span>Пол</span><button type="button" data-creation-gender="male" aria-pressed="'+(creationGender==="male")+'">Мужской</button><button type="button" data-creation-gender="female" aria-pressed="'+(creationGender==="female")+'">Женский</button></div>':'')+
   '<p class="tb-forge-error" role="alert" hidden></p></section></div></div>'+
   '<footer class="tb-forge-actions"><button type="button" class="tb-forge-create" data-action="confirm-create">Создать героя</button><button type="button" class="tb-forge-back" data-action="close">← Назад</button></footer></section></div>';
}

function dailyChallengeDate(){return new Date().toISOString().slice(0,10);}
 function dailyChallengeInfo(date=dailyChallengeDate()){let seed=2166136261;for(const ch of String(date))seed=Math.imul(seed^ch.charCodeAt(0),16777619)>>>0;const mods=[{id:"fire",name:"Огненный день",description:"Каждая разыгранная карта накладывает 1 горение."},{id:"rage",name:"День ярости",description:"Старт боя: 5 Ярости. Враги наносят на 20% больше урона."},{id:"blood",name:"Кровавый день",description:"Карты стоят на 1 энергию меньше, но каждая карта отнимает 2 ОЗ."}];return{seed:seed||1,modifier:mods[seed%mods.length]};}
 function dailyChallengeLeaderboard(){
  try{const rows=JSON.parse(localStorage.getItem("tb-daily-challenge-leaderboard-v1")||"[]");return Array.isArray(rows)?rows:[];}catch(_){return [];}
 }
 function saveDailyChallengeResult(c){
  const date=c.run.dailyChallengeDate||dailyChallengeDate(),rows=dailyChallengeLeaderboard(),className=clsName(c);
  const result={date,seed:Number(c.run.dailyChallengeSeed)||0,modifier:String(c.run.dailyChallengeModifier||""),name:c.name,className,stage:Number(c.progress?.highestEver)||Number(postBattleSummary?.stage)||0,xp:Number(postBattleSummary?.xp)||0,at:Date.now()};
  const old=rows.findIndex(row=>row.date===date&&row.name===c.name&&row.className===className);
  if(old>=0){if(result.stage>=Number(rows[old].stage||0))rows[old]=result;}else rows.push(result);
  rows.sort((a,b)=>b.stage-a.stage||b.xp-a.xp||a.at-b.at);
  try{localStorage.setItem("tb-daily-challenge-leaderboard-v1",JSON.stringify(rows.slice(0,50)));}catch(error){console.warn("Daily challenge leaderboard storage failed",error);}
  notify("Этап ежедневного вызова записан в локальный рейтинг · забег продолжается");
 }
 function dailyChallengeLeaderboardMarkup(){
  const rows=dailyChallengeLeaderboard().slice(0,5);
  return '<section class="tb-daily-challenge-board"><h3>ЛОКАЛЬНЫЙ РЕЙТИНГ · ЕЖЕДНЕВНЫЙ ВЫЗОВ</h3>'+(rows.length?rows.map((row,index)=>'<div class="tb-daily-challenge-row"><b>#'+(index+1)+' '+esc(row.name)+'</b><span>'+esc(row.className)+' · этап '+row.stage+' · '+row.xp+' опыта</span></div>').join(""):'<small>Пока нет завершённых вызовов.</small>')+'</section>';
 }
 function pvpDuelControls(c,pending){
  if(!pending)return '<div class="tb-system-actions">'+button("pvp-match","НАЙТИ РЕАЛЬНОГО СОПЕРНИКА")+'</div>';
  const owner=actionAuthor(),modern=pending.version===1,owns=!modern||pending.author===owner,ready=modern&&pending.characterId===c.id&&owns&&owner!=="local",attrs='data-duel-id="'+esc(pending.receiptId)+'"';
  const detail=modern?'<div class="tb-system-row"><div><b>'+esc(pending.opponent?.name||"Соперник")+' · '+esc(balance.classes.classes[pending.opponent?.classId]?.name||pending.opponent?.classId||"")+'</b><small>'+esc(pending.opponent?.bp)+' BP · колода '+esc(pending.opponent?.build?.deckScore)+' · умения '+esc(pending.opponent?.build?.skillScore)+'</small><small>Твоя записанная сборка: колода '+esc(pending.ownSnapshot?.build?.deckScore)+' · умения '+esc(pending.ownSnapshot?.build?.skillScore)+'. Изменения экипировки после поиска не учитываются.</small></div><span>ЗАПИСАННЫЙ СОПЕРНИК</span></div>':'<p>Старый вызов без проверяемой записанной сборки. Его можно отменить без награды.</p>';
  const warning=modern&&!ready?'<p>'+esc(!owns?"Вызов другого аккаунта недоступен.":"Вызов принадлежит другому герою. Выбери его для боя.")+'</p>':"";
  return detail+warning+'<div class="tb-system-actions">'+(ready?button("pvp-fight","СРАЗИТЬСЯ · "+esc(pending.opponent?.name||"СОПЕРНИК"),attrs):"")+(owner!=="local"&&owns?button("pvp-cancel","ОТМЕНИТЬ · БЕЗ НАГРАДЫ И ВОЗВРАТА ПОПЫТКИ",attrs):"")+'</div>';
 }
 function pvpGhostConsentMarkup(){
  return '<div class="tb-system-row"><div><b>Публикация сборки для асинхронных дуэлей</b><small>Только по твоему выбору, на 7 дней. Игроки увидят имя героя, класс, специализацию, уровень, боевую мощь, боевые характеристики и суммарные оценки сборки. Инвентарь, предметы, отдельные карты и таланты не публикуются. Скрытие исключает новые вызовы, уже назначенные сохраняют снимок до конца дня.</small></div></div><div class="tb-system-actions">'+button("pvp-ghost-publish","ОПУБЛИКОВАТЬ / ОБНОВИТЬ СНИМОК")+button("pvp-ghost-withdraw","СКРЫТЬ СНИМОК")+'</div>';
 }
 function activityScreenMarkup(){
  const c=live();if(!c)return characterList();
  const account=engine.state.account||{},chest=engine.dailyChestSnapshot(c.id),pending=engine.getPvpPending();
  const title=activityScreen==="rewards"?"НАГРАДЫ":activityScreen==="boss"?"ДНЕВНОЙ БОСС":"PvP-АРЕНА";
  const subtitle=activityScreen==="rewards"?"Ежедневные награды и достижения":activityScreen==="boss"?"Ежедневное испытание Башни":"Сражения с другими героями";
  const content=activityScreen==="rewards"?
   '<section class="tb-fullscreen-feature"><div class="tb-feature-emblem" data-tb-art-token="chest" aria-hidden="true">♜</div><small>ЕЖЕДНЕВНАЯ НАГРАДА</small><h2>СУНДУК НАГРАД</h2><p>'+(chest.available?"Награда готова к получению":"Следующая награда через "+Math.floor(chest.remainingMs/3600000)+" ч "+Math.floor(chest.remainingMs/60000)%60+" мин")+'</p><button class="tb-feature-primary" data-action="claim-reward" '+(chest.available?"":"disabled")+'>'+(chest.available?"ОТКРЫТЬ СУНДУК":"НАГРАДА ПОЛУЧЕНА")+'</button></section>'+
   '<section class="tb-feature-info"><h3>ДОСТИЖЕНИЯ</h3><p>Выполняй задания, покоряй этажи и получай постоянные награды.</p><div class="tb-feature-metrics"><span>Получено достижений <b>'+(c.achievements||[]).length+'</b></span><span>Этаж Башни <b>'+(c.progress.currentStage||1)+'</b></span></div></section>':
   activityScreen==="boss"?
   '<section class="tb-fullscreen-feature tb-boss-feature"><div class="tb-feature-emblem" data-tb-art-token="crown" aria-hidden="true">♛</div><small>ОСОБОЕ ЕЖЕДНЕВНОЕ ИСПЫТАНИЕ</small><h2>СТРАЖ ДНЯ</h2><p>Сразись с могущественным противником и получи награду за победу.</p><div class="tb-feature-metrics"><span>Статус <b>'+(c.daily?.boss?.completed?"ПОБЕЖДЁН":c.daily?.boss?.started?"ПОПЫТКА ИСПОЛЬЗОВАНА":"ДОСТУПЕН")+'</b></span><span>Уровень героя <b>'+(c.level||1)+'</b></span></div><button class="tb-feature-primary" data-action="start-daily-boss" '+(c.daily?.boss?.started?"disabled":"")+'>НАЧАТЬ БОЙ</button></section>':
   '<section class="tb-fullscreen-feature tb-pvp-feature"><div class="tb-feature-emblem" data-tb-art-token="sword" aria-hidden="true">⚔</div><small>АСИНХРОННАЯ АРЕНА</small><h2>СРАЗИСЬ С ЗАПИСАННОЙ СБОРКОЙ</h2><p>Соперник может быть не в игре. Обе сборки фиксируются при назначении дуэли.</p><div class="tb-feature-metrics"><span>Очки арены <b>'+(Number(account.pvpPoints)||0)+'</b></span><span>Статус дуэли <b>'+(pending?"ЕСТЬ ВЫЗОВ":"ГОТОВ")+'</b></span></div>'+pvpDuelControls(c,pending)+pvpGhostConsentMarkup()+'<p class="tb-online-warning">Итог и очки проверяются локально по записанным сборкам, не серверным античитом.</p></section>'+
   '<section class="tb-feature-info"><h3>МАГАЗИН АРЕНЫ</h3><p>Трать очки арены на редкие предметы и косметические награды.</p><button class="tb-feature-secondary" data-action="open-pvp-store">ОТКРЫТЬ НАГРАДЫ АРЕНЫ</button></section>';
  return '<main class="tb-activity-screen tb-activity-'+activityScreen+'"><header class="tb-activity-header"><button type="button" data-action="close-activity" aria-label="Назад">‹</button><div><small>TOWERBOUND · RELIC ARENA</small><h1>'+title+'</h1><p>'+subtitle+'</p></div></header><div class="tb-activity-content">'+content+'</div></main>';
 }
 function mapScreen(){
  const c=live();if(!c)return characterList();
  const daily=engine.dailySnapshot(c.id),chapter=engine.chapterForStage(selectedStage||c.progress.currentStage),modifierChoices=engine.runModifierOptions(c.id),weekly=engine.weeklySnapshot(c.id),account=engine.state.account||{};
  const modifierPlan=engine.getRunModifierPlan(c.id);
  c.run.mapEvents=c.run.mapEvents&&typeof c.run.mapEvents==="object"?c.run.mapEvents:{};c.run.completedMapEvents=Array.isArray(c.run.completedMapEvents)?c.run.completedMapEvents:[];let mapEventsChanged=false;if(!temporaryDisplayRender)for(let n=1;n<=balance.map.total_stages;n++){if(n%balance.map.boss_every===0)continue;if(Object.prototype.hasOwnProperty.call(c.run.mapEvents,n)){if(c.run.mapEvents[n]===null&&gameRandom()<.035){c.run.mapEvents[n]=gameRandom()<.25?"champion":"trial";mapEventsChanged=true;}continue;}if(gameRandom()<.2){const roll=gameRandom();c.run.mapEvents[n]=roll<.035?"secret":roll<.075?"guardian":roll<.17?"champion":roll<.32?"trial":roll<.44?"altar":roll<.56?"chest":roll<.68?"wanderer":roll<.80?"cache":roll<.90?"healing":"merchant";}else c.run.mapEvents[n]=null;mapEventsChanged=true;}if(mapEventsChanged)save();
  const chest=engine.dailyChestSnapshot(c.id),chestMinutes=Math.ceil(chest.remainingMs/60000),chestLabel=chest.available?"🎁 СУНДУК · ГОТОВ":"🎁 СУНДУК · "+Math.floor(chestMinutes/60)+"ч "+(chestMinutes%60)+"м",activeSeason=modifierPlan.entries.find(e=>e.source==="season"),activeDaily=modifierPlan.entries.find(e=>e.source==="daily"),pendingPvp=engine.getPvpPending(),pvpCategoryNames={frame:"Рамка профиля",title:"Титул",weapon_skin:"Облик оружия",relic:"Реликвия аккаунта",class_epic:"Эпическое оружие класса",consumable:"Расходник"},pvpStore=(balance.pvp_store?.items||[]).map(item=>{const owned=item.kind==="character_item"?(account.classEpics||[]).includes(item.classId):false,classBlocked=item.kind==="character_item"&&item.classId!==c.classId;return '<article class="tb-system-product"><div class="tb-system-product-art">'+shopProductIconHtml(item)+'</div><div class="tb-system-product-copy"><b>'+esc(item.name)+'</b><small>'+esc(pvpCategoryNames[item.category]||"Предмет")+' · '+item.price+' '+ruPoints(item.price)+' арены</small></div><button data-pvp-buy="'+item.id+'" '+(owned||classBlocked||(account.pvpPoints||0)<item.price?'disabled':'')+'>'+(owned?(item.kind==="character_item"?"УЖЕ ПОЛУЧЕНО":"УЖЕ КУПЛЕНО"):classBlocked?"ДРУГОЙ КЛАСС":"КУПИТЬ")+'</button></article>';}).join("");
  const cp=c.progress.currentStage-1,healReady=balance.map.checkpoints.includes(cp)&&c.run.healingPenaltyUntil<c.progress.currentStage&&c.run.checkpointHeals<balance.healing.max_checkpoint_heals_per_run,trapStage=selectedStage%13===0,antidotes=(c.bag||[]).filter(x=>x.type==="antidote").reduce((n,x)=>n+(x.quantity||1),0),antidotePrice=Number(balance.economy?.silver_store?.antidote)||15;
  const weeklyRows=weekly.map(q=>'<article class="tb-system-row '+(q.complete?'is-complete':'')+'"><div><b>'+esc(q.name)+'</b><small>'+esc(q.description)+'</small><small>'+esc(q.metric_label)+' · '+Math.min(Number(q.progress)||0,Number(q.target)||0)+' / '+q.target+'</small><div class="tb-task-progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+Math.max(1,Number(q.target)||1)+'" aria-valuenow="'+Math.min(Number(q.progress)||0,Number(q.target)||0)+'"><i style="width:'+Math.min(100,Math.round((Math.min(Number(q.progress)||0,Number(q.target)||0)/Math.max(1,Number(q.target)||1))*100))+'%"></i></div></div>'+(q.claimed?'<span>ПОЛУЧЕНО</span>':q.complete?'<button type="button" data-weekly-claim="'+esc(q.id)+'">ЗАБРАТЬ</button>':'<span>'+Math.min(Number(q.progress)||0,Number(q.target)||0)+'/'+q.target+'</span>')+'</article>').join(""); 
  const difficultyId=c.difficulty||balance.difficulty.default;
  const difficultyMode=balance.difficulty.modes[difficultyId]||balance.difficulty.modes.normal;
  const difficultyLocked=!!(c.run.active||c.run.stage);
  const difficultyOptions=Object.entries(balance.difficulty.modes).map(([id])=>'<option value="'+id+'" '+(id===difficultyId?'selected':'')+'>'+({easy:'Лёгкая',normal:'Обычная',hardcore:'Хардкор'}[id]||id)+'</option>').join('');
  const difficultyXpLoss=Math.round(Math.max(0,Number(difficultyMode.xp_loss_fraction)||0)*100);
  const difficultyItemChance=Math.round(Math.max(0,Number(difficultyMode.item_loss_chance)||0)*100);
  const difficultyLifeLabel=Number(difficultyMode.lives)===1?'1 жизнь':Number(difficultyMode.lives)===3?'3 жизни':Number(difficultyMode.lives)+' жизни';
  const difficultyFlags=[difficultyMode.checkpoints?'контрольные точки доступны':'без контрольных точек',difficultyMode.auto_battle?'автобой доступен':'без автобоя',difficultyMode.potion_belt?'пояс зелий доступен':'без пояса зелий'].join(' · ');
  const difficultyMarkup='<section class="tb-run-difficulty" aria-label="Сложность и последствия забега"><div class="tb-run-difficulty-head"><div><small>ПЕРЕД СТАРТОМ ЗАБЕГА</small><b>СЛОЖНОСТЬ И РИСКИ</b></div><label><span>Режим</span><select data-setting="difficulty" aria-label="Сложность забега" '+(difficultyLocked?'disabled':'')+'>'+difficultyOptions+'</select></label></div><p><strong>При смерти:</strong> −'+difficultyXpLoss+'% опыта текущего забега; '+(difficultyItemChance?'до '+difficultyItemChance+'% шанс потерять один предмет из рюкзака':'без потери предметов')+'. Экипировка и добыча боссов защищены.</p><div class="tb-run-difficulty-foot"><span>'+difficultyLifeLabel+'</span><span>'+difficultyFlags+'</span></div><small>'+(difficultyLocked?'Сложность зафиксирована до завершения текущего забега.':'Выбери режим до старта. После начала забега сменить сложность нельзя.')+'</small></section>';
  const achievementCatalog=balance.achievements?.achievements||[],achievementStates=achievementCatalog.map(a=>({a,status:engine.achievementState(c.id,a.id)}));
  const achievementRows=achievementStates.map(({a,status})=>{const progress=status.progress,target=Math.max(1,status.target),complete=status.ready,claimed=status.claimed,reward=a.reward||{},rewardLabel=reward.medal?"Медаль · без бонуса к силе":(Number(reward.silver)||0)+" серебра"+((reward.cosmetic||[]).length?" · косметическая награда":"");return '<article class="tb-system-row tb-achievement-row '+(claimed?'is-claimed':complete?'is-complete':'')+'" data-achievement-id="'+esc(a.id)+'"><div><b>'+(reward.medal?'✧ ':'')+esc(a.name)+'</b><small>'+esc(a.description)+'</small><small>'+esc(a.metric_label||"Показатель")+' · Прогресс: '+Math.min(progress,target)+'/'+target+'</small><small>Награда: '+esc(rewardLabel)+'</small><div class="tb-task-progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+target+'" aria-valuenow="'+Math.min(progress,target)+'"><i style="width:'+Math.min(100,Math.round(progress/target*100))+'%"></i></div></div>'+(claimed?'<span>'+(reward.medal?'✦ МЕДАЛЬ ПОЛУЧЕНА':'ПОЛУЧЕНО')+'</span>':complete?'<button type="button" data-achievement-claim="'+esc(a.id)+'">ЗАБРАТЬ</button>':'<span>В ПРОЦЕССЕ</span>')+'</article>';}).join("");
  const claimedAchievementCount=achievementStates.filter(row=>row.status.claimed).length,readyAchievementCount=achievementStates.filter(row=>row.status.ready).length;
  const penalty=(c.run.healingPenaltyFrom||0)>0&&c.progress.currentStage>=(c.run.healingPenaltyFrom||0)&&c.progress.currentStage<=c.run.healingPenaltyUntil;
  const remaining=penalty?c.run.healingPenaltyUntil-c.progress.currentStage+1:0;
  const maxAuto=c.progress.highestEver-balance.auto_battle.highest_ever_offset;
  if(!selectedStage||selectedStage>c.progress.highestEver+1)selectedStage=c.progress.currentStage;
  const campAvailable=engine.canUseCampStop(c.id,selectedStage);
  let nodes="";
  for(let stage=1;stage<=balance.map.total_stages;stage++){
   const accessible=stage<=c.progress.highestEver+1,cleared=stage<=c.progress.highestEver;
   const isBoss=stage%balance.map.boss_every===0;
   const isEvent=!isBoss&&!c.run.completedMapEvents.includes(stage)&&!!c.run.mapEvents[stage],isTrial=isEvent&&c.run.mapEvents[stage]==="trial",isChampion=isEvent&&c.run.mapEvents[stage]==="champion",isSecret=isEvent&&c.run.mapEvents[stage]==="secret",isGuardian=isEvent&&["guardian","secret_boss"].includes(c.run.mapEvents[stage]),isSecretCache=isEvent&&c.run.mapEvents[stage]==="secret_cache";
   const selected=stage===selectedStage;
   const restStopReady=cleared&&engine.canUseCampStop(c.id,stage);
   nodes+='<button type="button" class="tb-map-node '+(cleared?"cleared ":"")+(selected?"selected ":"")+(isBoss?"boss":"")+(isEvent?" is-event":"")+(isTrial?" is-trial":"")+(isChampion?" is-champion":"")+(isSecret||isSecretCache?" is-secret":"")+(isGuardian?" is-guardian":"")+(restStopReady?" has-camp-stop":"")+'" data-stage="'+stage+'" title="Этап '+stage+(isChampion?' · Чемпион Башни':isTrial?' · Испытание Башни':' · рекомендуемая мощь '+Math.round(500+stage*150))+'" '+(!accessible?"disabled":"")+'><span class="tb-map-info" aria-hidden="true">i</span><strong>'+(isBoss?"♛":isChampion||isGuardian?"♛":isSecret||isSecretCache?"✧":isTrial?"⚔":isEvent?"?":cleared?"✓":stage)+'</strong>'+(cleared?"":'<small>'+(isBoss?"БОСС":isGuardian?"ХРАНИТЕЛЬ":isSecretCache?"ТАЙНИК ОРДЕНА":isSecret?"ТАЙНАЯ КОМНАТА":isChampion?"ЧЕМПИОН":isTrial?"ИСПЫТАНИЕ":isEvent?"СОБЫТИЕ":"ЭТАП")+'</small>')+(restStopReady?'<small class="tb-map-camp-label">🔥 ПРИВАЛ</small>':'')+'<small class="tb-map-power">Рек. Мощь: '+Math.round(500+stage*150)+'</small></button>';
  }

  const towerMapMarkup=towerMapOpen?(()=>{
   const currentFloor=Math.min(250,Math.max(1,Number(c.progress.currentStage)||1));
   let floorNodes="";
   const routePoints=[];
   for(let index=0;index<250;index++){
    const stage=index+1;
    const row=Math.floor(index/10),step=index%10,col=row%2===0?step:9-step;
    routePoints.push((50+col*100)+","+(50+row*100));
    const accessible=stage<=c.progress.highestEver+1,cleared=stage<=c.progress.highestEver,isBoss=stage%balance.map.boss_every===0;
    const eventType=c.run.mapEvents?.[stage],isEvent=!isBoss&&!c.run.completedMapEvents.includes(stage)&&!!eventType;
    const selected=stage===selectedStage,isCurrent=stage===currentFloor;
    const isElite=["champion","guardian","secret_boss"].includes(eventType),isTrial=eventType==="trial",isSecret=["secret","secret_cache"].includes(eventType);
    const kind=isBoss?"БОСС":isElite?"ЭЛИТА":isTrial?"ИСПЫТАНИЕ":isSecret?"ТАЙНА":isEvent?"СОБЫТИЕ":cleared?"ПРОЙДЕН":"ЭТАЖ";
    floorNodes+='<button type="button" class="tb-tower-floor-node '+(cleared?"is-cleared ":"")+(selected?"is-selected ":"")+(isCurrent?"is-current ":"")+(isBoss?"is-boss ":"")+(isElite?"is-elite ":"")+(isEvent?"is-event ":"")+'" data-stage="'+stage+'" style="--floor-col:'+(col+1)+';--floor-row:'+(row+1)+'" '+(!accessible?'disabled':'')+' aria-label="Этаж '+stage+' · '+kind+'"><strong>'+(isBoss?"♛":cleared?"✓":stage)+'</strong></button>';
   }
   const currentChapter=Math.floor((currentFloor-1)/50)+1;
   return '<section class="tb-tower-map-overlay" role="dialog" aria-modal="true" aria-label="Карта всех этажей Башни"><header class="tb-tower-map-head"><div><small>TOWERBOUND · ВОСХОЖДЕНИЕ</small><strong>ЭТАЖ '+currentFloor+' <i>/ 250</i></strong><span>Пройдено '+c.progress.highestEver+' · Глава '+currentChapter+'</span></div><button type="button" data-action="tower-map-close" aria-label="Закрыть карту">×</button></header><div class="tb-tower-map-tools"><span><i class="done"></i> Пройдено <i class="active"></i> Текущий <i class="locked"></i> Закрыто <i class="boss"></i> Босс</span><span class="tb-map-layout-hint">250 ЭТАЖЕЙ · МАРШРУТ ЗМЕЙКОЙ</span></div><div class="tb-tower-map-scroll" id="tbTowerMapScroll"><section class="tb-tower-map-segment" data-chapter="'+currentChapter+'"><svg class="tb-tower-route-lines" viewBox="0 0 1000 2500" preserveAspectRatio="none" aria-hidden="true"><polyline points="'+routePoints.join(" ")+'"/></svg>'+floorNodes+'</section></div></section>';
  })():"";
  const heroLevel=Math.max(1,Number(c.level)||1),maxHeroLevel=Math.max(1,Number(balance.xp_curve?.max_level)||100),heroXpTotal=Math.max(0,Number(c.xp)||0);
  let xpBeforeLevel=0;
  for(let xpLevel=1;xpLevel<heroLevel&&xpLevel<maxHeroLevel;xpLevel++)xpBeforeLevel+=engine.requiredXp(xpLevel);
  const atLevelCap=heroLevel>=maxHeroLevel,xpNeeded=atLevelCap?0:Math.max(1,Number(engine.requiredXp(heroLevel))||1),xpIntoLevel=atLevelCap?0:Math.max(0,heroXpTotal-xpBeforeLevel),xpPercent=atLevelCap?100:Math.max(0,Math.min(100,xpIntoLevel/xpNeeded*100));
  const xpLabel=atLevelCap?"МАКСИМАЛЬНЫЙ УРОВЕНЬ":Math.floor(xpIntoLevel).toLocaleString("ru-RU")+" / "+xpNeeded.toLocaleString("ru-RU");
  const combatStats=engine.getCombatStats(c),heroPower=engine.combatPower(c),heroMaxHp=Math.max(1,Number(combatStats.maxHp)||Number(engine.maxHp(c))||1);
  const currentFloor=Math.max(1,Math.min(250,Number(c.progress.currentStage)||1)),highestFloor=Math.max(0,Math.min(250,Number(c.progress.highestEver)||0)),towerProgress=Math.max(0,Math.min(100,highestFloor/250*100));
  const livesMax=Math.max(1,Number(difficultyMode.lives)||1),livesNow=Math.max(0,Number(c.run.lives??livesMax)||0),runInProgress=!!(c.run.active||c.run.stage);
  const heroBranchId=typeof c.branch==="object"?(c.branch?.id||c.branch?.name||""):String(c.branch||"");
  const heroBranchEntry=(classData(c).branches||[]).find(item=>(typeof item==="string"?item:item.id)===heroBranchId);
  const heroBranchLabel=heroBranchEntry?(typeof heroBranchEntry==="string"?heroBranchEntry:(heroBranchEntry.name||heroBranchEntry.title||heroBranchEntry.id)):heroBranchId;
  const heroPowerLabel=heroPower.toLocaleString("ru-RU");
  const attackLabel=Number(combatStats.attack||0).toLocaleString("ru-RU");
  const defenseLabel=Number(combatStats.defense||0).toLocaleString("ru-RU");
  const healthLabel=heroMaxHp.toLocaleString("ru-RU");
  const recommendedPower=Math.round(500+currentFloor*150).toLocaleString("ru-RU");
  const topIdentity=heroProfileTopBar(c);
  const brandMarkup='<div class="tb-home-brand" role="img" aria-label="TowerBound Relic Arena"><b>TOWERBOUND</b><span class="tb-home-brand-ornament" aria-hidden="true"><i></i><span>◆</span><i></i></span><small>RELIC ARENA</small></div>';
  const heroStats='<section class="tb-home-hero-stats" aria-label="Характеристики выбранного героя">'+
   '<div class="tb-home-hero-identity"><span class="tb-home-hero-medallion"><img src="'+esc(characterPortrait(c))+'" alt="" loading="eager"></span><div><b>'+esc(c.name)+'</b><small>'+esc(clsName(c))+(heroBranchLabel?' · '+esc(heroBranchLabel):'')+'</small></div><span class="tb-home-power"><b>'+heroPowerLabel+'</b><small>БОЕВАЯ МОЩЬ</small></span></div>'+
   '<div class="tb-home-stat-row"><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20 17 7m-2-4 6 6M3 8l13 13M7 4l13 13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg><span><b>'+attackLabel+'</b><small>УРОН</small></span></div><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21S3 16 3 9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c0 7-9 12-9 12Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg><span><b>'+healthLabel+'</b><small>ЗДОРОВЬЕ</small></span></div><div><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2 20 5v6c0 5-3.5 8.5-8 11-4.5-2.5-8-6-8-11V5Z" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round"/></svg><span><b>'+defenseLabel+'</b><small>ЗАЩИТА</small></span></div></div><span class="tb-home-stats-chevron" aria-hidden="true">›</span></section>';
  const sceneMarkup='<section class="tb-home-scene" data-panel="tb-tower-hero" aria-label="Рыцарь перед готической Башней">'+
   '<img class="tb-home-scene-art" src="./assets/ui/main-menu/tb-menu-background.jpg" alt="Рыцарь в красном плаще перед готической Башней" decoding="async" fetchpriority="high">'+
   '<div class="tb-home-scene-shade" aria-hidden="true"></div>'+
   '<div class="tb-home-floor-card"><em class="tb-home-floor-info" aria-hidden="true">i</em><small>ТЕКУЩИЙ ЭТАЖ</small><b>БАШНЯ</b><strong>'+currentFloor+'</strong><i>РЕКОМЕНДУЕМАЯ МОЩЬ: '+recommendedPower+'</i></div>'+
   '<button type="button" class="tb-home-start-button '+(runInProgress?'tb-home-start-button--run':'tb-home-start-button--new')+'" data-action="start" aria-label="В бой"><span class="tb-home-start-cross" aria-hidden="true"><svg viewBox="0 0 48 48"><path d="m9 7 28 34M39 7 11 41M7 10l5-5 7 7-5 5ZM36 31l7 7-5 5-7-7ZM41 10l-5-5-7 7 5 5ZM12 31l-7 7 5 5 7-7Z" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></span><span><b>В БОЙ!</b><small>'+(runInProgress?"ЭТАЖ "+currentFloor:"ПОКОРИТЕ НОВЫЕ ЭТАЖИ")+'</small></span></button></section>';
  const prestartActions='<div class="tb-home-prestart-actions"><button type="button" data-action="skip-floors" '+(highestFloor<10?'disabled title="Откроется после 10 пройденных этажей"':"")+'><b>ПРОПУСК ЭТАЖЕЙ</b><small>'+(highestFloor<10?'Доступно после 10-го этажа':'Выбрать стартовый этаж')+'</small></button>'+
   '<button type="button" data-action="tower-map-focus"><b>ВСЕ ЭТАЖИ</b><small>Открыть карту Башни</small></button>'+(campAvailable?'<button type="button" data-action="open-camp"><b>ПРИВАЛ</b><small>Услуги лагеря</small></button>':"")+'</div>';
  const prestartMarkup='<section class="tb-home-prestart" aria-label="Перед стартом забега"><header><b>Перед стартом забега</b></header>'+
   '<div class="tb-home-prestart-grid"><div class="tb-home-difficulty">'+difficultyMarkup+'</div>'+
   '<button type="button" class="tb-home-reset-button" data-action="reset-floors"><span>⟲</span><b>Сброс этажа</b><small>Вернуть 100% ОЗ</small></button></div>'+prestartActions+'</section>';
  const quickActions='<section class="tb-home-quick-actions tb-map-quick-panel" aria-label="Быстрый доступ">'+
   '<button type="button" data-action="open-season-modifiers"><i aria-hidden="true" data-tb-art-token="ghost"><svg viewBox="0 0 24 24"><path d="M12 3a7 7 0 0 0-7 7c0 2.5 1.3 4.4 3 5.5V19h8v-3.5c1.7-1.1 3-3 3-5.5a7 7 0 0 0-7-7Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><circle cx="9" cy="10" r="1.5" fill="currentColor"/><circle cx="15" cy="10" r="1.5" fill="currentColor"/><path d="M10 16.5h4" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></i><b>Дикие правила</b></button>'+
   '<button type="button" data-action="open-rewards"><i aria-hidden="true" data-tb-art-token="chest"><svg viewBox="0 0 24 24"><path d="M7 4h10v4a5 5 0 0 1-10 0Z M7 6H4v2a3 3 0 0 0 3 3 M17 6h3v2a3 3 0 0 1-3 3 M12 13v4 M9 17h6v3H9Z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/></svg></i><b>Награды</b></button>'+
   '<button type="button" data-action="open-rating"><i aria-hidden="true" data-tb-art-token="crown"><svg viewBox="0 0 24 24"><path d="M4 20V11h4v9zM10 20V4h4v16zM16 20v-7h4v7z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M3 20h18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg></i><b>Рейтинг</b></button></section>';
  const seasonalMarkup='<section id="tbSeasonalStatus" class="tb-seasonal-status" data-season-modifier="'+esc(activeSeason?.modifier?.id||"")+'"><div><b>СЕЗОННЫЙ МОДИФИКАТОР</b><p>'+esc(activeSeason?.modifier?.name||"Определится при старте")+'</p><small>'+esc(modifierEntryStatus(activeSeason,modifierPlan))+'</small></div><div><b>МОДИФИКАТОР ДНЯ</b><p>'+esc(activeDaily?.modifier?.name||"Нет модификатора")+'</p><small>'+esc(modifierEntryStatus(activeDaily,modifierPlan))+'</small></div></section>';
  const modifierPanel='<section class="tb-run-modifier-panel"><div class="tb-daily-heading"><div><div class="tb-eyebrow">'+(modifierPlan.locked?"ТЕКУЩИЙ ЗАБЕГ":"НОВЫЙ ЗАБЕГ")+'</div><h3>Комбинация модификаторов · '+modifierPlan.activeIds.length+' / '+modifierPlan.maxActive+'</h3></div></div><p>'+esc(modifierSummary(modifierPlan))+'</p>'+(modifierPlan.locked?'<p>Условие: '+esc(modifierPlan.entries.find(e=>e.source==="run")?.modifier?.name||"без модификатора")+'</p>':modifierChoices.map(m=>'<button data-run-modifier="'+esc(m.id)+'" class="'+(modifierPlan.selectedId===m.id?"active":"")+'"><b>'+esc(m.name)+'</b><small>'+esc(modifierEffectsText(m))+'</small></button>').join(""))+'<button type="button" data-action="open-season-modifiers">СОЧЕТАНИЯ И ОГРАНИЧЕНИЯ</button></section>';
  const artisan=engine.getArtisanContracts(c.id),artisanRows=artisan.contracts.map(q=>'<article class="tb-system-row '+(q.complete?'is-complete':'')+'" data-artisan-contract="'+esc(q.id)+'"><div><b>'+esc(q.name)+'</b><small>'+esc(q.description)+'</small><small>'+esc(q.metricLabel)+' · '+q.progress+' / '+q.target+' · '+esc(q.seal)+'</small><div class="tb-task-progress" role="progressbar" aria-valuemin="0" aria-valuemax="'+q.target+'" aria-valuenow="'+q.progress+'"><i style="width:'+Math.round(q.progress/q.target*100)+'%"></i></div></div>'+(q.claimed?'<span>✦ ПЕЧАТЬ ПОЛУЧЕНА</span>':q.canClaim?'<button type="button" data-artisan-claim="'+esc(q.id)+'" data-artisan-week="'+esc(artisan.week)+'">ПЕЧАТЬ</button>':'<span>'+q.progress+'/'+q.target+'</span>')+'</article>').join("");
  const artisanJournal=artisan.seals.length?'<details class="tb-system-card" data-artisan-journal><summary><b>ЖУРНАЛ ПЕЧАТЕЙ</b><span>'+artisan.seals.length+' · последние 52 недели</span></summary>'+artisan.seals.slice().reverse().map(seal=>'<div class="tb-system-row"><div><b>✦ '+esc(artisan.contracts.find(q=>q.id===seal.contractId)?.seal||"Печать")+'</b><small>Неделя с '+esc(seal.week)+'</small></div></div>').join("")+'</details>':"";
  const artisanPanel='<section class="tb-weekly-tasks" aria-label="Ремесленные контракты"><div class="tb-system-row"><div><b>РЕМЕСЛЕННЫЕ КОНТРАКТЫ</b><small>Неделя с '+esc(artisan.week)+' · общие для всех героев. Печати — памятные знаки без боевых бонусов. В журнале за последние 52 недели: '+artisan.seals.length+'</small>'+(!artisan.valid||artisan.clockBlocked?'<small>Журнал недоступен: проверь дату устройства.</small>':'')+'</div><span>✦</span></div>'+artisanRows+artisanJournal+'</section>';
  const weeklyPanel='<details class="tb-system-card tb-weekly-panel"><summary><b>ЕЖЕНЕДЕЛЬНЫЕ ЗАДАНИЯ</b><span>'+weekly.filter(q=>q.complete).length+'/'+weekly.length+' выполнено · обновление в понедельник</span></summary><div class="tb-weekly-tasks">'+weeklyRows+'</div>'+artisanPanel+'</details>';
  const achievementPanel='<details class="tb-system-card tb-achievements-panel"><summary><b>ДОСТИЖЕНИЯ</b><span>'+claimedAchievementCount+'/'+(balance.achievements?.achievements||[]).length+' получено · '+readyAchievementCount+' доступны</span></summary><div class="tb-achievement-list">'+achievementRows+'</div></details>';
  const pvpPanel='<details class="tb-system-card tb-map-pvp"><summary><b>PvP-АРЕНА · '+(account.pvpPoints||0)+' ОЧКОВ</b><span>Асинхронные дуэли и награды</span></summary><div class="tb-map-pvp-content"><p>Поиск опубликованной сборки реального игрока по боевой мощи ±15%. Боты отключены. Обе записанные сборки фиксируются при назначении.</p>'+pvpDuelControls(c,pendingPvp)+pvpGhostConsentMarkup()+'<div class="tb-system-products">'+pvpStore+'</div><p class="tb-online-warning">Результат и очки проверяются локально по записанным сборкам. Серверный античит и подтверждённый рейтинг дуэлей отсутствуют.</p></div></details>';
  const chapterPanel='<section class="tb-chapter-card" style="background-image:linear-gradient(90deg,#0b1020ed,#0b102080),url(\''+(chapter?.background||"")+'\')"><div class="tb-eyebrow">ГЛАВА '+(chapter?.id||1)+' / 5 · ЭТАПЫ '+(chapter?.stages?.join("–")||"1–50")+'</div><h2>'+esc(chapter?.name||"Порог семи печатей")+'</h2><p>'+esc(chapter?.lore||"")+'</p></section>';
  const penaltyMarkup=penalty?'<div class="tb-penalty">−20% ОПЫТА АКТИВНО · ОСТАЛОСЬ '+remaining+' ЭТАЖЕЙ</div>':"";
  const endlessMarkup=c.level>=50?'<div class="tb-map-mode-actions"><span class="tb-tower-map-record">♜ Рекорд Башни: '+(window.TowerboundEndgame?.getTowerRecord?.()||0)+' этаж</span><button type="button" class="tb-tower-map-button" data-eg-launch="tower">♜ БЕСКОНЕЧНАЯ БАШНЯ</button></div>':"";
  const progressMarkup='<div class="tb-progressline"><span>Наивысший этап: <b>'+highestFloor+'/250</b></span><span>Следующий: <b>'+currentFloor+'</b></span><span>Чекпоинты: <b>'+c.progress.checkpoints.join(" · ")+'</b></span></div>';
  const moreMarkup='<details class="tb-home-more"><summary><span>ДОПОЛНИТЕЛЬНЫЕ СИСТЕМЫ</span><small>ЗАДАНИЯ · ДОСТИЖЕНИЯ · МОДИФИКАТОРЫ · PvP</small></summary><div class="tb-home-more-content">'+seasonalMarkup+chapterPanel+modifierPanel+weeklyPanel+achievementPanel+pvpPanel+
   '<div class="tb-home-more-buttons"><button type="button" data-action="open-daily-boss">ДНЕВНОЙ БОСС</button><button type="button" data-action="open-season-modifiers">СЕЗОННЫЕ МОДИФИКАТОРЫ</button><button type="button" data-action="auto-battle">АВТОБОЙ · ДО РЕКОРДА −10 · 50% ОПЫТА</button></div>'+
   penaltyMarkup+progressMarkup+endlessMarkup+dailyChallengeLeaderboardMarkup()+
   '<div class="tb-bottom-strip"><span>Прогресс героя сохраняется между забегами</span><span>'+(c.heroic?"ГЕРОИЧЕСКИЙ РЕЖИМ":"ОБЫЧНЫЙ РЕЖИМ")+'</span></div></div></details>';
  return header()+
   '<section class="tb-map-screen tb-home-reference-screen">'+
    topIdentity+brandMarkup+heroStats+sceneMarkup+prestartMarkup+quickActions+moreMarkup+
    '<div class="tb-map-layout tb-map-layout-legacy" hidden style="display:none!important" aria-hidden="true"><div class="tb-map-scroll"><div class="tb-map-grid">'+nodes+'</div></div></div>'+towerMapMarkup+
   '</section>';
 }
 function branchSkills(c){return skills.filter(skill=>skill.class_id===c.classId&&skill.branch_id===c.branch);}
 function resolveSkill(c,skillId){
  const base=(classData(c).base_skills||[]).find(skill=>skill.id===skillId);
  const catalog=skills.find(skill=>skill.id===skillId&&skill.class_id===c.classId);
  const source=base||catalog;
  if(!source)return null;
  const effect=balance.skill_effects[source.effect_template]||balance.skill_effects.strike||{};
  const unlockLevel=Number.isFinite(Number(source.unlock_level))?Number(source.unlock_level):1;
  const damage=Number(source.damage??source.damage_multiplier??effect.damage_multiplier??effect.heal_multiplier??effect.power_multiplier??0)||0;
  const defaultSkillCost=c.classId==="duelist"?(balance.resources.class_costs?.duelist?.attack_skill??22):(balance.resources.action_costs.attack_skill??0);
  const cost=Number(source.cost??source.resource_cost??effect.resource_cost??defaultSkillCost)||0;
  const skill={...source,unlock_level:unlockLevel,damage,cost,damage_multiplier:Number(source.damage_multiplier??source.damage??effect.damage_multiplier??1)||1,resource_cost:cost};
  if(skill.class_id&&skill.class_id!==c.classId)return null;
  if(skill.branch_id&&skill.branch_id!==c.branch)return null;
  return skill;
 }
 function getSkillStats(character,skill){
  const effect=balance.skill_effects[skill.effect_template]||balance.skill_effects.strike||{},saved=character.skillUpgrades?.[skill.id]||{},level=Math.max(1,Math.min(3,Number(saved.level)||1)),type=saved.type==="cost"||saved.type==="power"?saved.type:null,stacks=level-1;
  const baseCost=character.classId==="duelist"?(balance.resources.class_costs?.duelist?.attack_skill??22):(skill.cost??skill.resource_cost??effect.resource_cost??balance.resources.action_costs.attack_skill??0);
  return {level,type,cost:Math.max(0,baseCost*(type==="cost"?1-.2*stacks:1)),powerMultiplier:type==="power"?1+.2*stacks:1};
 }
 function skillSummary(skill,c){
  const effect=balance.skill_effects[skill.effect_template]||balance.skill_effects.strike||{};
  const cost=getSkillStats(c,skill).cost;
  const cooldown=skill.cooldown_turns??effect.cooldown_turns??effect.cooldown??0;
  const multiplier=skill.damage_multiplier??effect.damage_multiplier;
  const type=effect.type||"strike";
  let power="Эффект";
  if(["strike","aoe","dot","execute","control"].includes(type)&&multiplier!=null)power="Урон "+Math.round(Number(multiplier)*100)+"%";
  else if(type==="heal"||type==="hot")power="Лечение "+Math.round(Number(effect.heal_multiplier||0)*100)+"%";
  else if(type==="shield")power="Щит "+Math.round(Number(effect.shield_fraction||0)*100)+"%";
  else if(type==="buff"||type==="debuff")power="Эффект "+Math.round(Number(effect.power_multiplier||0)*100)+"%";
  return power+" · "+cost+" ресурса · Откат "+(cooldown||"—")+" х.";
 }
 function ensureLoadout(c){
  const base=(classData(c).base_skills||[]).filter(skill=>c.level>=(Number.isFinite(Number(skill.unlock_level))?Number(skill.unlock_level):1)),branch=branchSkills(c).filter(skill=>c.level>=(Number.isFinite(Number(skill.unlock_level))?Number(skill.unlock_level):1));
  const unlocked=[...base,...branch].filter((skill,index,all)=>all.findIndex(other=>other.id===skill.id)===index);
  const chosen=(Array.isArray(c.activeSkills)?c.activeSkills:Array.isArray(c.skillLoadout)?c.skillLoadout:[]).filter(id=>unlocked.some(skill=>skill.id===id)).filter((id,index,all)=>all.indexOf(id)===index).slice(0,6);
  for(const skill of unlocked){if(chosen.length>=6)break;if(!chosen.includes(skill.id))chosen.push(skill.id);}
  c.activeSkills=chosen;c.skillLoadout=chosen;return Array.from({length:6},(_,index)=>unlocked.find(skill=>skill.id===chosen[index])||null);
 }
 function activeSkill(c){return ensureLoadout(c).find(Boolean)||null;}

 function showSkillReplacementDialog(slotIndex){
  const c=live();if(!c)return;
  const slots=ensureLoadout(c),current=slots[slotIndex],base=(classData(c).base_skills||[]),branch=branchSkills(c),available=[...base,...branch].filter((skill,index,all)=>c.level>=(Number(skill.unlock_level)||1)&&all.findIndex(other=>other.id===skill.id)===index);
  const overlay=document.createElement("div");overlay.className="tb-skill-replace-overlay";
  overlay.innerHTML='<section class="tb-skill-replace-dialog" role="dialog" aria-modal="true" aria-label="Замена активного навыка"><header><div><small>НАСТРОЙКА БОЕВОЙ ПАНЕЛИ · СЛОТ '+(slotIndex+1)+'</small><h3>ВЫБЕРИ НАВЫК</h3><p>Замена действует для текущего персонажа.</p></div><button type="button" data-skill-replace-close aria-label="Закрыть">×</button></header><div class="tb-skill-replace-list">'+available.map(skill=>'<button type="button" data-skill-replacement="'+esc(skill.id)+'" '+(current?.id===skill.id?'disabled':'')+'><b>'+esc(skill.name)+'</b><small>'+esc(humanSkillDescription(profileSkillDetails(skill,c)))+'</small><span>'+(current?.id===skill.id?'УЖЕ В СЛОТЕ':'ВЫБРАТЬ')+'</span></button>').join("")+'</div></section>';
  root.appendChild(overlay);
  overlay.addEventListener("click",event=>{if(event.target===overlay||event.target.closest("[data-skill-replace-close]")){overlay.remove();return;}const choice=event.target.closest("[data-skill-replacement]");if(!choice)return;const chosen=ensureLoadout(c).map(skill=>skill?.id||null);chosen[slotIndex]=choice.dataset.skillReplacement;c.activeSkills=chosen.filter(Boolean);c.skillLoadout=c.activeSkills.slice(0,6);overlay.remove();save();render();notify("Активный навык заменён");});
 }

 function counterAbility(c){return balance.skills.counter_abilities[c.classId];}
 function ultimateAbility(c){return balance.skills.ultimates[c.classId];}
 function settings(){return engine?.state.account?.settings||{};}
 function tactileFeedback(kind,ticket=null){try{return window.TowerboundHaptics?.emit(kind,{ticket,automatic:!!(autoReplaySession||live()?.run?.stage?.autoReplay),prefs:settings()})||false;}catch(_){return false;}}
 function hapticSettingMarkup(prefs){const supported=window.TowerboundHaptics?.supported()===true;return '<label class="tb-account-setting"><span><b>Вибрация</b><small>'+(supported?'Короткий отклик в бою и при наградах. Независимо от звука; зависит от устройства.':'Не поддерживается этим браузером (в том числе Safari на iPhone). Визуальные эффекты остаются.')+'</small></span><input type="checkbox" data-setting="haptics_enabled" '+(prefs.haptics_enabled===true&&supported?' checked':'')+(supported?'':' disabled')+'></label>';}
 function playSfx(kind){
  const prefs=settings(),volume=prefs.sound_enabled===false?0:Math.max(0,Math.min(1,(prefs.volume_master??1)*(prefs.volume_effects??.8)));
  if(volume<=0||document.hidden)return;
  try{
   const AudioCtor=window.AudioContext||window.webkitAudioContext;if(!AudioCtor)return;
   if(!audioContext)audioContext=new AudioCtor();
   const ctx=audioContext;if(ctx.state==="suspended"){const r=ctx.resume();r?.catch?.(()=>{});}
   const catalogue={click:["triangle",720,500,.045,.1],card:["triangle",1250,690,.075,.08],endturn:["sawtooth",245,58,.19,.12],hit:["triangle",180,45,.11,.14],physical:["triangle",210,48,.10,.17],crit:["square",920,115,.16,.13],hurt:["sawtooth",105,42,.16,.14],
    fire:["sawtooth",430,85,.17,.12],ice:["sine",1760,1190,.19,.12],water:["sine",430,720,.16,.13],earth:["triangle",82,30,.20,.18],poison:["triangle",510,270,.22,.11],dark:["sine",175,52,.24,.14],light:["sine",880,1320,.21,.11],lightning:["square",1550,210,.08,.095],arcane:["triangle",760,1140,.18,.11],bleed:["sawtooth",315,135,.10,.09],block:["triangle",480,205,.12,.17],heal:["sine",523,1046,.24,.11]};
   const key=({holy:"light",frost:"ice",magic:"arcane"})[kind]||kind,p=catalogue[key]||catalogue.click;
   let bank=playSfx.bank;if(!bank||bank.ctx!==ctx){const gain=ctx.createGain();gain.connect(ctx.destination);bank=playSfx.bank={ctx,gain,voices:new Set(),last:new Map()};}
   const now=ctx.currentTime,last=bank.last.get(key);if(last!==undefined&&now-last<.065)return;bank.last.set(key,now);
   bank.gain.gain.cancelScheduledValues(now);bank.gain.gain.setValueAtTime(volume,now);
   // Existing level/loot chimes share the same managed bank and actual mute controls.
   const notes=key==="level"?[523.25,659.25,783.99,1046.5]:key==="loot"?[659.25,830.61,987.77]:null;
   const tones=notes?notes.map((frequency,i)=>({spec:["sine",frequency,frequency,.18,.11],delay:i*.105})):[{spec:p,delay:0}];
   for(const {spec,delay} of tones){
    while(bank.voices.size>=12){const oldest=bank.voices.values().next().value;oldest();}
    const start=now+delay,[wave,from,to,duration,level]=spec,osc=ctx.createOscillator(),gain=ctx.createGain();osc.type=wave;
    osc.frequency.setValueAtTime(from,start);osc.frequency.exponentialRampToValueAtTime(Math.max(25,to),start+duration);
    gain.gain.setValueAtTime(.0001,start);gain.gain.exponentialRampToValueAtTime(level,start+.008);gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
    osc.connect(gain);gain.connect(bank.gain);let ended=false;
    const dispose=()=>{if(ended)return;ended=true;bank.voices.delete(dispose);try{osc.onended=null;osc.stop();}catch(_){}try{osc.disconnect();gain.disconnect();}catch(_){}};
    bank.voices.add(dispose);osc.onended=dispose;osc.start(start);osc.stop(start+duration+.02);
   }
  }catch(error){}
 }
 function syncMusic(){
  if(!audioContext)return;
  const prefs=settings(),enabled=prefs.music_enabled!==false,volume=Math.max(0,Math.min(1,(prefs.volume_master??1)*(prefs.volume_music??.7))),now=audioContext.currentTime;
  const bank=playSfx.bank;
  if(bank){const effects=prefs.sound_enabled===false?0:Math.max(0,Math.min(1,(prefs.volume_master??1)*(prefs.volume_effects??.8)));bank.gain.gain.cancelScheduledValues(now);bank.gain.gain.setValueAtTime(document.hidden?0:effects,now);if(!effects||document.hidden)for(const dispose of [...bank.voices])dispose();}
  if(!musicNodes&&(!enabled||volume<=0||document.hidden))return;
  if(!musicNodes){
   const master=audioContext.createGain();master.gain.value=0;master.connect(audioContext.destination);
   const low=audioContext.createOscillator(),high=audioContext.createOscillator();
   low.type="sine";high.type="triangle";low.frequency.value=55;high.frequency.value=82.41;
   const lowGain=audioContext.createGain(),highGain=audioContext.createGain();lowGain.gain.value=.7;highGain.gain.value=.18;
   low.connect(lowGain);high.connect(highGain);lowGain.connect(master);highGain.connect(master);
   low.start();high.start();musicNodes={master,low,high};
  }
  const freq=screen==="battle"?[73.42,110]:[55,82.41],target=enabled&&!document.hidden?volume*.045:0;
  musicNodes.low.frequency.setTargetAtTime(freq[0],now,1.2);musicNodes.high.frequency.setTargetAtTime(freq[1],now,1.2);
  musicNodes.master.gain.cancelScheduledValues(now);if(target===0)musicNodes.master.gain.setValueAtTime(0,now);else musicNodes.master.gain.setTargetAtTime(target,now,.45);
 }
 function unlockAudioAndMusic(){
  try{const AudioCtor=window.AudioContext||window.webkitAudioContext;if(!AudioCtor||document.hidden)return;const prefs=settings();if((prefs.volume_master??1)<=0||((prefs.sound_enabled===false||(prefs.volume_effects??.8)<=0)&&(prefs.music_enabled===false||(prefs.volume_music??.7)<=0)))return;if(!audioContext)audioContext=new AudioCtor();if(audioContext.state==="suspended"){const r=audioContext.resume();r?.catch?.(()=>{});}syncMusic();}catch(error){}
 }
 // The active RPG owns audio, including polish-layer reward and level chimes.
 window.TowerboundGameAudio=Object.freeze({play:kind=>{if(engine?.state)playSfx(kind);},sync:()=>{if(engine?.state)syncMusic();}});
 function elementIcon(type){return({fire:"🔥",ice:"❄",dark:"☠",physical:"⚔"})[type]||"◇";}
 function elementLabel(type){return({fire:"Огонь",ice:"Лёд",dark:"Тьма",physical:"Физический"})[type]||type;}
 function selectBattleTarget(index,redraw=true){
  if(battle?.pendingCardChoice)return false;
  if(!battle||battle.isCardAnimating||!battle.enemies[index])return false;
  if(!battle.enemies[index].alive||battle.enemies[index].hp<=0)return false;
  if(battle.telegraph&&battle.busy){notify("Дождись завершения хода противника");return false;}
  try{engine.selectTarget(live().id,index);}catch(error){notify(error.message);return false;}
  battle.targetIndex=index;battle.enemy=battle.enemies[index];battle.enemyStats=engine.getEnemyStats(live().id,battle.stage,battle.enemy);
  battle.enemyHp=battle.enemy.hp;battle.enemyMax=battle.enemy.maxHp;battle.shield=battle.enemy.shield||0;
  if(redraw){save();render();}
  else root.querySelectorAll(".new-enemy-item[data-target]").forEach(node=>{const selected=Number(node.dataset.target)===index;node.classList.toggle("selected",selected);node.setAttribute("aria-pressed",String(selected));});
  return true;
 }
 function setBattleTarget(index){
  if(battle?.pendingCardChoice)return;
  if(!battle||battle.isCardAnimating||!battle.enemies[index])return;
  if(!battle.enemies[index].alive||battle.enemies[index].hp<=0){
   const next=battle.enemies.find(enemy=>enemy.alive&&enemy.hp>0);
   if(next){selectBattleTarget(next.index);return;}
   finishCurrentEnemy();return;
  }
  selectBattleTarget(index);
 }
 function processCombo(slotIndex){
  if(!battle||!Number.isInteger(Number(slotIndex)))return;
  const c=live(),slot="slot"+(Number(slotIndex)+1),configs=(balance.combos?.combos||[]).filter(combo=>combo.class===c.classId);
  battle.comboProgress=battle.comboProgress||{};
  for(const combo of configs){
   const progress=Math.max(0,Number(battle.comboProgress[combo.id])||0),expected=combo.chain[progress];
   if(expected===slot){
    const next=progress+1;
    if(next>=combo.chain.length){
     const multiplier=Math.max(1,Number(combo.bonus.damage_mult)||1);
     battle.nextHitDamageMultiplier=Math.max(Number(battle.nextHitDamageMultiplier)||1,multiplier);
     if(combo.bonus.guaranteed_crit)battle.nextHitGuaranteedCrit=true;
     battle.comboProgress[combo.id]=0;
     logCombatEvent(combo.label+" · следующая атака ×"+multiplier+(combo.bonus.guaranteed_crit?" · гарантированный крит":"") ,"#e6c27f");
    }else battle.comboProgress[combo.id]=next;
   }else battle.comboProgress[combo.id]=combo.chain[0]===slot?1:0;
  }
 }
 function activeComboNextSlots(){
  if(!battle)return[];const configs=(balance.combos?.combos||[]).filter(combo=>combo.class===live().classId),slots=[];
  for(const combo of configs){const progress=battle.comboProgress?.[combo.id]||0,next=combo.chain[progress];if(next)slots.push({combo,slot:Number(String(next).replace("slot",""))-1,progress});}
  return slots;
 }
 function buildInitiative(){
  const c=live(),stats=engine.getCombatStats(c),playerSpeed=Math.max(.01,stats.speed||stats.attackSpeedMultiplier||1);
  const actors=[{type:"player",id:"player",name:c.name,speed:playerSpeed}];
  for(const enemy of battle.enemies||[])if(enemy.alive&&Number(enemy.hp)>0)actors.push({type:"enemy",id:"enemy-"+enemy.index,index:enemy.index,name:enemy.type==="boss"?bossProfile(enemy).name:enemy.name||(balance.mobs.roles[enemy.role]?.name||"Моб")+" "+(enemy.index+1),speed:Math.max(.01,enemy.speed||1)});
  return actors.sort((a,b)=>b.speed-a.speed||(a.type==="player"?-1:b.type==="player"?1:a.index-b.index));
 }
 function syncInitiative(){battle.turnOrder=buildInitiative();battle.turnIndex=0;battle.actor=battle.turnOrder[0]||{type:"player",id:"player",name:live().name};}
 function hasEquippedRarity(character,rarity){return(character?.gear||[]).some(item=>item&&item.type==="equipment"&&!item.legacyEquipment&&item.rarity===rarity);}
  function rollEquipmentTurnEnergy(character){
   if(!battle)return;const base=Math.max(1,Number(character.energy)||3),godlike=!!battle.equipmentGodlikeEnergyActive,legendary=!godlike&&hasEquippedRarity(character,"Легендарная")&&gameRandom()<.10;
   battle.equipmentLegendaryEnergyActive=!!legendary;character.currentEnergy=base+(godlike||legendary?1:0);battle.energyCapacity=character.currentEnergy;
   if(legendary)logCombatEvent("Легендарный импульс · +1 энергия на этот ход","#f6d58a");
  }
  function prepareEquipmentEnergyForBattle(character){
   if(!battle)return;battle.equipmentGodlikeEnergyActive=hasEquippedRarity(character,"Богоподобная")&&gameRandom()<.33;battle.equipmentLegendaryEnergyActive=false;rollEquipmentTurnEnergy(character);
   if(battle.equipmentGodlikeEnergyActive)logCombatEvent("Богоподобная энергия · +1 энергия на весь бой","#f2a2ff");
  }
  function currentEnergyLimit(character){const base=Math.max(1,Number(character?.energy)||3)+((battle?.equipmentGodlikeEnergyActive||battle?.equipmentLegendaryEnergyActive)?1:0);return Math.max(base,Number(battle?.energyCapacity)||0);}
  function gainEnergy(character,amount){if(!character)return 0;const base=currentEnergyLimit(character),cap=Math.max(base,5),before=Math.max(0,Number(character.currentEnergy)||0),gain=Math.max(0,Number(amount)||0);character.currentEnergy=Math.min(cap,before+gain);if(battle)battle.energyCapacity=Math.max(Number(battle.energyCapacity)||base,character.currentEnergy);return character.currentEnergy-before;}
  function showPlayerTurn(){
  const c=live();ensureCardDeck(c);if(c.classId==="shaman")c.totem=Math.min(3,(Number(c.totem)||0)+1);battle.shamanFreeMode=false;battle.assassinAttacksThisTurn=0;
  battle.isPlayerTurn=true;battle.timerRemainingMs=0;battle.timerStartedAt=0;
  battle.actor={type:"player",id:"player",name:c.name};battle.cardsPlayedThisTurn=0;battle.turnCards=[];battle.comboUsed={};battle.busy=false;battle.playerSkillUsed=false;battle.potionUsedThisTurn=false;battle.counterPrimed=false;battle.counterConsumed=false;battle.counterAction=null;
  if(battle.cardResume){battle.cardResume=false;battle.relicStartingDraw=0;}else{battle.cardBlock=0;rollEquipmentTurnEnergy(c);const innate=c.deck.filter(card=>card.innate);for(const card of innate){c.deck.splice(c.deck.indexOf(card),1);c.hand.push(card);}const relicDraw=Math.max(0,Number(battle.relicStartingDraw)||0);battle.relicStartingDraw=0;drawCards(Math.max(0,5-c.hand.length)+cardDrawBonus(c)+relicDraw);}
  for(const id of Object.keys(battle.skillCooldowns||{}))battle.skillCooldowns[id]=Math.max(0,battle.skillCooldowns[id]-1);
  planEnemyIntents();
  battle.counterCooldownTurns=Math.max(0,(battle.counterCooldownTurns||0)-1);battle.ultimateCooldownTurns=Math.max(0,(battle.ultimateCooldownTurns||0)-1);battle.bishopProcCooldownTurns=Math.max(0,(battle.bishopProcCooldownTurns||0)-1);
  const preview=(battle.enemies||[]).find(enemy=>enemy.alive);
  battle.telegraph=preview?{type:"strong_hit",targetIndex:preview.index,label:enemyIntentText(preview),icon:"⚔",color:"#ff465e"}:null;
 }
 function addSummonedBossMobs(){
  if(battle.bossAddsSummoned)return;const c=live();battle.bossAddsSummoned=true;
  for(let n=0;n<2;n++){const index=battle.enemies.length,role=n===0?"poison":"normal",mob={index,type:"normal",role,weakness:null,resistance:null,statMultiplier:1,poison:0,bleed:0,weak:0,vulnerable:0},stats=engine.getEnemyStats(c.id,battle.stage,mob),hp=stats.hp;c.run.stage.mobs.push(mob);battle.enemies.push({...mob,id:"boss-add-"+index,hp,maxHp:hp,alive:true,shield:0,pendingAttack:false,turnsTaken:0,speed:1});}
  battle.count=battle.enemies.length;notify("Босс призвал двух прислужников");
 }
 function updateBossPhase(target=battle?.enemy){
  if(!battle||target?.type!=="boss")return 1;
  if(Number(target.hp)<=0)return Math.max(1,Number(target.phase)||1);
  target.maxPhases=Math.max(4,(balance.bosses.phases||[]).length||4);
  const phase=Math.max(1,Number(engine.bossPhaseInfo(target.hp,target.maxHp).phase)||1),previous=Math.max(1,Number(target.phase)||1);
  if(phase>previous){
   const addsBefore=!!battle.bossAddsSummoned;
   for(let nextPhase=previous+1;nextPhase<=phase;nextPhase++){
    target.phase=nextPhase;target.alive=true;target.dead=false;target.pendingAttack=false;target.pendingAction=null;target.hp=Math.max(1,Number(target.hp)||0);
    logCombatEvent("ФАЗА "+nextPhase+" · "+bossPhaseTitle(target,nextPhase),bossProfile(target).accent);
    if(nextPhase===2)addSummonedBossMobs();
    if(nextPhase===3){target.phaseSurgePending=true;logCombatEvent("На следующем ходу босс готовит сокрушительный удар. Защищайся или оглуши его.","#ff8c69");notify("ФАЗА 3 · ГОТОВИТСЯ МОЩНЫЙ УДАР");}
    if(nextPhase===4){const phaseConfig=(balance.bosses.phases||[]).find(item=>Number(item.phase)===4)||{},deadline=Math.max(1,Number(phaseConfig.player_turn_deadline??balance.bosses.player_turn_deadline??4)),turnOffset=battle.actor?.type==="enemy"?1:0;battle.bossDeadlineTurns=(Number(battle.playerTurnCount)||0)+deadline+turnOffset;}
   }
   const armorRestore=Math.max(8,Math.round(target.maxHp*.12));trackStatusValue(target,"shield",Math.max(0,Number(target.shield)||0)+armorRestore,statusSourceName(target)+" · восстановление брони фазы");tagPhasePlate(target,battle,previous,phase,armorRestore);logCombatEvent("Броня босса восстановлена · +"+armorRestore,"#ff765e");
   const profile=bossProfile(target),notice="ФАЗА "+phase+" · "+bossPhaseTitle(target,phase);battle.phaseFlashUntil=Date.now()+1000;battle.phaseNotice=notice;
   const changes=["Барьер +"+armorRestore];if(!addsBefore&&battle.bossAddsSummoned)changes.push("2 прислужника");if(previous<3&&phase>=3)changes.push("ярость готовится");if(previous<4&&phase>=4)changes.push("срок до ярости");
   try{if(!window.__TB_BALANCE_TEST_MODE)window.TowerboundAnim?.bossPhase(notice,{accent:profile.accent,detail:changes.join(" · ")});}catch(_){}
   notify(notice+" · "+changes.join(" · "));
  }
  target.phase=phase;target.maxPhases=Math.max(2,(balance.bosses.phases||[]).length||4);
  if(target.index===battle.targetIndex){battle.bossPhase=phase;battle.enemy=target;battle.enemyHp=target.hp;battle.enemyMax=target.maxHp;battle.shield=target.shield||0;}
  return phase;
 }
 /* Combat feedback primitives: the visual add-on observes the DOM but does not define these. */
 let playerDamageFlashSequence=0;
 function showPlayerDamageFlash(){
  try{const sequence=++playerDamageFlashSequence;root.classList.remove("tb-player-damage-flash");void root.offsetWidth;root.classList.add("tb-player-damage-flash");setTimeout(()=>{if(sequence===playerDamageFlashSequence)root.classList.remove("tb-player-damage-flash");},420);}catch(error){console.warn("[Towerbound] player damage flash skipped",error);}
 }
 function combatActorElement(target){
  if(target==='player'||target?.type==='player')return root.querySelector('.new-hero-stage')||root.querySelector('.new-hero-side');
  const index=Number(target?.index);
  return Number.isFinite(index)?root.querySelector('.new-enemy-item[data-target="'+index+'"]'):root.querySelector('.new-enemy-item.selected');
 }
 function showFloatingText(target,label,color='#ffffff',kind=''){
  try{const actor=combatActorElement(target);if(!actor)return;const node=document.createElement('span');node.className='tb-floating-damage'+(kind?' is-'+String(kind).replace(/[^a-z0-9_-]/gi,''):'');node.textContent=String(label??'');node.style.color=String(color||'#fff');node.setAttribute('aria-hidden','true');actor.appendChild(node);setTimeout(()=>node.remove(),1050);}catch(error){console.warn('[Towerbound] floating text skipped',error);}
 }
 const pendingAnims=[];
 // Ephemeral UI identity, never included in the persisted battle snapshot.
 let animationBattle=null,animationSequence=0;
 function syncCombatAnimationGeneration(){
  const current=screen==="battle"?battle:null;
  if(current!==animationBattle){if(animationBattle){window.TowerboundAnim?.clearFx?.();window.TowerboundArena?.clearFx?.();}animationBattle=current;pendingAnims.length=0;window.TowerboundAnim?.clearDefeatGhosts?.();}
  if(!current||window.TowerboundAnim?.reduced?.())pendingAnims.length=0;
  return current;
 }
 function animationEnemyId(target){return String(target?.type==="boss"?(target.mobId||target.bossId||(/abyssal-wyrm|executioner-knight|frostbound-sentinel|plague-hierophant/.test(String(target.id||target.name||""))?String(target.id||target.name):bossProfile(target).id)):(target?.mobId||target?.id||target?.key||""));}
 function enqueueCombatPose(target,kind,details={}){
  const current=syncCombatAnimationGeneration();if(!current||!window.TowerboundAnim||window.TowerboundAnim.reduced())return null;
  const isPlayer=target==="player",index=isPlayer?"player":Number(target.index);
  if(!isPlayer&&!(current.enemies||[]).includes(target))return null;
  const now=Date.now(),priority={death:4,crit:3,flinch:3,block:3,"hero-hit":3,"class-attack":2,"enemy-attack":2}[kind]||1;
  const previous=pendingAnims.find(item=>item.target===index&&item.actor===target);
  // Death is terminal; a hit supersedes an attack in the same render, but a
  // subsequent accepted action can interrupt a reaction already displayed.
  if(previous&&(previous.kind==="death"||(!previous.node&&previous.priority>priority)))return previous;
  if(previous)pendingAnims.splice(pendingAnims.indexOf(previous),1);
  const event={...details,target:index,actor:target,kind,priority,eventId:++animationSequence,created:now,expires:now+850,node:null};
  pendingAnims.push(event);return event;
 }
 const FX_BY_TYPE={water:"water",earth:"earth",dark:"dark",arcane:"arcane",holy:"light",light:"light",fire:"fire",ice:"ice",frost:"ice",poison:"poison",lightning:"lightning",bleed:"bleed"};
 function attackFxStyle(type,fx){
  if(fx)return fx;
  if(!type||type==="physical"){
   const id=String(live()?.classId||"").toLowerCase();
   if(/ranger|archer/.test(id))return "arrow";
   if(/assassin|rogue/.test(id))return "assassin";
   if(/bishop|cleric/.test(id))return "bishop";
   if(/dragonkin|dragon/.test(id))return "dragonkin";
   if(/destroyer|bruiser/.test(id))return "destroyer";
   if(/duelist|fencer/.test(id))return "duelist";
   if(/elemental|mage/.test(id))return "elemental";
   if(/shaman|druid/.test(id))return "shaman";
   return "";
  }
  return FX_BY_TYPE[type]||"";
 }
 function cardVisualElement(card,effects){return card?.classId==="elemental"&&["water","earth"].includes(card.branchId)?card.branchId:String(effects?.damageType||card?.damageType||card?.element||"physical").toLowerCase();}
 function cardFxStyle(damageType,effects){
  if((!damageType||damageType==="physical")&&Number(effects?.bleed)>0)return "bleed";
  return "";
 }
 function queueHitAnimation(target,type,fx){
  try{const crit=!!battle?.animCrit;if(battle)battle.animCrit=false;const A=window.TowerboundAnim;if(!A||A.reduced())return;const el=combatActorElement(target);if(!el)return;
   const fast=!!battle?.fastBattle;
   const fromPlayer=target!=="player"&&target?.type!=="player",fromEl=fromPlayer?combatActorElement("player"):null;
   const focus=el.querySelector(fromPlayer?".new-enemy-img":".new-hero-stage-img")||el;
   const defeated=target==="player"?Number(live()?.run?.playerHp)<=0:Number(target?.hp)<=0;
   // Only a fresh weapon swing has a wind-up. DOTs and lethal impacts are immediate.
   const swing=fromPlayer&&!defeated&&pendingAnims.find(a=>!a.node&&a.kind==="class-attack"&&a.expires>=Date.now());
   const style=fromPlayer?attackFxStyle(type,fx):"";
   const contact=swing&&(type==="physical"||style==="bleed")&&!style.startsWith("dot-")
    ?Math.round((fast?.45:1)*({assassin:140,duelist:145,destroyer:205}[swing.classId]||170)):0;
   A.hitFx(focus.getBoundingClientRect(),fromEl&&!window.TowerboundArena?fromEl.getBoundingClientRect():null,{type,style,contact},crit,fast);
   const isPlayer=target==="player";
   const event=enqueueCombatPose(target,defeated?"death":isPlayer?"hero-hit":crit?"crit":"flinch",isPlayer?{}:{identity:animationEnemyId(target),role:target.role,type:target.type,reaction:type,contact});
   if(!isPlayer&&defeated&&event&&!event.ghostShown){event.ghostShown=true;A.deathBurst?.(focus.getBoundingClientRect());A.defeatGhost?.(el,target.role,target.type,event.identity,event.eventId);}
   if(crit){A.hitStop(root.querySelector('.new-battle-wrap'),fast?60:110);if(!settings().disable_screen_shake){battle.shakeUntil=Date.now()+260;}}
  }catch(error){console.warn('[Towerbound] hit animation skipped',error);}
 }
 function queueLunge(attacker,dir,technique="normal"){try{const isPlayer=attacker==="player";enqueueCombatPose(attacker,isPlayer?"class-attack":"enemy-attack",isPlayer?{classId:live()?.classId,branch:live()?.branch,technique}:{role:attacker.role,type:attacker.type,identity:animationEnemyId(attacker)});}catch(_){}}
 function flushCombatAnimations(){
  try{const A=window.TowerboundAnim,current=syncCombatAnimationGeneration();
   if(A&&current&&!battle.bossIntroShown&&!window.__TB_BALANCE_TEST_MODE){const boss=(battle.enemies||[]).find(e=>e&&e.type==="boss"&&e.alive&&Number(e.hp)>0);if(boss&&(battle.round||1)<=1){battle.bossIntroShown=true;A.bossIntro(bossProfile(boss).name);}}
   if(!A||A.reduced()||!current)return;
   for(let i=pendingAnims.length-1;i>=0;i--){
    const item=pendingAnims[i];
    if(item.expires<Date.now()||(item.target!=="player"&&!(current.enemies||[]).includes(item.actor))){pendingAnims.splice(i,1);continue;}
    const el=combatActorElement(item.target==="player"?"player":{index:item.target});
    if(!el||item.node===el)continue;if(!item.node)item.firstPaint=Date.now();
    const elapsed=item.node?Math.max(0,Date.now()-item.firstPaint):0;item.node=el;
    if(item.kind!=="death"&&elapsed>(battle.fastBattle?245:535))continue;
    if(item.kind==="enemy-attack")A.enemyAttack?.(el,item.role,item.type,item.identity,item.eventId,elapsed);
    else if(item.kind==="class-attack")A.classAttack?.(el,item.classId,item.branch,item.eventId,elapsed,item.technique);
    else if(item.kind==="death"){if(!item.ghostShown)A.death?.(el);}
    else if(item.kind==="hero-hit"||item.kind==="block"&&item.target==="player")A.heroHit?.(el,item.eventId,elapsed,item.kind==="block"?"block":"normal");
    else A.enemyHit?.(el,item.role,item.type,item.identity,item.eventId,item.kind==="crit",elapsed,item.kind==="block"?"block":item.reaction,item.contact);
   }
  }catch(error){pendingAnims.length=0;}
 }
 function pulseCombatActor(target,kind='hit'){
  try{const actor=combatActorElement(target);if(!actor)return;const cls='tb-combat-pulse-'+String(kind).replace(/[^a-z0-9_-]/gi,'');actor.classList.remove(cls);void actor.offsetWidth;actor.classList.add(cls);setTimeout(()=>actor.classList.remove(cls),520);}catch(error){console.warn('[Towerbound] combat pulse skipped',error);}
 }
 function visualStatusPulse(kind,amount,card){try{const V=window.TowerboundVisual210CombatStatus;if(kind==="blessing"&&!V?.blessing(card,amount))return;V?.heroReceipt(combatActorElement("player"),kind,amount,key=>pulseCombatActor("player",key));}catch(_){}}
 function triggerVfx(action,damageType='physical',critical=false){
  try{const target=action==='enemy-hit'?'player':(battle?.enemy||'player');const actor=combatActorElement(target);if(actor){actor.classList.remove('tb-hit-spark');void actor.offsetWidth;actor.classList.add('tb-hit-spark');setTimeout(()=>actor.classList.remove('tb-hit-spark'),260);}if(critical)window.TowerboundCombatVisuals?.status?.(damageType==='physical'?'✦ КРИТИЧЕСКИЙ УДАР':'✦ МОЩНЫЙ УДАР');}catch(error){console.warn('[Towerbound] combat VFX skipped',error);}
 }
 function shakeBattleArena(){
  try{const arena=root.querySelector('.new-battle-wrap');if(!arena||settings().disable_screen_shake)return;arena.classList.remove('tb-shake');void arena.offsetWidth;arena.classList.add('tb-shake');setTimeout(()=>arena.classList.remove('tb-shake'),240);}catch(error){console.warn('[Towerbound] arena shake skipped',error);}
 }
 function applyEnemyHit(attacker,raw){
  if(!battle||!attacker||attacker.alive!==true||Number(attacker.hp)<=0){if(attacker){attacker.alive=false;attacker.dead=true;attacker.hp=0;attacker.pendingAttack=false;}return;}
  queueLunge(attacker,"down");
  const c=live(),phase=attacker.type==="boss"?engine.bossPhaseInfo(attacker.hp,attacker.maxHp).phase:0;
  let counterDamageMultiplier=1;
  if(battle.counterPrimed&&!battle.counterConsumed&&(battle.counterTargetIndex===undefined||battle.counterTargetIndex===attacker.index)){
   const reaction=battle.counterAction||counterAbility(c),effect=reaction?.effect||"damage_reduction";
   battle.counterConsumed=true;battle.counterPrimed=false;battle.counterTargetIndex=attacker.index;
   battle.actionDamageLedger={};
   if(effect==="evade"||effect==="absorb_all"||effect==="stun"||effect==="riposte")counterDamageMultiplier=0;
   else if(effect==="damage_reduction"||effect==="slow")counterDamageMultiplier=1-Math.max(0,Math.min(1,Number(reaction.damage_reduction??(effect==="slow"?.8:.5))));
   else counterDamageMultiplier=.5;
   if(effect==="stun"){notify("РЁВ · атака противника прервана");}
   else if(effect==="slow"){attacker.slowTurns=Math.max(Number(attacker.slowTurns)||0,1);attacker.slowReduction=Math.max(0,Math.min(1,Number(reaction.speed_reduction)||0));notify("ЗАМЕДЛЕНИЕ · получаемый урон снижен");}
   else if(effect==="cleanse"){
    if((battle.poisonStacks||0)>0)battle.poisonStacks=Math.max(0,battle.poisonStacks-Number(reaction.remove_stacks||1));
    else if((battle.playerBleed||0)>0)battle.playerBleed=Math.max(0,battle.playerBleed-Number(reaction.remove_stacks||1));
    else battle.playerWeakTurns=Math.max(0,(Number(battle.playerWeakTurns)||0)-1);
    notify("ОЧИЩЕНИЕ · негативный эффект снят, урон снижен");
   }else if(effect==="riposte"){
    const riposte=Math.max(1,Math.round(engine.getCombatStats(c).dps*(Number(reaction.damage_multiplier)||1)));
    const counter=applyTargetDamage(attacker,riposte,"physical");if(!battle)return;
    if(c.run.playerHp<=0){endFromDamage();return;}
    notify("ПАРИРОВАНИЕ · ответный удар "+counter.dealt+" урона");
    if(counter.killed){battle.telegraph=null;battle.enemy=attacker;battle.targetIndex=attacker.index;engine.selectTarget(c.id,attacker.index);finishCurrentEnemy();return;}
   }else if(effect==="evade"){visualStatusPulse("evade",1);notify("ТЕНЬ · атака уклонена");}
   else if(effect==="absorb_all")notify("БАРЬЕР · атака полностью поглощена");
   else if(effect==="damage_reduction")notify("ЧЕШУЯ · урон снижен");
   if(counterDamageMultiplier===0)return;
  }
  const branchStats=balance.classes.branch_stat_bonuses?.[c.classId+"."+c.branch]||{},branchCounterChance=Number(branchStats.counterattack_chance)||0,parryChance=Math.max(branchCounterChance,Number(battle.parryChance)||0);battle.parryChance=0;if(parryChance>0&&gameRandom()<parryChance){const iceCounter=c.classId==="dragonkin",riposte=Math.max(1,Math.round(engine.getCombatStats(c).dps*(Number(branchStats.counterattack_damage_multiplier)||(iceCounter?.75:1.2))));battle.actionDamageLedger={};const counter=applyTargetDamage(attacker,riposte,iceCounter?"ice":"physical");if(!battle)return;notify((iceCounter?"ЛЕДЯНАЯ ЗАЩИТА":"ПАРИРОВАНИЕ")+" · КОНТРАТАКА −"+counter.dealt+" ОЗ");if(c.run.playerHp<=0){endFromDamage();return;}if(counter.killed){battle.telegraph=null;battle.enemy=attacker;battle.targetIndex=attacker.index;engine.selectTarget(c.id,attacker.index);finishCurrentEnemy();return;}return;}
  let incoming=mitigatedStrike(c,attacker,raw,counterDamageMultiplier,engine.getCombatStats(c));
  const routed=window.TowerboundTactics?.resolveAdaptiveBlock?.(incoming,battle.cardBlock,attacker.intent),blockedByCards=routed?routed.absorbed:Math.min(Math.max(0,Number(battle.cardBlock)||0),incoming);incoming=routed?routed.incoming:Math.max(0,incoming-blockedByCards);battle.cardBlock=routed?routed.block:Math.max(0,(Number(battle.cardBlock)||0)-blockedByCards);
  if((battle.nextDamageShield||0)>0){incoming=Math.max(0,incoming-battle.nextDamageShield);battle.nextDamageShield=0;}
  damagePlayerHp(c,incoming);if(incoming===0&&blockedByCards>0&&battle.objectiveStats)battle.objectiveStats.fullBlocks=(Number(battle.objectiveStats.fullBlocks)||0)+1;const bishopProc=balance.procs.bishop;if(c.classId==="bishop"&&c.run.playerHp<=engine.maxHp(c)*Number(bishopProc.threshold||.3)&&(Number(battle.bishopProcCooldownTurns)||0)<=0){const healed=Math.max(1,Math.round(engine.maxHp(c)*Number(bishopProc.value||.2)));c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+healed);battle.bishopProcCooldownTurns=3;notify(bishopProc.name+" · восстановлено "+healed+" здоровья");}if(incoming>0)logCombatEvent("Вы получили "+incoming+" урона","#ff7777");if(incoming>0&&c.classId==="destroyer")c.rage=Math.min(10,(Number(c.rage)||0)+1);
  if(blockedByCards>0){visualStatusPulse("block",blockedByCards);notify("Щит карт поглотил "+blockedByCards+" урона"+(incoming>0?" · получено "+incoming:" · атака полностью отражена"));}
  else notify("Враг наносит "+incoming+" урона");
  if(incoming>0){showPlayerDamageFlash();pulseCombatActor("player","hit");queueHitAnimation("player","physical");showFloatingText("player","-"+incoming,"#ff596b");playSfx("hurt");if(!settings().disable_screen_shake&&incoming>=Math.max(1,Math.round(engine.maxHp(c)*.1)))battle.shakeUntil=Date.now()+280;}
  else if(blockedByCards>0){try{enqueueCombatPose("player","block");}catch(_){}playSfx("block");showFloatingText("player","БЛОК "+blockedByCards,"#78c9ff");try{const e=combatActorElement("player");window.TowerboundAnim?.blockFx(e?.getBoundingClientRect(),battle?.fastBattle);}catch(_){}}
  triggerVfx("enemy-hit","physical",phase===4||attacker.type==="boss");
  if(c.run.playerHp<=0)endFromDamage();
 }
 function decayEnemyDebuffs(enemy){if(!enemy)return;enemy.weak=Math.max(0,Number(enemy.weak)||0);enemy.vulnerable=Math.max(0,Number(enemy.vulnerable)||0);if(enemy.weak>0)enemy.weak--;if(enemy.vulnerable>0)enemy.vulnerable--;}
  function summonTacticMinion(c,summoner){
  const index=battle.enemies.length,mob={index,type:"normal",role:"normal",weakness:summoner.weakness,resistance:summoner.resistance,statMultiplier:.55};
  const hp=Math.max(1,Math.round(engine.getEnemyStats(c.id,battle.stage,mob).hp*.35));
  c.run.stage.mobs.push(mob);battle.enemies.push({...mob,id:"tactic-add-"+index,hp,maxHp:hp,alive:true,shield:0,turnsTaken:0,poison:0,bleed:0,burn:0,weak:0,vulnerable:0,speed:1});
  battle.count=battle.enemies.length;summoner.summonsUsed=(Number(summoner.summonsUsed)||0)+1;if(battle.objectiveStats)battle.objectiveStats.summons=(Number(battle.objectiveStats.summons)||0)+1;
  notify("☠️ Призыватель позвал прислужника");logCombatEvent("Призыватель позвал прислужника","#c59cff");
 }
function enemyTurn(enemy){
  if(!battle||!enemy||enemy.alive!==true||Number(enemy.hp)<=0){if(enemy){enemy.alive=false;enemy.dead=true;enemy.hp=0;enemy.pendingAttack=false;enemy.pendingAction=null;}return;}
  const c=live();enemy.turnsTaken=(enemy.turnsTaken||0)+1;enemy.pendingAttack=false;if(enemy.type==="boss")logCombatEvent("Босс готовит атаку · фаза "+(enemy.phase||1),"#ffb36b");
  const poison=Math.max(0,Number(enemy.poison)||0),bleed=Math.max(0,Number(enemy.bleed)||0);
  if(poison>0||bleed>0){const dotDamage=bossDotDamage(enemy,c);enemy.hp=Math.max(0,enemy.hp-dotDamage);enemy.poison=treeEffect(c,"rulePoisonLinger")>0?poison:Math.max(0,poison-1);enemy.bleed=Math.max(0,bleed-1);const bleedLifesteal=treeEffect(c,"ruleBleedLifestealPercent");if(bleedLifesteal>0&&bleed>0&&c.run&&c.run.playerHp>0)c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+Math.max(1,Math.round(bleed*bleedLifesteal)));if(enemy.hp<=0&&poison>0&&!enemy.rewardedKill){enemy.rewardedKill=true;spreadPoisonOnDeath(c,enemy,poison);}if(poison>0)showFloatingText(enemy,"-"+poison,"#65e58b","poison");if(bleed>0)showFloatingText(enemy,"-"+bleed,"#ff5c61","bleed");notify("Яд/кровотечение · −"+dotDamage+" ОЗ");if(enemy.type==="boss"){updateBossPhase(enemy);if(!battle)return;}if(enemy.hp<=0){enemy.alive=false;enemy.dead=true;shakeBattleArena();finishCurrentEnemy();return;}}
  if(enemy.type==="boss"){
   battle.bossTurns=(battle.bossTurns||0)+1;
   if(battle.bossTurns>15){damagePlayerHp(c,c.run.playerHp);showPlayerDamageFlash();notify("ЯРОСТЬ БОССА · Время вышло");endFromDamage();return;}
  }
  if(enemy.type==="boss"&&bossReactionEnabled(c,battle)){const receipt=window.TowerboundCombatDepth?.recordBossReaction?.(enemy,enemy.intent);if(receipt)Object.assign(enemy,receipt);}
  if(enemy.stunned){enemy.stunned=false;decayEnemyDebuffs(enemy);notify("Враг оглушён · ход пропущен");return;}
  if(enemy.type!=="boss"&&enemy.intent?.adaptive&&["heal","shield_ally","adaptive_brace","adaptive_cleanse"].includes(enemy.intent.type)){
   const intent=enemy.intent,{target,amount}=window.TowerboundTactics.adaptiveSupport(intent,enemy,battle.enemies),name=window.TowerboundTactics.ADAPTIVE_HELP[intent.adaptive]?.name||"Тактика";
   if(amount>0&&target){
    if(intent.type==="heal"){target.hp=Math.min(target.maxHp,target.hp+amount);if(target.index===battle.targetIndex)battle.enemyHp=target.hp;showFloatingText(target,"+"+amount+" ОЗ","#70dca0");}
    else if(intent.type==="adaptive_cleanse"){trackStatusValue(target,intent.status,Math.max(0,(Number(target[intent.status])||0)-amount),name);showFloatingText(target,"−"+amount+(intent.status==="poison"?" ЯД":" КРОВЬ"),"#9fd0ff");}
    else{trackStatusValue(target,"shield",(Number(target.shield)||0)+amount,name);showFloatingText(target,"+"+amount+" ЩИТ","#9fd0ff");}
    logCombatEvent(name+" · "+enemySupportName(target)+" · "+amount,"#9fd0ff");notify(name+" · "+amount);
   }else{logCombatEvent(name+" · сорвано","#c9ad8b");notify(name+" · сорвано");}
   if(intent.type==="heal")enemy.provoked=false;decayEnemyDebuffs(enemy);return;
  }
  if((!enemy.intent||enemy.intent.type==="summon_minion")&&window.TowerboundTactics?.shouldSummon(enemy,battle.enemies)){summonTacticMinion(c,enemy);decayEnemyDebuffs(enemy);return;}
  const shieldAlly=(!enemy.intent||enemy.intent.type==="shield_ally")?window.TowerboundTactics?.shieldTarget(enemy,battle.enemies,enemy.intent?.targetIndex):null;
  if(shieldAlly){const amount=Math.max(1,Math.round((Number(shieldAlly.maxHp)||1)*.2));trackStatusValue(shieldAlly,"shield",(Number(shieldAlly.shield)||0)+amount,statusSourceName(enemy)+" · щит союзника");decayEnemyDebuffs(enemy);const message="🧱 Щит +"+amount+" → "+enemySupportName(shieldAlly);notify(message);logCombatEvent(message,"#9fd0ff");showFloatingText(shieldAlly,"+"+amount+" ЩИТ","#9fd0ff");return;}
  if(["summon_minion","shield_ally"].includes(enemy.intent?.type)){const message=enemy.intent.type==="summon_minion"?"Призыв отменён: нет места или исчерпан лимит":"Щит отменён: нет живого союзника";decayEnemyDebuffs(enemy);notify(message);logCombatEvent(message,"#c9ad8b");return;}
  const planned=enemy.role==="healer"&&enemy.provoked&&!enemy.intent?{type:"attack"}:(enemy.intent||null);
  if(enemy.role==="saboteur"||planned?.type==="sabotage"){
   const cardId=planned?.cardId||(gameRandom()<.5?"curse_wound":"status_slime"),jammed=createCardInstance(cardId);
   if(jammed){jammed.sabotageSource=enemy.id;if(c.hand.length<10){c.hand.push(jammed);notify("🃏 Саботажник засорил руку картой «"+jammed.name+"»");}else{c.discard.push(jammed);notify("🃏 Саботажник добавил «"+jammed.name+"» в сброс");}}
   decayEnemyDebuffs(enemy);return;
  }
  if(planned?.type==="heal"){const ally=healTarget(enemy,battle.enemies,planned.targetIndex);if(ally){const healed=Math.min(ally.maxHp-ally.hp,Math.round(ally.maxHp*.2));ally.hp=Math.min(ally.maxHp,ally.hp+healed);if(ally.index===battle.targetIndex)battle.enemyHp=ally.hp;const message="💚 Лечение +"+healed+" → "+enemySupportName(ally);notify(message);logCombatEvent(message,"#70dca0");}else{notify("Лечение отменено: нет раненых союзников");logCombatEvent("Лечение отменено: нет раненых союзников","#c9ad8b");}enemy.provoked=false;decayEnemyDebuffs(enemy);return;}
  if(enemy.role==="healer"&&enemy.provoked){enemy.provoked=false;}
  if(enemy.role==="tank"&&enemy.pendingCleanseDebuff){enemy.pendingCleanseDebuff=false;enemy.debuffKind=null;battle.dots=Array.isArray(battle.dots)?battle.dots:(battle.dot?[battle.dot]:[]);const ownDotIndex=battle.dots.findIndex(dot=>Number(dot?.targetIndex)===Number(enemy.index));if(ownDotIndex>=0){battle.dots.splice(ownDotIndex,1);notify("Танк очищает свой периодический эффект");}battle.dot=battle.dots[0]||null;}
  else if(planned?.type==="defend"||enemy.role==="tank"&&enemy.turnsTaken%3===0)enemy.guardCharges=Math.max(1,Number(enemy.guardCharges)||0);
  if(planned?.type==="poison"||enemy.role==="poison"&&!planned?.adaptive){const guildResist=Math.min(.9,Math.max(0,Number(c.guildBuffs?.poison_resist)||0)*.05);if(gameRandom()>=guildResist){const statusDamageBalance=balance.combat.turn_based?.status_damage||{},poisonStackCap=Math.max(1,Math.floor(Number(statusDamageBalance.poison_max_stacks)||4));const previousPoison=battle.poisonStacks;battle.poisonStacks=Math.min(poisonStackCap,Math.max(0,Number(battle.poisonStacks)||0)+1);recordStatusChange(battle,"poisonStacks",previousPoison,statusSourceName(enemy)+" · ядовитая атака");notify("ОТРАВЛЕН · Яд: "+battle.poisonStacks+" стак.");}else notify("Гильдейская защита нейтрализовала яд");}
  if(planned?.type==="bleed"||enemy.role==="bleed"&&!planned?.adaptive){const guildResist=Math.min(.9,Math.max(0,Number(c.guildBuffs?.bleed_resist)||0)*.05);if(gameRandom()>=guildResist){const statusDamageBalance=balance.combat.turn_based?.status_damage||{},bleedStackCap=Math.max(1,Math.floor(Number(statusDamageBalance.bleed_max_stacks)||3));const previousBleed=battle.playerBleed;battle.playerBleed=Math.min(bleedStackCap,Math.max(0,Number(battle.playerBleed)||0)+1);recordStatusChange(battle,"playerBleed",previousBleed,statusSourceName(enemy)+" · кровоточащая атака");notify("Кровотечение · "+battle.playerBleed+" стак.");}else notify("Гильдейская защита остановила кровотечение");}
  const plannedAction=planned?.type||"attack";
   if(planned?.phaseSurge)enemy.phaseSurgePending=false;
   if(enemy.type==="boss"&&plannedAction.startsWith("boss_adaptive_")){
    const outcome=bossReactionEnabled(c,battle)&&planned.bossReactionId===enemy.bossReactionPlan?.profileId&&Number(enemy.bossReactionLastTurn)===Number(enemy.turnsTaken)?window.TowerboundCombatDepth?.bossReactionOutcome?.(enemy.bossReactionPlan,enemy,battle.enemies):null;
    let message=outcome?.name||"Особый приём отменён";
    if(outcome){
     const ally=(battle.enemies||[]).find(x=>x.index===outcome.targetIndex&&x.alive&&x.hp>0&&x!==enemy),source=statusSourceName(enemy)+" · "+outcome.name;
     if(plannedAction==="boss_adaptive_shell"){
      trackStatusValue(enemy,"shield",Math.max(0,Number(enemy.shield)||0)+outcome.amount,source);message+=" · щит +"+outcome.amount;showFloatingText(enemy,"ЩИТ +"+outcome.amount,"#8fcfff");
     }else if(plannedAction==="boss_adaptive_rally"||plannedAction==="boss_adaptive_mend"){
      if(!ally||outcome.amount<=0)message+=" · нет цели или эффект исчерпан";
      else if(plannedAction==="boss_adaptive_rally"){trackStatusValue(ally,"shield",Math.max(0,Number(ally.shield)||0)+outcome.amount,source);message+=" · щит +"+outcome.amount+" → "+enemySupportName(ally);showFloatingText(ally,"ЩИТ +"+outcome.amount,"#8fcfff");}
      else{ally.hp=Math.min(ally.maxHp,ally.hp+outcome.amount);if(ally.index===battle.targetIndex)battle.enemyHp=ally.hp;message+=" · лечение +"+outcome.amount+" → "+enemySupportName(ally);showFloatingText(ally,"+"+outcome.amount,"#65df9a");}
     }else if(plannedAction==="boss_adaptive_purge"){
      let removed=0;for(const [field,amount] of Object.entries(outcome.remove||{})){const old=Math.max(0,Number(enemy[field])||0);enemy[field]=Math.max(0,old-amount);removed+=old-enemy[field];recordStatusChange(enemy,field,old,source);}message+=" · снято эффектов: "+removed;
     }else if(plannedAction==="boss_adaptive_veil"){
      trackStatusValue(enemy,"reflectTurns",Math.max(1,Number(enemy.reflectTurns)||0),source);message+=" · отражение 25% следующего удара";showFloatingText(enemy,"ЗЕРКАЛО","#c59cff");
     }else if(plannedAction==="boss_adaptive_jam"){
      const jammed=createCardInstance(outcome.cardId);if(jammed){jammed.sabotageSource=enemy.id||("boss-"+enemy.index);if(c.hand.length<10)c.hand.push(jammed);else c.discard.push(jammed);message+=" · временная карта «"+jammed.name+"»";}
     }
    }
    logCombatEvent("ПРИЁМ БОССА · "+message,"#c9ad8b");notify(message);decayEnemyDebuffs(enemy);return;
   }
   if(planned?.bossReactionId){const tactic=window.TowerboundCombatDepth?.BOSS_REACTIONS?.[planned.bossReactionId];if(tactic)logCombatEvent("ПРИЁМ БОССА · "+tactic.name,"#ffb36b");}
   if(plannedAction==="boss_guard"){const guard=bossGuardAmount(enemy);trackStatusValue(enemy,"shield",Math.max(0,Number(enemy.shield)||0)+guard,statusSourceName(enemy)+" · укрепление защиты");showFloatingText(enemy,"БАРЬЕР +"+guard,"#8fcfff");logCombatEvent("Босс укрепляет защиту","#8fcfff");decayEnemyDebuffs(enemy);return;}
   if(plannedAction==="boss_mirror"){trackStatusValue(enemy,"reflectTurns",1,statusSourceName(enemy)+" · зеркало");showFloatingText(enemy,"ЗЕРКАЛО","#c59cff");logCombatEvent("Зеркальный барьер: следующий удар вернёт 25% урона","#c59cff");}
   if(plannedAction==="boss_summon"){addSummonedBossMobs();if(!battle)return;}
   if(enemy.mechanic==="summon"&&enemy.type==="elite"&&!enemy.eliteSummoned){enemy.eliteSummoned=true;for(let n=0;n<2;n++){const index=battle.enemies.length,mob={index,type:"normal",role:n===0?"poison":"normal",weakness:enemy.weakness,resistance:enemy.resistance,statMultiplier:.55},summonStats=engine.getEnemyStats(c.id,battle.stage,mob),hp=Math.max(1,Math.round(summonStats.hp*(balance.elite_mechanics.summon.minion_health_fraction||.2)));c.run.stage.mobs.push(mob);battle.enemies.push({...mob,id:"elite-add-"+index,hp,maxHp:hp,alive:true,shield:0,turnsTaken:0,speed:1});}battle.count=battle.enemies.length;notify("Элитный противник призвал двух прислужников");}
   battle.telegraph=null;
   const bossPhase=Number(enemy.phase)||1,strike=enemyStrike(c,enemy,plannedAction,enemy.turnsTaken);if(Number(enemy.slowTurns)>0)enemy.slowTurns=Math.max(0,Number(enemy.slowTurns)-1);
   const hpBeforeAttack=c.run.playerHp;applyEnemyHit(enemy,strike);
   if(!battle||c.run.playerHp<=0)return;
   if(plannedAction==="boss_double"&&c.run.playerHp>0){logCombatEvent("Босс проводит вторую атаку","#ff8c69");applyEnemyHit(enemy,Math.max(1,Math.round(strike*.6)));if(!battle||c.run.playerHp<=0)return;}
   if(plannedAction==="boss_poison"&&c.run.playerHp>0){trackStatusValue(battle,"poisonStacks",Math.min(Math.max(1,Number(balance.combat.turn_based?.status_damage?.poison_max_stacks)||4),(battle.poisonStacks||0)+1),statusSourceName(enemy)+" · ядовитое дыхание");notify("ЯДОВИТОЕ ДЫХАНИЕ · яд +1");}
   if((plannedAction==="boss_bleed"||plannedAction==="boss_quake")&&c.run.playerHp>0){trackStatusValue(battle,"playerBleed",Math.min(Math.max(1,Number(balance.combat.turn_based?.status_damage?.bleed_max_stacks)||3),(battle.playerBleed||0)+(plannedAction==="boss_quake"?2:1)),statusSourceName(enemy)+(plannedAction==="boss_quake"?" · сотрясение":" · кровотечение"));notify("КРОВОТЕЧЕНИЕ · "+battle.playerBleed+" стак.");}
   if(plannedAction==="boss_hex"&&c.run.playerHp>0){trackStatusValue(battle,"playerWeakTurns",Math.max(2,Number(battle.playerWeakTurns)||0),statusSourceName(enemy)+" · проклятие");notify("ПРОКЛЯТИЕ · ваши атаки ослаблены");}
   if(plannedAction==="boss_drain"&&c.run.playerHp<hpBeforeAttack&&enemy.alive){const healed=Math.max(1,Math.round((hpBeforeAttack-c.run.playerHp)*.5));enemy.hp=Math.min(enemy.maxHp,enemy.hp+healed);showFloatingText(enemy,"+"+healed,"#65df9a");}
   if(enemy.type==="boss"&&bossPhase>=2&&enemy.alive&&c.run.playerHp>0&&plannedAction!=="boss_double"){logCombatEvent("Босс проводит дополнительный удар ярости","#ff8c69");applyEnemyHit(enemy,Math.max(1,Math.round(strike*.35)));if(!battle||c.run.playerHp<=0)return;}
   if(enemy.type==="boss"&&bossPhase>=3&&c.run.playerHp>0){trackStatusValue(battle,"playerWeakTurns",Math.max(1,Number(battle.playerWeakTurns)||0),statusSourceName(enemy)+" · ярость финальной фазы");logCombatEvent("Ярость финальной фазы · вы ослаблены","#c28cff");}
   if(enemy.type==="elite"&&enemy.mechanic==="poison"&&c.run.playerHp>0&&c.run.playerHp<hpBeforeAttack){trackStatusValue(battle,"poisonStacks",Math.min(Math.max(1,Number(balance.combat.turn_based?.status_damage?.poison_max_stacks)||4),(battle.poisonStacks||0)+1),statusSourceName(enemy)+" · элитный яд");notify("ЭЛИТНЫЙ ЯД · яд +1");}
   decayEnemyDebuffs(enemy);
 }
 function clearEnemyQueueWatchdog(){if(enemyQueueWatchdog!==null){clearTimeout(enemyQueueWatchdog);enemyQueueWatchdog=null;}}
 function clearPendingTurnTimer(){enemyTurnTicket=null;clearEnemyQueueWatchdog();if(pendingTimer!==null){clearTimeout(pendingTimer);pendingTimer=null;}if(pendingCardTimer!==null){clearTimeout(pendingCardTimer);pendingCardTimer=null;}pendingCardAction=null;}
 // An accepted card is committed exactly once before a suspension; the animation is only presentation.
 function flushPendingCardAction(){
  if(!pendingCardAction)return false;
  const action=pendingCardAction;pendingCardAction=null;
  if(pendingCardTimer!==null){clearTimeout(pendingCardTimer);pendingCardTimer=null;}
  action();return true;
 }
  function stopBattleStatusLoop(){if(statusTimer!==null){clearInterval(statusTimer);statusTimer=null;}}
 function safeTimeoutMs(value,fallback=1000){
  const parsed=Number(value);
  return Number.isFinite(parsed)?Math.max(0,Math.min(60000,Math.round(parsed))):fallback;
 }
 // The missed-callback watchdog and ordinary timer share one exclusive ticket.
 // Neither may repeat an attack, status tick, or reward after the other consumes it.
 function armEnemyQueueWatchdog(ticket=enemyTurnTicket){
  clearEnemyQueueWatchdog();
  if(!ticket||ticket!==enemyTurnTicket||document.hidden||screen!=="battle"||battle!==ticket.battle||battle.paused||battle.enemyQueueToken!==ticket.token)return;
  const owner=ticket;
  const watchdog=setTimeout(()=>{
   if(enemyQueueWatchdog!==watchdog)return;
   enemyQueueWatchdog=null;
   if(document.hidden||owner!==enemyTurnTicket)return;
   window.TowerboundErrorJournal?.record("ENEMY_WATCHDOG",{screen});
   owner.run();
  },Math.max(100,owner.dueAt-Date.now()+2000));
  enemyQueueWatchdog=watchdog;
 }
 function scheduleEnemyTurnQueue(queue,index,token,delay){
  if(!battle||token!==battle.enemyQueueToken)return;
  battle.enemyQueueState={indices:(queue||[]).map(enemy=>Number(enemy?.index)).filter(Number.isFinite),cursor:Math.max(0,Number(index)||0)};
  clearPendingTurnTimer();
  const safeDelay=Math.max(16,safeTimeoutMs(delay,1000));
  if(window.__TB_BALANCE_TEST_MODE&&window.__TB_BALANCE_SYNC_TURNS){pendingTimer=null;if(battle){battle.timerRemainingMs=0;battle.timerStartedAt=0;}runEnemyTurnQueue(queue,index,token);return;}
  battle.timerRemainingMs=safeDelay;battle.timerStartedAt=Date.now();
  const ticket={battle,token,dueAt:battle.timerStartedAt+safeDelay};
  ticket.run=()=>{
   if(ticket!==enemyTurnTicket||ticket.battle!==battle||token!==battle.enemyQueueToken)return;
   // Pending work can be resumed from its preserved cursor after pause or map exit.
   if(battle.paused||screen!=="battle"){clearPendingTurnTimer();return;}
   clearPendingTurnTimer();
   battle.timerRemainingMs=0;battle.timerStartedAt=0;
   runEnemyTurnQueue(queue,index,token);
  };
  enemyTurnTicket=ticket;
  pendingTimer=setTimeout(ticket.run,safeDelay);
  armEnemyQueueWatchdog(ticket);
 }
 function recoverBattleControl(error,message,clearQueue=true){
  window.TowerboundErrorJournal?.record(clearQueue?"ENEMY_RECOVERY":"CARD_RECOVERY",{screen,error});console.error("Towerbound battle recovered after action error");
  if(!battle)return;
  clearPendingTurnTimer();battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;
  if(clearQueue)battle.enemyQueueState=null;
  battle.isPlayerTurn=true;battle.timerRemainingMs=0;battle.timerStartedAt=0;
  battle.busy=false;battle.isCardAnimating=false;battle.finishingEnemy=false;
  battle.actor={type:"player",id:"player",name:live()?.name||"Игрок"};battle.telegraph=null;
  notify(message||"Ошибка действия · управление возвращено игроку");
  try{save();render();}catch(renderError){window.TowerboundErrorJournal?.record("UI_RENDER_FAILED",{screen,error:renderError});console.error("Battle recovery render failed");}
 }
 function recoverPlayerTurn(error){recoverBattleControl(error,"Ошибка хода противника · управление возвращено игроку",true);}
 function resumeEnemyTurnQueue(delay=180){
  if(!battle||!battle.enemyQueueState)return false;
  const indices=Array.isArray(battle.enemyQueueState.indices)?battle.enemyQueueState.indices:[];
  const queue=indices.map(index=>(battle.enemies||[]).find(enemy=>Number(enemy.index)===Number(index))||{index:Number(index),alive:false,hp:0});
  const cursor=Math.max(0,Math.min(queue.length,Number(battle.enemyQueueState.cursor)||0));
  battle.paused=false;battle.busy=true;battle.isPlayerTurn=false;
  battle.actor={type:"enemy",id:"enemy-phase",name:"Ход противников"};
  scheduleEnemyTurnQueue(queue,cursor,battle.enemyQueueToken||0,delay);
  return true;
 }
 function advanceToPlayerTurn(){
  if(!battle)return;
  clearPendingTurnTimer();battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle.enemyQueueState=null;
  battle.busy=false;battle.isPlayerTurn=true;battle.telegraph=null;
  showPlayerTurn();try{if(!window.__TB_BALANCE_TEST_MODE&&(battle.round||1)>1)window.TowerboundAnim?.banner("ВАШ ХОД","player");}catch(_){}save();render();
 }
 function runEnemyTurnQueue(queue,index,token){
  if(!battle||token!==battle.enemyQueueToken)return;
  if(screen!=="battle"){scheduleEnemyTurnQueue(queue,index,token,250);return;}
  battle.isPlayerTurn=false;
  try{
   if(battle.paused){scheduleEnemyTurnQueue(queue,index,token,250);return;}
   if(index>=queue.length){
    battle.enemyQueueState=null;
    if(battle.pendingPlayerTactics){battle.lastPlayerTactics=battle.pendingPlayerTactics;delete battle.pendingPlayerTactics;}
    battle.playerTurnCount=(battle.playerTurnCount||0)+1;battle.round=(battle.round||1)+1;if((battle.playerWeakTurns||0)>0)battle.playerWeakTurns--;
    const deadlineBoss=(battle.enemies||[]).find(enemy=>enemy.type==="boss"&&enemy.alive&&Number(enemy.hp)>0);
    if(deadlineBoss&&battle.bossDeadlineTurns!==null&&battle.bossDeadlineTurns!==undefined&&battle.playerTurnCount>=Number(battle.bossDeadlineTurns)&&engine.bossPhaseInfo(deadlineBoss.hp,deadlineBoss.maxHp).phase===4){
     const phaseConfig=(balance.bosses.phases||[]).find(item=>Number(item.phase)===4)||{};
     const enrageDamage=Math.max(0,Number(phaseConfig.damage_flat??balance.bosses.damage_flat)||0);
     const c=live();damagePlayerHp(c,enrageDamage);if(enrageDamage>0)showPlayerDamageFlash();if(enrageDamage>0&&c.classId==="destroyer")c.rage=Math.min(10,(Number(c.rage)||0)+1);
     notify("ЯРОСТЬ БОССА · "+enrageDamage+" урона · время вышло");showFloatingText("player","-"+enrageDamage,"#ff596b");endFromDamage();return;
    }
    const poisonStacks=Math.max(0,Number(battle.poisonStacks)||0),bleedStacks=Math.max(0,Number(battle.playerBleed)||0);
    if(poisonStacks>0||bleedStacks>0){
     const c=live(),{poisonTick,tick}=engine.playerStatusDamage(c,battle.stage,poisonStacks,bleedStacks);
     damagePlayerHp(c,tick);
     battle.poisonStacks=Math.max(0,poisonStacks-1);battle.playerBleed=Math.max(0,bleedStacks-1);
     if(tick>0){
      showPlayerDamageFlash();showFloatingText("player","-"+tick,"#c28cff");
      logCombatEvent("ЯД / КРОВОТЕЧЕНИЕ · −"+tick+" здоровья","#c28cff");
      if(poisonTick>0&&c.classId==="destroyer")c.rage=Math.min(10,(Number(c.rage)||0)+1);
     }
     if(c.run.playerHp<=0){endFromDamage();return;}
    }
    if((battle.playerDamageBuffTurns||0)>0)battle.playerDamageBuffTurns--;
    if((battle.enemyDamageReductionTurns||0)>0)battle.enemyDamageReductionTurns--;
    if(trainingSession?.portal&&battle.playerTurnCount>=trainingSession.portal.roundLimit){finishTraining("timeout");return;}
    if(finishBlockade())return;
    advanceToPlayerTurn();return;
   }
   const enemy=queue[index];
   if(enemy&&enemy.alive===true&&Number(enemy.hp)>0){
    try{enemyTurn(enemy);}
    catch(enemyError){recoverPlayerTurn(enemyError);return;}
   }else if(enemy){enemy.alive=false;enemy.dead=true;enemy.hp=0;enemy.pendingAttack=false;enemy.pendingAction=null;}
   if(!battle)return;
   if(token!==battle.enemyQueueToken){
    /* A counter or damage-over-time kill can finish an enemy mid-queue and rotate the token.
       Resume the remaining living enemies instead of leaving the hero locked between turns. */
    if(battle.actor?.type==="player"&&!battle.isPlayerTurn&&!battle.finishingEnemy){
     const resumeIndex=queue.findIndex((candidate,i)=>i>index&&candidate.alive===true&&Number(candidate.hp)>0);
     if(resumeIndex<0){runEnemyTurnQueue(queue,queue.length,battle.enemyQueueToken);return;}
     const resumeToken=battle.enemyQueueToken;
     battle.busy=true;battle.isPlayerTurn=false;battle.actor={type:"enemy",id:"enemy-phase",name:"Ход противников"};
     battle.enemyQueueState={indices:queue.map(candidate=>Number(candidate.index)).filter(Number.isFinite),cursor:resumeIndex};
     planEnemyIntents();save();render();scheduleEnemyTurnQueue(queue,resumeIndex,resumeToken,300);
    }
    return;
   }
   if(Number(live()?.run?.playerHp)<=0){endFromDamage();return;}
   if(reconcileBattleCompletion())return;
   const nextIndex=queue.findIndex((candidate,i)=>i>index&&candidate.alive===true&&Number(candidate.hp)>0);
   const nextCursor=nextIndex<0?queue.length:nextIndex;
   battle.enemyQueueState={indices:queue.map(candidate=>Number(candidate.index)).filter(Number.isFinite),cursor:nextCursor};
   if(nextIndex>=0)planEnemyIntents();
   if(battle.paused){save();return;}
   if(nextIndex<0){runEnemyTurnQueue(queue,queue.length,token);return;}
   save();render();
   scheduleEnemyTurnQueue(queue,nextIndex,token,500);
  }catch(error){recoverPlayerTurn(error);}
 }

 function specializationSynergyPayload(character,card,target,baseEffects){
  const branchId=String(character?.branch||"");
  if(!branchId||String(card?.branchId||"")!==branchId)return null;
  const branch=(classData(character)?.branches||[]).find(item=>item.id===branchId);
  const invested=(branch?.talents||[]).reduce((sum,talent)=>sum+Math.max(0,Number(character?.talents?.[talent.id])||0),0);
  const relicBonus=Math.max(0,Number(battle?.relicBranchSynergyBonus)||0),potency=Math.min(4,1+Math.min(2,Math.floor(invested/10))+relicBonus),effects={},cardIsAttack=isAttackCard(card,baseEffects||cardEffects(card)),add=(key,value)=>{effects[key]=(Number(effects[key])||0)+value;};
  let label="";
  switch(branchId){
   case "bleed":add("bleed",potency);label="Кровавый резонанс · +"+potency+" кровотечения";break;
   case "poison":add("poison",potency);label="Токсичный резонанс · +"+potency+" яда";break;
   case "execution":if(cardIsAttack&&target&&Number(target.hp)<=Number(target.maxHp)*.5){add("damage",2+potency*2);label="Казнь · +"+(2+potency*2)+" урона по ослабленной цели";}else{add("vulnerable",1);label="Приговор · +1 уязвимость";}break;
   case "exorcism":add("weak",potency);label="Очищение · +"+potency+" слабости";break;
   case "healing":add("heal",2+potency*2);label="Благодать · +"+(2+potency*2)+" лечения";break;
   case "buffs":add("fury",potency);label="Боевой псалом · +"+(potency*10)+"% силы";break;
   case "fire_dragon":add("burn",potency);label="Пламенный резонанс · +"+potency+" горения";break;
   case "ice_dragon":add("block",2+potency);add("weak",1);label="Ледяная крепость · +"+(2+potency)+" брони и слабость";break;
   case "black_dragon":add("vulnerable",1);add("heal",potency);label="Поглощение пустоты · уязвимость и лечение "+potency;break;
   case "fists":if(cardIsAttack){add("damage",2+potency);label="Шквал кулаков · +"+(2+potency)+" урона";}else{add("block",2+potency);add("nextAttackDamage",2);label="Стойка бойца · броня и усиление удара";}break;
   case "greatsword":if(cardIsAttack){add("damage",3+potency*2);effects.ignoreArmor=true;label="Разлом брони · +"+(3+potency*2)+" урона без брони";}else{add("block",2+potency);label="Стойка титана · дополнительная броня";}break;
   case "wand_shield":add("block",2+potency);add("nextAttackDamage",2);label="Арканический заслон · броня и усиление удара";break;
   case "darkness":add("vulnerable",potency);label="Метка тьмы · +"+potency+" уязвимости";break;
   case "water":add("draw",potency);add("energy",1+Math.floor((potency-1)/2));label="Прилив · добор "+potency+" карты и +"+(1+Math.floor((potency-1)/2))+" энергия";break;
   case "earth":add("block",3+potency);add("weak",1);add("stun",1);label="Каменный оплот · броня, слабость и оглушение";break;
   case "dual_swords":if(cardIsAttack){add("damage",2+potency);label="Танец клинков · +"+(2+potency)+" урона";}else{add("nextAttackDamage",2+potency);label="Танец клинков · усиление следующей атаки";}add("draw",1);break;
   case "sword_shield":add("block",2+potency);add("nextAttackDamage",2);label="Стальная стойка · броня и контратака";break;
   case "rapier":add("vulnerable",1);add("nextAttackDamage",2+potency);label="Точный выпад · уязвимость и усиление атаки";break;
   case "spirits":add("poison",potency);add("bleed",potency);label="Зов предков · +"+potency+" яда и кровотечения";break;
   case "dark_gods":if(cardIsAttack){add("damage",2+potency);add("vulnerable",1);label="Дар тёмных богов · урон и уязвимость";}else{add("weak",1);add("heal",potency);label="Милость тёмных богов · слабость и лечение";}break;
   case "nature":add("poison",1);add("weak",1);add("heal",potency);label="Живые корни · яд, слабость и лечение";break;
   default:return null;
  }
  const setPower=Math.min(.15,Math.max(0,Number(engine.getCombatStats(character).specializationPower)||0));if(setPower>0)for(const key of ["damage","block","heal","nextAttackDamage"]){if(Number(effects[key])>0)effects[key]=Math.round(Number(effects[key])*(1+setPower));}
  return{effects,label:label+(setPower>0?" · сила резонанса +"+Math.round(setPower*100)+"%":"")+(relicBonus>0?" · реликвия +"+relicBonus:"")};
 }
 function applyEquipmentCardBonuses(card,effects,character){const bonus=character&&engine.getEquipmentCardBonus?engine.getEquipmentCardBonus(character.id,card):null;if(bonus&&bonus.effect&&Number(bonus.amount)>0)effects[bonus.effect]=(Number(effects[bonus.effect])||0)+Number(bonus.amount);return effects;}
 /* Roadmap 31: explicit effect trades on existing cards; the default is unchanged.
    Each alternate is evaluated as a temporary view, never stored in the deck. */
 const CARD_CHOICE_CATALOG=Object.freeze({
  bleed_x_armed:{normal:"Обычный выпад",alternate:"Глубокий выпад",base:{damage:10,block:10},plus:{damage:14,block:14},alt:{damage:14,block:6},altPlus:{damage:19,block:9}},
  healing_x_heal:{normal:"Баланс",alternate:"Защита",base:{block:6,heal:6},plus:{block:9,heal:9},alt:{block:10,heal:2},altPlus:{block:15,heal:3}},
  fire_dragon_x_heavy:{normal:"Долгое горение",alternate:"Мгновенный жар",base:{damage:8,burn:6},plus:{damage:11,burn:9},alt:{damage:11,burn:3},altPlus:{damage:15,burn:5}},
  fists_x_armed:{normal:"Удар и блок",alternate:"Глухая защита",base:{damage:10,block:10},plus:{damage:14,block:14},alt:{damage:6,block:14},altPlus:{damage:9,block:19}},
  water_x_vuln:{normal:"Размыть броню",alternate:"Сбить силу",base:{damage:8,vulnerable:2},plus:{damage:11,vulnerable:3},alt:{damage:8,weak:2},altPlus:{damage:11,weak:3}},
  dual_swords_x_multi:{normal:"Тройной росчерк",alternate:"Один точный удар",base:{damage:4,hits:3},plus:{damage:6,hits:3},alt:{damage:11},altPlus:{damage:17}},
  spirits_x_heal:{normal:"Дар защиты",alternate:"Дар восстановления",base:{block:6,heal:6},plus:{block:9,heal:9},alt:{block:2,heal:10},altPlus:{block:3,heal:15}}
 });
 // Optional tactical interruption substitutes the existing Weak/Draw payload.
 // It is a normal paid card, not an off-turn reaction or new opponent action.
 function cardInterruptOption(card,character,target,state){
  if(!card||!character||card.classId!==character.classId||card.branchId!==character.branch||card.id!==card.branchId+"_x_weaken"||!state||state.guildRaid||state.dailyBoss||state.towerFloor||state.enemyQueueState||state.actor?.type!=="player")return null;
  const temporary=character.run?.stage?.temporaryEncounterType;if(temporary&&temporary!=="training")return null;
  if(!target||target.index!==state.targetIndex||!target.alive||target.hp<=0||target.stunned||target.type==="boss"||!(state.enemies||[]).includes(target))return null;
  const intent=target.intent,turn=(Number(target.turnsTaken)||0)+1;
  if(!intent||Number(intent.turn)!==turn||!["heal","shield_ally","summon_minion","sabotage"].includes(intent.type))return null;
  if(typeof bossDotDamage==="function"&&bossDotDamage(target,character)>=target.hp)return null;
  let ally=null,description="",value=0;
  if(intent.type==="heal"||intent.type==="shield_ally"){
   ally=state.enemies.find(enemy=>enemy.index===intent.targetIndex&&enemy.alive&&enemy.hp>0);
   if(!ally||!(Number(intent.amount)>0))return null;
   if(intent.type==="heal"){
    if(target.role!=="healer"||target.provoked||turn%2!==0&&intent.adaptive!=="triage"||ally.hp>=ally.maxHp)return null;
    description="Лечение "+(ally.name||"союзника");value=Math.max(0,Math.min(Number(intent.amount),ally.maxHp-ally.hp));
   }else{
    if(ally===target||intent.adaptive!=="cover"&&(target.tactic!=="shielder"||!window.TowerboundTactics?.willShieldNext(target,state.enemies)))return null;
    description="Щит "+(ally.name||"союзника");value=Number(intent.amount);
   }
  }else if(intent.type==="summon_minion"){
   if(!window.TowerboundTactics?.willSummonNext(target,state.enemies))return null;
   description="Призыв слуги";value=Math.max(1,Math.min(10,Number(target.maxHp||target.hp)*.1));
  }else{
   if(target.role!=="saboteur"||!["curse_wound","status_slime"].includes(intent.cardId))return null;
   description="Саботаж";value=4;
  }
  const upgraded=!!(card.isUpgraded||card.battleUpgraded),source=upgraded?(card.upgradedEffects||card.effects||{}):(card.effects||{}),weak=upgraded?4:3,draw=upgraded?2:1;
  if(Object.keys(source).length!==2||source.weak!==weak||source.draw!==draw)return null;
  const fingerprint=JSON.stringify([target.index,String(target.id||target.mobId||""),intent.type,turn,ally?.index??null,String(ally?.id||ally?.mobId||""),Number(intent.amount)||0,intent.cardId||null]);
  const reaction={active:true,fingerprint,intent:intent.type,label:description,preventedValue:value};
  // This fresh view is fed into exactly the same base/upgrade/preview/resolve pipeline.
  const effect={stun:1},view={...card,effects:effect,upgradedEffects:effect,reaction};
  return {id:"interrupt",label:"Прервать · "+description,view,reaction};
 }
 function cardChoiceOptions(card,character,target,state){
  const spec=card&&Object.prototype.hasOwnProperty.call(CARD_CHOICE_CATALOG,card.id)?CARD_CHOICE_CATALOG[card.id]:null;
  const normal={id:"default",label:spec?.normal||"Основной эффект",view:card};
  // Guild server accepts only card IDs; preserve its original fixed effect.
  const interrupt=cardInterruptOption(card,character,target,state);if(interrupt)return [normal,interrupt];
  if(!spec||!state||character?.classId!==card.classId||state.guildRaid||state.dailyBoss||state.towerFloor)return [normal];
  const upgraded=!!(card.isUpgraded||card.battleUpgraded),source=upgraded?(card.upgradedEffects||card.effects||{}):(card.effects||{}),base=upgraded?spec.plus:spec.base,alternate=upgraded?spec.altPlus:spec.alt;
  // Do not replace custom/legacy card values or effect keys not understood by this catalog.
  const sourceKeys=Object.keys(source).filter(key=>key!=="damageType");
  if(sourceKeys.length!==Object.keys(base).length||!Object.entries(base).every(([key,value])=>source[key]===value))return [normal];
  const effect={...source};for(const key of Object.keys(base))delete effect[key];Object.assign(effect,alternate);
  const view={...card,effects:effect,upgradedEffects:effect};
  return [normal,{id:"alternate",label:spec.alternate,view}];
 }
 function cardChoiceView(card,character,target,state,mode="default"){
  return cardChoiceOptions(card,character,target,state).find(option=>option.id===mode)?.view||null;
 }
 function prepareCardBaseEffects(card,character,treeCache){
  const effects=applyEquipmentCardBonuses(card,applyTreeCardBonuses(card,cardEffects(card),treeCache),character);
  if(window.TowerboundDeckSynergy)window.TowerboundDeckSynergy.applyCardBonuses(character,card,effects);
  return effects;
 }
 function addTalentStatusEffects(card,effects,treeCache){
  const treePoison=Number(treeCache.poisonStacks)||0,treeBleed=Number(treeCache.bleedStacks)||0,title=[card.id,card.name,card.description].join(" ");
  if(/poison|яд|отрав/i.test(title)&&treePoison>0)effects.poison=(Number(effects.poison)||0)+treePoison;
  if(/bleed|кров|рана/i.test(title)&&treeBleed>0)effects.bleed=(Number(effects.bleed)||0)+treeBleed;
  return effects;
 }
 function specializationCardPlan(character,card,effects,target,state){
  const next=Number(state?.specializationResonance)||0;
  if(!state||!character||!card?.branchId||card.branchId!==character.branch)return{next,payload:null};
  if(next+1<2)return{next:next+1,payload:null};
  return{next:0,payload:specializationSynergyPayload(character,card,target,effects)};
 }
 function mergeSpecializationEffects(effects,payload){
  if(!payload)return;
  for(const [key,value] of Object.entries(payload.effects)){if(typeof value==="boolean")effects[key]=value;else effects[key]=(Number(effects[key])||0)+Number(value||0);}
 }
 function prepareCardPreview(card,character,target,treeCache=readTreeCache(character)){
  const base=prepareCardBaseEffects(card,character,treeCache),lock=tacticalLock(card,character,base),effects={...base};
  const resonance=specializationCardPlan(character,card,effects,target,battle);mergeSpecializationEffects(effects,resonance.payload);
  const combo=evaluateCardCombo(character,card,effects,target);addTalentStatusEffects(card,effects,treeCache);
  return{effects,combo,price:tacticalPrice(card,character,battle),lock,treeCache};
 }
 function previewCardEffects(card,character,target){return prepareCardPreview(card,character,target).effects;}
 function applyBattleCardMods(c,card,effects){
  const others=(c.hand||[]).filter(item=>item&&item!==card&&item.type!=="curse"&&item.type!=="status");
  if(Number(effects.growDamage)>0||Number(effects.growBlock)>0){card.battleBonus=card.battleBonus||{damage:0,block:0};card.battleBonus.damage=(Number(card.battleBonus.damage)||0)+Math.max(0,Number(effects.growDamage)||0);card.battleBonus.block=(Number(card.battleBonus.block)||0)+Math.max(0,Number(effects.growBlock)||0);}
  const buff=effects.buffHand;if(buff&&(Number(buff.damage)>0||Number(buff.block)>0)){for(const item of others){item.battleBonus=item.battleBonus||{damage:0,block:0};item.battleBonus.damage=(Number(item.battleBonus.damage)||0)+Math.max(0,Number(buff.damage)||0);item.battleBonus.block=(Number(item.battleBonus.block)||0)+Math.max(0,Number(buff.block)||0);}notify("Карты в руке усилены до конца боя");logCombatEvent("Карты в руке усилены","#ffd27a");}
  const upgradeCount=Math.floor(Number(effects.upgradeHand)||0);if(upgradeCount>0){const pool=others.filter(item=>!item.isUpgraded&&!item.battleUpgraded&&item.upgradedEffects);let done=0;while(pool.length&&done<upgradeCount){const pick=pool.splice(Math.floor(gameRandom()*pool.length),1)[0];pick.battleUpgraded=true;done++;}if(done){notify("Улучшено карт в руке: "+done);logCombatEvent("Улучшено карт в руке: "+done,"#9fe3ff");}}
 }
 function cardKind(card){const effects=cardEffects(card);return isAttackCard(card,effects)?"attack":Number(effects.block)>0?"defense":"skill";}
 function evaluateCardCombo(character,card,effects,target){
  if(!battle||battle.guildRaid||!character||!card||card.type==="curse"||card.type==="status")return null;
  const living=(battle.enemies||[]).filter(enemy=>enemy.alive&&enemy.hp>0);
  const api=window.TowerboundCombos,branch=typeof character.branch==="object"?character.branch?.id||character.branch?.branchId:character.branch;
  return api?.evaluate({branch:String(branch||""),kind:cardKind(card),history:battle.turnCards||[],used:battle.comboUsed||{},target:target||null,others:target?living.filter(enemy=>enemy!==target).length:0,anyPoisoned:living.some(enemy=>Number(enemy.poison)>0),hp:Number(character.run?.playerHp)||0,maxHp:engine.maxHp(character),playerBlock:Number(battle.cardBlock)||0,cardBlock:Number(effects.block)||0,cardHeal:Number(effects.heal)||0,cardPoison:Number(effects.poison)||0,...api.cardContext?.(card,effects,tacticalPrice(card,character,battle).cost)})||null;
 }
 // Talent rules: effects of talent nodes that are more than a number.
 function cardRuleScale(c,target,state=battle,cache=null,hp=c.run?.playerHp){
  let scale=1;
  const execute=cache?Number(cache.ruleExecuteBonusPercent)||0:treeEffect(c,"ruleExecuteBonusPercent");
  if(execute>0&&target){const max=Math.max(1,Number(target.maxHp)||Number(target.hp)||1);if(Number(target.hp)/max<.3)scale*=1+execute;}
  const rage=cache?Number(cache.ruleLowHpDamagePercent)||0:treeEffect(c,"ruleLowHpDamagePercent");
  if(rage>0&&c.run&&Number(hp)/Math.max(1,engine.maxHp(c))<.5)scale*=1+rage;
  const third=cache?Number(cache.ruleEveryThirdBonusPercent)||0:treeEffect(c,"ruleEveryThirdBonusPercent");
  if(third>0&&(Number(state?.cardsPlayedThisTurn)||0)%3===0)scale*=1+third;
  return scale;
 }
 function spreadPoisonOnDeath(c,enemy,stacks){
  const share=treeEffect(c,"rulePoisonContagionPercent");
  if(!(share>0)||!(stacks>0)||!battle)return;
  const next=(battle.enemies||[]).find(e=>e!==enemy&&e.alive&&e.hp>0);
  if(next)trackStatusValue(next,"poison",(Number(next.poison)||0)+Math.max(1,Math.round(stacks*share)),"Талант: перенос яда от "+statusSourceName(enemy));
 }
 function afterCardRules(c,target){
  const cardHeal=treeEffect(c,"ruleCardHealPercent");
  if(cardHeal>0&&c.run&&c.run.playerHp>0)c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+Math.max(1,Math.round(engine.maxHp(c)*cardHeal)));
  const cardBlock=treeEffect(c,"ruleCardBlockFlat");
  if(cardBlock>0&&battle)battle.cardBlock=(Number(battle.cardBlock)||0)+cardBlock;
  if(target)afterCardKillRewards(c,target);
 }
 function afterCardKillRewards(c,target){
  if(!target||Number(target.hp)>0||target.rewardedKill)return;
  target.rewardedKill=true;
  const energy=treeEffect(c,"ruleKillEnergy");if(energy>0)gainEnergy(c,energy);const killHeal=treeEffect(c,"ruleKillHealPercent");if(killHeal>0&&c.run&&c.run.playerHp>0)c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+Math.max(1,Math.round(engine.maxHp(c)*killHeal)));
  const draw=Math.round(treeEffect(c,"ruleKillDraw"));if(draw>0)drawCards(draw);
  spreadPoisonOnDeath(c,target,Number(target.poison)||0);
 }
 // Rewards that happen after the card's own damage and statuses.
 function applyComboAftermath(c,combo,target){
  const source="Комбо: "+String(window.TowerboundCombos?.label(combo)||"Цепочка карт");
  const living=(battle.enemies||[]).filter(enemy=>enemy.alive&&enemy.hp>0);
  if(target&&target.alive&&target.hp>0)for(const [key,value] of Object.entries(combo.add))trackStatusValue(target,key,(Number(target[key])||0)+value,source);
  for(const spread of combo.spreads)for(const enemy of living){if(spread.onlyPoisoned?!(Number(enemy.poison)>0):enemy===target)continue;trackStatusValue(enemy,spread.key,(Number(enemy[spread.key])||0)+spread.amount,source);}
  if(combo.healPercent>0)c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+Math.max(1,Math.round(engine.maxHp(c)*combo.healPercent)));
  const energy=combo.energy+(target&&target.hp<=0?combo.onKillEnergy:0);if(energy>0)gainEnergy(c,energy);
  if(combo.draw>0)drawCards(combo.draw);
 }
 function applySpecializationCardSynergy(character,card,effects,target){
  if(!battle||!character||!card?.branchId||card.branchId!==character.branch)return null;
  const plan=specializationCardPlan(character,card,effects,target,battle);battle.specializationResonance=plan.next;
  mergeSpecializationEffects(effects,plan.payload);return plan.payload?.label||null;
 }
 function getCardDamageWithTalents(card,character,energySpent,effectsOverride,cacheOverride){
  if(!card||!character)return 0;
  const effects=effectsOverride||cardEffects(card),base=Number(effects.damage)||Number(effects.damageAll)||0;
  const isXCost=!!(card.isXCost||card.costX),energy=Number.isFinite(Number(energySpent))?Math.max(0,Number(energySpent)):(isXCost?Math.max(0,Number(character.currentEnergy)||0):0);
  const perEnergy=isXCost?Math.max(0,Number(effects.damagePerEnergy)||0)*energy:0;
  if(base<=0&&perEnergy<=0)return 0;
  const treeCache=cacheOverride||character._treeCache||rebuildTreeCache(character),conditional=Number(effects.bonusDamageIfBlock)>0&&(battle?.cardBlock||0)>0?Number(effects.bonusDamageIfBlock):0,treeDamageFlat=Number(treeCache.damageFlat)||0,treeDamagePercent=Number(treeCache.damagePercent)||0;
  const branches=classData(character)?.branches||[],branch=branches.find(entry=>entry.id===character.branch);
  const powerTalent=(branch?.talents||[]).find(talent=>/сила\s*$/i.test(String(talent.name||"")));
  const powerRank=Math.max(0,Number(character.talents?.[powerTalent?.id])||0);
  const talentBonus=powerRank*2,damageType=effects.damageType||card.damageType||"physical";
  const isMagic=isMagicCard(card,effects),combatStats=engine.getCombatStats(character),guildMagicBonus=isMagic?Math.round((base+perEnergy)*Math.max(0,Number(character.guildBuffs?.magic_attack)||0)*.02):0,weaponFlatDamage=Math.max(0,Number(isMagic?combatStats.magicDamage:combatStats.weaponDamage)||0),cardDamageScale=Math.max(.1,Number(combatStats.damageMultiplier)||1);
  const specializationScale=card.branchId&&card.branchId===character.branch?1+Math.max(0,Number(engine.getCombatStats(character).specializationDamage)||0):1;
  return Math.max(0,Math.round((base+perEnergy+conditional+talentBonus+guildMagicBonus+treeDamageFlat+weaponFlatDamage)*(1+treeDamagePercent)*cardDamageScale*specializationScale)+Math.max(0,Number(battle?.relicAttackBonus)||0)+(isMagic?Math.max(0,Number(battle?.relicSpellPower)||0):0));
 }
 function classResourceSpec(c,state={}){
  const defs={assassin:["Комбо","combo",3,"Каждые 3 атаки за ход дают 1 комбо. Следующая атака тратит комбо: +50% урона за заряд."],destroyer:["Ярость","rage",10,"Платная атака или полученный урон дают 1 ярость. Карты ярости тоже наполняют шкалу. Каждое очко добавляет 1 к базовому урону. Можно потратить 3 ярости на 6 блока."],duelist:["Заряды","charges",5,"Атаки дают 1 заряд. Финишер тратит 3 и наносит тройной урон. Или потрать 3 на +4 базового урона следующей атаки."],bishop:["Вера","faith",5,"Исцеляющие карты и платная защита без атаки дают 1 веру. Следующая атака тратит всю веру: +3 базового урона за очко."],dragonkin:["Стихия","element",0,"Стихийная карта меняет текущую стихию; каждая смена даёт 5 блока."],elemental:["Магия","magicCharge",10,"Платные немагические навыки и защита дают 1 заряд. Магическая карта без заряда создаёт 1, с зарядом тратит всё: +10% урона за заряд."],shaman:["Тотемы","totem",3,"Каждый новый ход и платная поддержка дают тотем. 3 тотема можно потратить на бесплатную следующую карту. X-карта в этом режиме расходует 0 энергии."]};
  const d=defs[c?.classId];if(!d)return null;const [label,key,max,description]=d,names={fire:"Огонь",ice:"Лёд",dark:"Тьма",lightning:"Молния",water:"Вода",earth:"Земля",arcane:"Аркана"};
  const value=key==="element"?(c.element||"fire"):Math.min(max,Math.max(0,Number(c[key])||0));
  return {label,key,max,value,text:key==="element"?(names[value]||value):value+" / "+max,description:description+(key==="combo"?" Атаки в этом наборе: "+Math.min(2,Number(state.assassinAttacksThisTurn)||0)+" / 3.":"")};
 }
 function classResourceHudMarkup(c){const d=classResourceSpec(c);return d?'<button type="button" class="new-hero-resource-text tb-class-resource-control" data-action="class-resource-info" aria-label="'+esc(d.label+' '+d.text+' · '+(c.branch?"подробности ресурса и мастерства":"подробности"))+'">'+esc(d.label+' · '+d.text)+(c.branch?' <span aria-hidden="true" title="Ресурс и мастерство">✦</span>':"")+'</button>':"";}
 function classResourceCardGain(c,state,effects,meta){
  if(state.guildRaid)return;
  const paid=meta.cost>0||meta.useArcaneDiscount;
  const add=(key,cap,amount)=>{c[key]=Math.min(cap,Math.max(0,Number(c[key])||0)+amount);};
  if(c.classId==="destroyer"){if(paid&&meta.attackCard)add("rage",10,1);if(Number(effects.fury)>0)add("rage",10,Math.min(10,Math.floor(Number(effects.fury))));}
  if(c.classId==="bishop"&&paid&&!meta.attackCard&&Number(effects.block)>0&&!effects.heal&&!effects.healPerBleed&&!meta.faithAlreadyGained)add("faith",5,1);
  if(c.classId==="elemental"&&paid&&!meta.attackCard&&!meta.magicCard)add("magicCharge",10,1);
  if(c.classId==="shaman"&&paid&&!meta.attackCard&&!meta.freeTotem)add("totem",3,Math.max(1,Math.min(3,Math.floor(Number(effects.totem)||0))));
 }
 function classResourceSpend(c,state){
  if(!c||!state||state.guildRaid||state.actor?.type!=="player"||state.busy||state.paused||state.isCardAnimating||state.enemyQueueState||state.pendingCardChoice||state.classResourceSpentRound===(state.round||1))return false;
  if(c.classId==="destroyer"&&Number(c.rage)>=3){c.rage-=3;state.cardBlock=(Number(state.cardBlock)||0)+6;}
  else if(c.classId==="duelist"&&Number(c.charges)>=3){c.charges-=3;state.nextAttackDamageBonus=(Number(state.nextAttackDamageBonus)||0)+4;}
  else return false;
  state.classResourceSpentRound=state.round||1;return true;
 }
 function showClassResourceInfo(){
  const c=live(),b=battle,d=classResourceSpec(c,b);if(!d||!b||screen!=="battle"||b.pendingCardChoice)return;
  document.querySelector(".tb-card-inspect-overlay")?.remove();
  const o=document.createElement("div");o.className="tb-card-inspect-overlay tb-class-resource-overlay";
  const active=b.actor?.type==="player"&&!b.busy&&!b.paused&&!b.isCardAnimating&&!b.enemyQueueState&&!b.guildRaid;
  const mastery=!b.guildRaid?window.TowerboundCombos?.MASTERIES?.[c.branch]:null,masterySpent=!!b.comboUsed?.["mastery:"+c.branch];
  const masteryMarkup=mastery?'<div class="tb-class-mastery-info"><h3>Мастерство · '+esc(mastery.name)+'</h3><p><b>'+(masterySpent?"Использовано в этом ходу":"Не потрачено · один раз за ход")+'</b></p><p>'+esc(mastery.text)+'</p></div>':"";
  const button=c.classId==="shaman"&&active&&d.value>=3?(b.shamanFreeMode?"ОТМЕНИТЬ БЕСПЛАТНУЮ КАРТУ":"3 ТОТЕМА · БЕСПЛАТНАЯ КАРТА"):active&&d.value>=3&&b.classResourceSpentRound!==(b.round||1)?(c.classId==="destroyer"?"3 ЯРОСТИ · +6 БЛОКА":c.classId==="duelist"?"3 ЗАРЯДА · +4 К УДАРУ":""):"";
  o.innerHTML='<section class="tb-card-inspect-modal" role="dialog" aria-modal="true" aria-labelledby="tbClassResourceTitle"><div class="tb-eyebrow">РЕСУРС КЛАССА</div><h2 id="tbClassResourceTitle">'+esc(d.label)+' · '+esc(d.text)+'</h2><p>'+esc(d.description)+'</p>'+((c.classId==="destroyer"||c.classId==="duelist")?'<p>Дополнительная трата: не чаще одного раза за ход.</p>':'')+masteryMarkup+(button?'<button type="button" class="tb-event-choice" data-resource-spend>'+esc(button)+'</button>':'')+'<button type="button" class="tb-event-choice" data-resource-close>ЗАКРЫТЬ</button></section>';
  document.body.appendChild(o);const close=()=>{o.remove();root.querySelector(".tb-class-resource-control")?.focus({preventScroll:true});};
  o.addEventListener("click",e=>{if(e.target===o||e.target.closest("[data-resource-close]")){close();return;}if(!e.target.closest("[data-resource-spend]"))return;close();if(live()!==c||battle!==b)return;if(c.classId==="shaman"){toggleShamanFreeMode();return;}if(classResourceSpend(c,b)){const after=classResourceSpec(c,b);logCombatEvent("РЕСУРС · "+after.label+" "+d.text+" → "+after.text,"#e8c77e");showFloatingText("player",c.classId==="destroyer"?"ЯРОСТЬ · ЩИТ +6":"ЗАРЯДЫ · УДАР +4","#e8c77e");save();render();}});
  o.addEventListener("keydown",e=>{e.stopPropagation();if(e.key==="Escape"){e.preventDefault();close();}});o.querySelector("[data-resource-close]")?.focus({preventScroll:true});
 }
 function classResourceMarkup(c){
  const id=String(c?.classId||"");
  const defs={assassin:{icon:"🩸",label:"Комбо",key:"combo",max:3},destroyer:{icon:"🔥",label:"Ярость",key:"rage",max:10},duelist:{icon:"⚡",label:"Заряды",key:"charges",max:5},bishop:{icon:"✝️",label:"Вера",key:"faith",max:5},dragonkin:{icon:"🐉",label:"Стихия",key:"element",max:0},elemental:{icon:"🔮",label:"Магия",key:"magicCharge",max:10},shaman:{icon:"🌿",label:"Тотемы",key:"totem",max:3}};
  const d=defs[id];if(!d)return "";
  const value=d.key==="element"?(c.element||"fire"):Math.max(0,Number(c[d.key])||0);
  const names={fire:"Огонь",ice:"Лёд",dark:"Тьма",lightning:"Молния",water:"Вода",earth:"Земля",arcane:"Аркана"};
  const text=d.key==="element"?(names[String(value).toLowerCase()]||String(value)):value+"/"+d.max;
  const armed=id==="shaman"&&!!battle?.shamanFreeMode;
  const branch=(classData(c)?.branches||[]).find(item=>item.id===c.branch),resonance=Math.max(0,Number(battle?.specializationResonance)||0),branchLabel=branch?.name||"Специализация";
  return '<div class="tb-class-resource '+(armed?'is-armed':'')+'" id="classResourceDisplay"><span>'+(window.TowerboundCardGallery210?.resource(id)||d.icon)+' '+d.label+': <b>'+esc(text)+'</b></span>'+
   (id==="shaman"&&Number(c.totem)>=3?'<button type="button" class="tb-totem-toggle" data-shaman-free-mode '+(battle?.actor?.type!=="player"||battle?.paused||battle?.busy?"disabled":"")+'>' +(armed?"ОТМЕНИТЬ БЕСПЛАТНУЮ КАРТУ":"3 ТОТЕМА · БЕСПЛАТНАЯ КАРТА")+'</button>':"")+'</div>'+(branch?'<div class="tb-specialization-resonance"><span>'+esc(branchLabel)+' · РЕЗОНАНС</span><b>'+resonance+'/2</b></div>':"");
 }
 function updateClassResourceDOM(){const c=live(),node=root.querySelector("#classResourceDisplay");if(!c||!node)return;const parent=node.parentNode,oldMeter=parent?.querySelector(".tb-specialization-resonance"),wrap=document.createElement("div");wrap.innerHTML=classResourceMarkup(c);const resource=wrap.firstElementChild,meter=resource?.nextElementSibling;if(!resource)return;node.replaceWith(resource);if(oldMeter)oldMeter.remove();if(meter)resource.after(meter);}
 function isAttackCard(card,effects){return Number(effects?.damage)>0||Number(effects?.damageAll)>0||Number(effects?.damagePerEnergy)>0||Number(effects?.damagePerPoison)>0||Number(effects?.damagePerBleed)>0||Number(effects?.damageMissingHp)>0;}
 function cardElement(card,effects){const raw=String(effects?.element||card?.element||effects?.damageType||card?.damageType||card?.name||card?.description||"").toLowerCase();return card?.id==="elemental_storm"?"lightning":/arcane|аркан/.test(raw)?"arcane":/fire|огн|плам/.test(raw)?"fire":/ice|frost|лёд|лед/.test(raw)?"ice":/dark|shadow|тьм/.test(raw)?"dark":/lightning|storm|молни/.test(raw)?"lightning":/water|вод/.test(raw)?"water":/earth|земл/.test(raw)?"earth":"";}
 function isMagicCard(card,effects){return !!(card?.id==="elemental_storm"||effects?.magic||card?.magic||card?.type==="spell"||["arcane","fire","ice","dark","lightning","water","earth"].includes(String(effects?.damageType||card?.damageType||"").toLowerCase()));}
 function getCardBlockTalentBonus(character,cache=null){
  const branch=(classData(character)?.branches||[]).find(entry=>entry.id===character?.branch);
  const talent=(branch?.talents||[]).find(item=>/стойкость\s*$/i.test(String(item.name||"")));
  return Math.max(0,Number(character?.talents?.[talent?.id])||0)*2+Number((cache||character?._treeCache||readTreeCache(character)).blockFlat||0);
 }
 function cardChoiceEncounter(c,b){
  const run=c?.run||{},stage=run.stage||{},map=run.expeditionMap||{};
  return JSON.stringify([String(c?.id||""),String(run.id||"run"),Number(b?.stage)||0,Number(stage.stage)||0,String(stage.id||""),String(map.seed||""),String(map.currentNodeId||""),String(stage.expeditionNodeId||"")]);
 }
 function validPendingCardChoice(c,b,record,mode=null){
  if(!c||!b||!record||record.version!==1||!["open","accepted"].includes(record.phase)||String(record.characterId)!==String(c.id)||record.encounterKey!==cardChoiceEncounter(c,b)||b.actor?.type!=="player"||b.busy||b.enemyQueueState||Number(record.round)!==Number(b.round||1)||Number(record.cardsPlayedThisTurn)!==(Number(b.cardsPlayedThisTurn)||0)||!Number.isInteger(record.handIndex)||record.handIndex<0||record.targetIndex!==b.targetIndex||typeof record.token!=="string"||record.token!==JSON.stringify([record.encounterKey,record.serial,record.instanceId])||!Number.isSafeInteger(record.serial)||record.serial<1||record.serial!==b.cardChoiceSerial)return false;
  const card=c.hand?.[record.handIndex];if(!card||typeof card.instanceId!=="string"||card.instanceId!==record.instanceId||card.id!==record.cardId||c.hand.filter(item=>item?.instanceId===record.instanceId).length!==1)return false;
  const target=(b.enemies||[]).find(e=>e.index===record.targetIndex&&e.alive&&e.hp>0);
  const options=cardChoiceOptions(card,c,target,b);
  if((options.find(option=>option.id==="interrupt")?.reaction?.fingerprint||null)!==(record.interruptFingerprint||null))return false;
  if(options.length<2||!Array.isArray(record.modes)||record.modes.length!==options.length||!options.every((option,i)=>option.id===record.modes[i]))return false;
  const chosen=record.phase==="accepted"?record.acceptedMode:mode;
  if(record.phase==="accepted"&&(typeof record.acceptedMode!=="string"||!options.some(option=>option.id===record.acceptedMode)||mode!==null&&mode!==record.acceptedMode))return false;
  return chosen==null||options.some(option=>option.id===chosen);
 }
 function cardChoiceSummary(plan,target){
  if(!plan)return "Недоступно";if(plan.lock||plan.deadFromCost)return plan.lock||"Цена: смерть";
  const row=plan.byTarget[target?.index],parts=[];
  if(row?.damage>0||row?.critical>0)parts.push("Урон: "+previewDamageText(row));
  if(plan.block>0)parts.push("Броня: "+(plan.blockConditional?"≈":"")+plan.block);
  const rest=previewEffectSummary(plan,target).replace(/^ · /,"");if(rest)parts.push(rest);
  return parts.join(" · ")||"Без прямого урона";
 }
 function clearCardChoiceDialog(){
  root.querySelector("#tbCardChoice")?.remove();const host=root.querySelector(".tb-v2");if(host?.hasAttribute?.("data-choice-inert")){host.removeAttribute("inert");host.removeAttribute("data-choice-inert");}
 }
 function cancelCardChoice(token){
  const choice=battle?.pendingCardChoice;if(!choice||choice.phase!=="open"||choice.token!==token)return false;
  delete battle.pendingCardChoice;clearCardChoiceDialog();save();render();return true;
 }
 function syncCardChoiceDialog(){
  if(screen!=="battle"||!battle?.pendingCardChoice){clearCardChoiceDialog();return;}
  const c=live(),b=battle,record=b.pendingCardChoice;
  if(!validPendingCardChoice(c,b,record)){delete b.pendingCardChoice;clearCardChoiceDialog();save();return;}
  if(record.phase==="accepted"){
   clearCardChoiceDialog();
   if(!b.isCardAnimating&&!b.paused&&!pendingCardAction&&!playCard(record.handIndex,null,record.acceptedMode,record)){delete b.pendingCardChoice;save();notify("Сохранённый выбор больше недоступен · выбери карту заново");}
   return;
  }
  if(b.paused){clearCardChoiceDialog();return;}
  const card=c.hand[record.handIndex],target=b.enemies.find(e=>e.index===record.targetIndex&&e.alive&&e.hp>0),options=cardChoiceOptions(card,c,target,b);
  const existing=root.querySelector("#tbCardChoice");if(existing?.dataset.token===record.token)return;
  clearCardChoiceDialog();document.querySelector(".tb-card-inspect-overlay")?.remove();clearCardDamagePreview();
  const host=root.querySelector(".tb-v2");if(host){host.setAttribute("inert","");host.setAttribute("data-choice-inert","");}
  const overlay=document.createElement("div");overlay.id="tbCardChoice";overlay.dataset.token=record.token;overlay.setAttribute("role","dialog");overlay.setAttribute("aria-modal","true");overlay.setAttribute("aria-labelledby","tbCardChoiceTitle");overlay.tabIndex=-1;
  overlay.style.cssText="position:absolute;inset:0;z-index:2200000;display:grid;place-items:center;padding:12px;background:#050609e8;box-sizing:border-box;overflow:auto;touch-action:pan-y";
  const btn="width:100%;display:block;text-align:left;padding:13px;border:1px solid #8e6e3d;border-radius:8px;color:#f5e5c4;background:linear-gradient(145deg,#39271b,#151217);min-height:60px;font:inherit";
  overlay.innerHTML='<section style="width:min(100%,400px);max-height:calc(100% - 8px);overflow:auto;padding:16px;border:1px solid #a68a53;border-radius:12px;background:linear-gradient(150deg,#241a17,#090b10);box-shadow:0 12px 48px #000b;text-align:center;color:#e8d6b3"><small style="letter-spacing:.13em;color:#d9af68">ВЫБЕРИ ОДИН ЭФФЕКТ</small><h2 id="tbCardChoiceTitle" style="font:700 22px Georgia;margin:7px 0">'+esc(card.name)+'</h2><p style="font-size:13px;margin:6px 0 12px">Цель: '+esc(target?.name||"Герой")+' · карта расходуется один раз</p><div style="display:grid;gap:10px">'+options.map(option=>{const plan=previewCardOutcome(card,target,null,false,option.id),locked=!plan||plan.lock||plan.deadFromCost;return '<button type="button" data-card-choice="'+esc(option.id)+'" data-choice-token="'+esc(record.token)+'" '+(locked?'disabled aria-disabled="true"':'')+' style="'+btn+(locked?';opacity:.6':'')+'"><b style="color:#ffd58b;font-size:16px">'+esc(option.label)+'</b><small style="display:block;margin:5px 0;font-size:13px">Цена: '+esc(plan?.price?.cost??card.cost)+' энергии'+(plan?.price?.healthCost?' · −'+plan.price.healthCost+' ОЗ':'')+'</small><span style="display:block;font-size:14px;line-height:1.35">'+esc(cardChoiceSummary(plan,target))+'</span></button>';}).join("")+'<button type="button" data-card-choice-cancel data-choice-token="'+esc(record.token)+'" style="'+btn+';text-align:center;min-height:44px;background:#19191e">ОТМЕНА · карта остаётся в руке</button></div></section>';
  root.appendChild(overlay);overlay.focus({preventScroll:true});
 }
 function openCardChoice(index,card,options){
  const c=live(),b=battle;if(!c||!b||b.pendingCardChoice||!Number.isInteger(index)||typeof card.instanceId!=="string"||!card.instanceId||c.hand.filter(item=>item?.instanceId===card.instanceId).length!==1)return false;
  if(!Number.isSafeInteger(b.cardChoiceSerial)||b.cardChoiceSerial<0||b.cardChoiceSerial>=Number.MAX_SAFE_INTEGER-1)b.cardChoiceSerial=0;
  const serial=++b.cardChoiceSerial,encounterKey=cardChoiceEncounter(c,b);
  b.pendingCardChoice={version:1,phase:"open",serial,token:JSON.stringify([encounterKey,serial,card.instanceId]),characterId:String(c.id),encounterKey,round:Number(b.round||1),cardsPlayedThisTurn:Number(b.cardsPlayedThisTurn)||0,handIndex:index,instanceId:card.instanceId,cardId:card.id,targetIndex:b.targetIndex,modes:options.map(option=>option.id),interruptFingerprint:options.find(option=>option.id==="interrupt")?.reaction?.fingerprint||null};
  stopAutoReplay();save();
  if(diagnosticLocalSaveFailed&&!trainingSession&&!towerFloorSession?.challengeOriginalEngine&&!window.__TB_BALANCE_TEST_MODE){delete b.pendingCardChoice;notify("Выбор карты не сохранён · попробуй снова");return false;}
  syncCardChoiceDialog();return true;
 }
 function acceptCardChoice(token,modeId,hapticTicket=null){
  const c=live(),b=battle,record=b?.pendingCardChoice;
  if(!record||record.phase!=="open"||record.token!==token||b.paused||b.isCardAnimating||!validPendingCardChoice(c,b,record,modeId))return false;
  const target=b.enemies.find(e=>e.index===record.targetIndex&&e.alive&&e.hp>0),plan=previewCardOutcome(c.hand[record.handIndex],target,null,false,modeId);
  if(!plan||plan.lock||plan.deadFromCost){notify(plan?.lock||"Этот эффект недоступен");return false;}
  const accepted={...record,phase:"accepted",acceptedMode:modeId};b.pendingCardChoice=accepted;save();
  if(diagnosticLocalSaveFailed&&!trainingSession&&!towerFloorSession?.challengeOriginalEngine&&!window.__TB_BALANCE_TEST_MODE){b.pendingCardChoice=record;notify("Выбор карты не сохранён · попробуй снова");return false;}
  clearCardChoiceDialog();if(playCard(record.handIndex,hapticTicket,modeId,accepted))return true;
  if(battle===b&&b.pendingCardChoice?.token===token){b.pendingCardChoice=record;save();syncCardChoiceDialog();}return false;
 }
  function playCard(cardIndex){
  const hapticTicket=arguments[1]||null,expectedChoice=arguments[3]||null,objectId=arguments[4]||null;let modeId=arguments[2];
  if(!battle||battle.actor?.type!=="player"||battle.busy||battle.paused||battle.isCardAnimating||battle.enemyQueueState)return false;
  const scheduledBattle=battle,c=live(),index=Number(cardIndex),original=objectId?arenaObjectCard():c?.hand?.[index],scheduledTargetIndex=battle.targetIndex,target=battle.enemies.find(e=>e.index===scheduledTargetIndex&&e.alive&&e.hp>0);
  if(!Number.isInteger(index)||!original)return false;
  const objectPlan=objectId?previewArenaObject(c):null;if(objectId&&(!objectPlan||objectPlan.id!==objectId||objectPlan.lock))return false;
  if(battle.pendingCardChoice&&(!expectedChoice||battle.pendingCardChoice.token!==expectedChoice.token||battle.pendingCardChoice.phase!=="accepted"))return false;
  const options=objectId?[]:cardChoiceOptions(original,c,target,battle);
  if(modeId===undefined&&options.length>1&&typeof original.instanceId==="string"&&original.instanceId&&c.hand.filter(item=>item?.instanceId===original.instanceId).length===1){
   if(!options.some(option=>{const plan=previewCardOutcome(original,target,null,false,option.id);return plan&&!plan.lock&&!plan.deadFromCost;}))return false;
   return openCardChoice(index,original,options);
  }
  modeId=modeId??"default";
  const hc=objectId?original:cardChoiceView(original,c,target,battle,modeId),outcome=objectId?objectPlan:hc&&previewCardOutcome(original,target,null,false,modeId);
  if(!hc||!outcome||outcome.lock||(outcome.deadFromCost&&(options.length>1||expectedChoice))){notify(outcome?.lock||"Карта недоступна");return false;}
  if(expectedChoice&&!validPendingCardChoice(c,battle,expectedChoice,modeId))return false;
  const scheduledInterruptFingerprint=modeId==="interrupt"?hc.reaction?.fingerprint:null;
  const cardNode=objectId?null:root.querySelector('[data-card-play="'+index+'"]');
  let cardVisualReceipt=null;try{const fx=cardEffects(hc),support=!isAttackCard(hc,fx)&&!fx.poison&&!fx.bleed&&!fx.burn;cardVisualReceipt=window.TowerboundVisual210Cards?.capture(cardNode,c.classId,scheduledTargetIndex,support);}catch(_){}
  
  scheduledBattle.isCardAnimating=true;if(cardNode)cardNode.classList.add("tb-card-flyout");
  // The card fly-out is a pending selection cue, not a confirmed actor cast.
  // The delayed resolver can reject a changed hand/target or roll back; actual
  // spell trails are emitted below only when its played-card receipt advances.
  const delay=scheduledBattle.fastBattle?100:220;
  clearTimeout(pendingCardTimer);
  const action=()=>{
   if(!battle||battle!==scheduledBattle)return;
   let savepoint=null,battleBefore=null,summaryBefore=null,screenBefore=screen,stageBefore=selectedStage,routeBefore=routeChoice;
   try{
    // Persist a recovery point, then snapshot only the live battle instead of cloning the full RPG state.
    if(trainingSession||towerFloorSession?.challengeOriginalEngine){savepoint=JSON.stringify(engine.state);}else{save();savepoint=objectId?JSON.stringify(engine.state):localStorage.getItem("tb-rpg-v2");}
    battleBefore=JSON.parse(JSON.stringify(battle));
    summaryBefore=postBattleSummary?JSON.parse(JSON.stringify(postBattleSummary)):null;
    const hapticBefore=Number(scheduledBattle.cardsPlayedThisTurn)||0;
    if(objectId?(live()?.id!==c.id||currentArenaObject()?.id!==objectId):live()?.hand?.[index]!==original||battle.targetIndex!==scheduledTargetIndex){if(expectedChoice)delete battle.pendingCardChoice;notify("Карта или цель изменилась");return;}
    if(modeId==="interrupt"&&cardInterruptOption(original,live(),battle.enemies.find(e=>e.index===scheduledTargetIndex),battle)?.reaction?.fingerprint!==scheduledInterruptFingerprint){if(expectedChoice)delete battle.pendingCardChoice;notify("Намерение изменилось · карта осталась в руке");return;}
    try{window.TowerboundVisual210CombatCinema?.reset();}catch(_){}
    if(objectId)resolveCardPlay(index,"default",null,objectId);else if(modeId==="default"&&!expectedChoice)resolveCardPlay(cardIndex);else resolveCardPlay(index,modeId,expectedChoice);
    try{
     if((Number(scheduledBattle.cardsPlayedThisTurn)||0)>hapticBefore&&battle===scheduledBattle){
      const effects=cardEffects(hc),support=!isAttackCard(hc,effects)&&!effects.poison&&!effects.bleed&&!effects.burn;
      // A finishing hit already has dedicated impact/defeat feedback. Never
      // aim a cast at the next enemy that replaced the accepted target.
      const currentTarget=scheduledBattle.enemies.find(e=>e.index===scheduledTargetIndex&&e.alive&&e.hp>0);
      if(support||currentTarget)window.TowerboundArena?.cast(combatActorElement(currentTarget||scheduledBattle.enemy),c.classId,cardVisualElement(hc,effects),scheduledBattle.fastBattle,support);
     }
    }catch(error){console.warn("Skipped accepted cast animation",error)}
    try{if(!objectId&&(Number(scheduledBattle.cardsPlayedThisTurn)||0)>hapticBefore)window.TowerboundVisual210CombatCinema?.commit();}catch(_){}
    if(expectedChoice&&battle?.pendingCardChoice?.token===expectedChoice.token)delete battle.pendingCardChoice;
    if(window.TowerboundHaptics&&(Number(scheduledBattle.cardsPlayedThisTurn)||0)>hapticBefore)tactileFeedback("card",hapticTicket);
    try{if(!objectId&&(Number(scheduledBattle.cardsPlayedThisTurn)||0)>hapticBefore){const pile=c.exhaustPile?.includes(original)?"exhaust":c.discard?.includes(original)?"discard":null;window.TowerboundVisual210Cards?.accepted(cardVisualReceipt,pile);}}catch(_){}
   }catch(error){
    if(savepoint&&battleBefore){
     const restoredState=JSON.parse(savepoint);
     for(const key of Object.keys(engine.state))delete engine.state[key];
     Object.assign(engine.state,restoredState);
     battle=battleBefore;battle.enemies=Array.isArray(battle.enemies)?battle.enemies:[];
     battle.enemy=battle.enemies.find(enemy=>Number(enemy.index)===Number(battle.targetIndex))||battle.enemy;
     if(battle.enemy){battle.enemyHp=battle.enemy.hp;battle.enemyMax=battle.enemy.maxHp;battle.shield=battle.enemy.shield||0;}
     postBattleSummary=summaryBefore;screen=screenBefore;selectedStage=stageBefore;routeChoice=routeBefore;
    }else{
     battle.isCardAnimating=false;battle.busy=false;battle.actor={type:"player",id:"player",name:live()?.name||"Игрок"};
    }
    if(expectedChoice&&battle?.pendingCardChoice?.token===expectedChoice.token)delete battle.pendingCardChoice;
    recoverBattleControl(error,"Не удалось разыграть карту · управление восстановлено",false);
   }finally{
    if(battle){battle.isCardAnimating=false;save();try{render();}catch(renderError){window.TowerboundErrorJournal?.record('UI_RENDER_FAILED',{screen,error:renderError});console.error('Card action completed but battle render failed');notify('Действие завершено, но интерфейс не обновился · UI_RENDER_FAILED');}if((Number(battle.cardsPlayedThisTurn)||0)>=20)endPlayerTurn();}
   }
  };
  pendingCardAction=action;
  pendingCardTimer=setTimeout(()=>{if(pendingCardAction===action)flushPendingCardAction();},delay);
  return true;
 }
 function triggerAncientRelicProc(trigger){
  const c=live();
  if(!c||!battle||!["critical","magic","block"].includes(String(trigger)))return false;
  // Current relic passives are applied at stage creation or directly in card math.
  // No active RELICS_DATABASE entry declares an event-only effect for these hooks.
  return false;
 }
 function resolveCardPlay(cardIndex){
  const modeId=arguments[1]??"default",expectedChoice=arguments[2]||null,objectId=arguments[3]||null;
  if(objectId)return resolveArenaObject(objectId);
  if(!battle||battle.actor?.type!=="player"||battle.busy||battle.paused||battle.enemyQueueState)return;
  if(battle.pendingCardChoice&&(!expectedChoice||battle.pendingCardChoice.token!==expectedChoice.token||battle.pendingCardChoice.phase!=="accepted"))return;
  if(modeId==="interrupt"){const hero=live(),current=hero?.hand?.[Number(cardIndex)],selected=battle.enemies.find(enemy=>enemy.index===battle.targetIndex&&enemy.alive&&enemy.hp>0);if(!cardInterruptOption(current,hero,selected,battle)||expectedChoice&&!validPendingCardChoice(hero,battle,expectedChoice,modeId)){notify("Намерение изменилось · карта осталась в руке");return;}}
  if((Number(battle.cardsPlayedThisTurn)||0)>=20){notify("Лимит 20 карт за ход достигнут · ход завершён");endPlayerTurn();return;}
  const c=live();ensureCardDeck(c);const index=Number(cardIndex),originalCard=c.hand[index];
  if(!Number.isInteger(index)||!originalCard){notify("Карта больше не в руке");return;}
  const target=(battle.enemies||[]).find(enemy=>enemy.index===battle.targetIndex&&enemy.alive&&enemy.hp>0);
  const card=modeId==="default"?originalCard:cardChoiceView(originalCard,c,target,battle,modeId);
  if(!card){notify("Этот эффект больше недоступен");return;}
  if(expectedChoice&&!validPendingCardChoice(c,battle,expectedChoice,modeId)){notify("Выбор устарел · выбери карту заново");return;}
  if(expectedChoice||modeId!=="default"){const outcome=previewCardOutcome(originalCard,target,null,false,modeId);if(!outcome||outcome.lock||outcome.deadFromCost){notify(outcome?.lock||"Этот эффект недоступен");return;}}
  const treeCache=rebuildTreeCache(c);
  const effects=prepareCardBaseEffects(card,c,treeCache);const {freeTotem,freeDuelistSkill,isXCost,cost,xEnergy,useArcaneDiscount}=tacticalPrice(card,c,battle);
  if(effects.unplayable||((card.type==="curse"||card.type==="status")&&card.id!=="status_slime")){notify("Эту карту нельзя разыграть");return;}
  if(!battle.guildRaid&&!freeTotem&&c.currentEnergy<cost){notify("Недостаточно энергии");return;}
  const isDuelistFinisher=c.classId==="duelist"&&!!(card.finisher||effects.finisher||(Array.isArray(card.tags)&&card.tags.includes("finisher")));if(isDuelistFinisher&&Number(c.charges)<3){notify("Для Смертельного выпада нужно 3 заряда");return;}
  const synergyLabel=applySpecializationCardSynergy(c,card,effects,target);if(synergyLabel)logCombatEvent("СИНЕРГИЯ · "+synergyLabel,"#e8c77e");
  const combo=evaluateCardCombo(c,card,effects,target),comboScale=1+(Number(combo?.damageBonus)||0),playedKind=cardKind(card);
  addTalentStatusEffects(card,effects,treeCache);const baseDamage=Number(effects.damage)||0,allDamage=Number(effects.damageAll)||0,dynamicCardDamage=cardDynamicDamage(c,effects,target,battle);
  if((baseDamage>0||allDamage>0||Number(effects.damagePerEnergy)>0||Number(effects.damagePerPoison)>0||Number(effects.damagePerBleed)>0||Number(effects.damageMissingHp)>0)&&!target){notify("Нет доступной цели");return;}
  if(expectedChoice)delete battle.pendingCardChoice;
  if(modeId!=="default"){const mode=cardChoiceOptions(originalCard,c,target,battle).find(option=>option.id===modeId);if(mode)logCombatEvent(card.name+" · "+mode.label,"#e8c77e");}
  const resourceBefore=classResourceSpec(c,battle);if(useArcaneDiscount){battle.arcaneHuntDiscount=0;logCombatEvent("АРКАННАЯ ОХОТА · −1 энергия","#e8c77e");}
  if(freeTotem){c.totem=Math.max(0,Number(c.totem)-3);battle.shamanFreeMode=false;}else if(!battle.guildRaid)c.currentEnergy-=cost;if(freeDuelistSkill)battle.duelistFreeSkill=false;if(!battle.guildRaid&&!freeTotem&&(Number(battle.nextCardCostReductionCards)||0)>0){battle.nextCardCostReductionCards--;if(battle.nextCardCostReductionCards<=0)battle.nextCardCostReduction=0;}battle.cardsPlayedThisTurn=(Number(battle.cardsPlayedThisTurn)||0)+1;if(battle.objectiveStats)battle.objectiveStats.cardsPlayed=(Number(battle.objectiveStats.cardsPlayed)||0)+1;if(battle.guildRaid&&guildRaid)guildRaid.cards.push(String(card.id||card.instanceId||"card"));c.hand.splice(index,1);
   if(!battle.guildRaid&&c.run.dailyChallengeActive&&c.run.dailyChallengeModifier==="blood"){damagePlayerHp(c,2);if(c.run.playerHp<=0){endFromDamage();return;}}if(card.exhaust||card.upgradedExhaust)c.exhaustPile.push(originalCard);else c.discard.push(originalCard);
  if(isAttackCard(card,effects)||effects.poison||effects.bleed||effects.burn)queueLunge("player","right",card.id?.endsWith("_x_bigaoe")&&card.rarity==="epic"&&card.exhaust?"ultimate":card.finisher||effects.finisher||(Array.isArray(card.tags)&&card.tags.includes("finisher"))?"finisher":"normal");
  battle.actionDamageLedger={};battle.actionIsSkill=true;battle.actionIsPrimaryHit=true;
  battle.turnCards=[...(battle.turnCards||[]),playedKind];
  if(combo?.list.length){battle.comboUsed=battle.comboUsed||{};for(const id of combo.once)battle.comboUsed[id]=true;const text="КОМБО · "+window.TowerboundCombos.label(combo);notify("⚡ "+text);logCombatEvent(text,"#ffd27a");}
  const stats=engine.getCombatStats(c);
  const attackCard=isAttackCard(card,effects),magicCard=isMagicCard(card,effects),finisher=!!(card.finisher||effects.finisher||(Array.isArray(card.tags)&&card.tags.includes("finisher"))),element=cardElement(card,effects),magicChargeSpent=c.classId==="elemental"&&magicCard&&Number(c.magicCharge)>0;
  const hitContext=cardHitContext(c,card,effects,stats,battle);
  if(c.classId==="bishop"&&attackCard)c.faith=0;
  if(c.classId==="assassin"&&attackCard&&Number(c.combo)>0)c.combo=0;
  if(c.classId==="duelist"&&attackCard&&finisher&&Number(c.charges)>=3)c.charges=Math.max(0,Number(c.charges)-3);
  if(magicChargeSpent)c.magicCharge=0;
  const armorRefine=(c.gear||[]).filter(item=>item&&["chest","head","legs","hands",1,2,3,4].includes(item.slot)).reduce((sum,item)=>sum+Math.max(0,Number(item.refine)||0),0);
  const treeCritBleed=Number(treeCache.critCausesBleed)||0;let cardCritical=false;const rawFor=base=>{const guaranteedCrit=attackCard&&!!battle.nextHitGuaranteedCrit,critical=attackCard&&(guaranteedCrit||gameRandom()<cardCritChance(stats,treeCache));if(guaranteedCrit)battle.nextHitGuaranteedCrit=false;if(critical){cardCritical=true;battle.animCrit=true;if(treeCritBleed>0&&target)trackStatusValue(target,"bleed",Math.max(0,Number(target.bleed)||0)+treeCritBleed,"Талант: критический удар · "+cardStatusSource(card));}const result=rawCardHit(base,hitContext,battle,critical);if(attackCard&&Number(battle.nextHitDamageMultiplier)>1)battle.nextHitDamageMultiplier=1;if(magicCard&&Number(battle.nextSkillDamageMultiplier)>1)battle.nextSkillDamageMultiplier=1;return result;},damageType=effects.damageType||card.damageType||"physical";
  let killed=false,cardDamageDealt=0,cardHitConnected=false;const calculatedDamage=getCardDamageWithTalents(card,c,xEnergy,effects),singleDamage=(baseDamage>0||Number(effects.damagePerEnergy)>0||dynamicCardDamage>0)?calculatedDamage+dynamicCardDamage:0,areaDamage=allDamage>0?calculatedDamage:0;
  if(singleDamage>0&&target){const hit=applyTargetDamage(target,rawFor(singleDamage)*comboScale*cardRuleScale(c,target),damageType,{ignoreArmor:!!effects.ignoreArmor,fx:cardFxStyle(damageType,effects),visualType:typeof cardVisualElement==="function"?cardVisualElement(card,effects):damageType});if(!battle)return;cardDamageDealt+=Math.max(0,Number(hit.dealt)||0);cardHitConnected=cardHitConnected||hit.dealt>0||hit.absorbed>0;logCombatEvent("Вы сыграли «"+card.name+"» · "+hit.dealt+" урона","#e9d5a5");killed=killed||!!hit.killed;battle.actionIsPrimaryHit=false;battle.attacksThisFight=(battle.attacksThisFight||0)+1;engine.logCombatEvent(c.id,"Карта: "+card.name);}
  if(areaDamage>0){const targets=(battle.enemies||[]).filter(enemy=>enemy.alive&&enemy.hp>0);for(const enemy of targets){if(c.run.playerHp<=0)break;const hit=applyTargetDamage(enemy,rawFor(areaDamage)*(enemy===target?comboScale:1),damageType,{ignoreArmor:!!effects.ignoreArmor,fx:cardFxStyle(damageType,effects),visualType:typeof cardVisualElement==="function"?cardVisualElement(card,effects):damageType});if(!battle)return;cardDamageDealt+=Math.max(0,Number(hit.dealt)||0);cardHitConnected=cardHitConnected||hit.dealt>0||hit.absorbed>0;killed=killed||!!hit.killed;}const defeatedByArea=unrecordedDefeatedEnemies(c);if(defeatedByArea.length)killed=true;/* finishCurrentEnemy processes every dead enemy in its own queue loop below. */battle.actionIsPrimaryHit=false;battle.attacksThisFight=(battle.attacksThisFight||0)+targets.length;}if(cardCritical){triggerAncientRelicProc("critical");if(c.classId==="assassin"){battle.nextHitDamageMultiplier=Number(balance.procs.assassin.value)||1.5;notify(balance.procs.assassin.name+" · следующий удар усилен");}}if(magicCard&&(singleDamage>0||areaDamage>0))triggerAncientRelicProc("magic");
  if(Number(effects.hits)>1&&singleDamage>0&&target)for(let n=1;n<Number(effects.hits)&&c.run.playerHp>0;n++){const hit=applyTargetDamage(target,rawFor(singleDamage)*comboScale*cardRuleScale(c,target),damageType,{ignoreArmor:!!effects.ignoreArmor,fx:cardFxStyle(damageType,effects),visualType:typeof cardVisualElement==="function"?cardVisualElement(card,effects):damageType});if(!battle)return;cardDamageDealt+=Math.max(0,Number(hit.dealt)||0);cardHitConnected=cardHitConnected||hit.dealt>0||hit.absorbed>0;killed=killed||!!hit.killed;}
  if(c.run.playerHp<=0){endFromDamage();return;}
  try{window.TowerboundVisual210CombatCinema?.capture(card,cardDamageDealt,battle.fastBattle||settings().disable_particles);}catch(_){}
  if(singleDamage>0||areaDamage>0){if(battle.firstAttackDouble&&cardHitConnected){battle.firstAttackDouble=false;if(c.run.stage)c.run.stage.relicFirstAttackConsumed=true;}battle.nextAttackDamageBonus=0;}const leechRate=Math.min(.03,Math.max(0,Number(treeCache.lifestealPercent)||0));if(cardDamageDealt>0&&leechRate>0){const beforeLeech=c.run.playerHp,leech=Math.max(0,Math.round(cardDamageDealt*leechRate));c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+leech);const gained=c.run.playerHp-beforeLeech;if(gained>0){showFloatingText("player","+"+gained+" ПОГЛОЩЕНИЕ","#70dca0");pulseCombatActor("player","heal");visualStatusPulse("heal",gained);logCombatEvent("ВАМПИРИЗМ · восстановлено "+gained+" здоровья","#70dca0");}}
  battle.actionIsSkill=false;battle.actionIsPrimaryHit=false;if(c.run.playerHp<=0){endFromDamage();return;}
  if(Number(effects.strength)){battle.strength=Math.max(0,(Number(battle.strength)||0)+Number(effects.strength));showFloatingText("player","СИЛА +"+Number(effects.strength),"#ff9b5c");logCombatEvent("Сила: +"+Number(effects.strength)+" к урону до конца боя","#ff9b5c");}
  if(Number(effects.dexterity)){battle.dexterity=(Number(battle.dexterity)||0)+Number(effects.dexterity);showFloatingText("player","ЛОВКОСТЬ +"+Number(effects.dexterity),"#78c9ff");logCombatEvent("Ловкость: +"+Number(effects.dexterity)+" к броне до конца боя","#78c9ff");}
  if(Number(combo?.blockCost)>0){const spent=Math.min(Number(battle.cardBlock)||0,combo.blockCost);battle.cardBlock=window.TowerboundCombos.spendBlock(battle.cardBlock,combo);logCombatEvent("МАСТЕРСТВО · −"+spent+" текущей брони","#ebc784");}
  if(Number(effects.block)>0){const block=previewArmor(c,effects,stats,armorRefine);if(block>0&&typeof playSfx==="function")playSfx("block");battle.cardBlock=(battle.cardBlock||0)+block;showFloatingText("player","ЩИТ +"+block,"#78c9ff");pulseCombatActor("player","armor");visualStatusPulse("blessing",block,card);triggerAncientRelicProc("block");}
  if(Number(combo?.blockBonus)>0){const bonus=Math.round(combo.blockBonus*(1+Math.max(0,Number(stats.defense)||0)/100));battle.cardBlock=(Number(battle.cardBlock)||0)+bonus;showFloatingText("player","КОМБО ЩИТ +"+bonus,"#78c9ff");}
  if(combo?.consume.length&&target)for(const key of combo.consume)target[key]=0;
  if(Number(effects.heal)>0||Number(effects.healPerBleed)>0||(Number(treeCache.bleedHealPerStack)||0)>0){const before=c.run.playerHp,bleedStacks=target?Math.max(0,Number(target.bleed)||0):0,healing=engine.cardHealAmount(c,Math.max(0,Number(effects.heal)||0)+bleedStacks*(Math.max(0,Number(effects.healPerBleed)||0)+(Number(treeCache.bleedHealPerStack)||0)))*(1+(Number(treeCache.healPercent)||0));c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+Math.max(1,Math.round(healing)));const overheal=combo?.overhealToBlock?Math.max(0,Math.round(before+healing-engine.maxHp(c))):0;if(overheal>0)battle.cardBlock=(Number(battle.cardBlock)||0)+overheal;if(c.run.playerHp>before){visualStatusPulse("heal",c.run.playerHp-before);if(typeof playSfx==="function")playSfx("heal");}showFloatingText("player","+"+(c.run.playerHp-before),"#58e38b");pulseCombatActor("player","heal");if(c.classId==="bishop")c.faith=Math.min(5,(Number(c.faith)||0)+1);if(c.classId==="shaman"){battle.shamanBuffCount=(Number(battle.shamanBuffCount)||0)+1;const proc=balance.procs.shaman;if(battle.shamanBuffCount>=Number(proc.buffs_required||3)){battle.shamanBuffCount=0;battle.poisonStacks=0;battle.playerBleed=0;battle.playerWeakTurns=0;notify(proc.name+" · отрицательные эффекты сняты");}}}
  if(attackCard){if(c.classId==="assassin"){battle.assassinAttacksThisTurn=(battle.assassinAttacksThisTurn||0)+1;if(battle.assassinAttacksThisTurn>=3){c.combo=Math.min(3,(Number(c.combo)||0)+1);battle.assassinAttacksThisTurn=0;}}if(c.classId==="duelist"){c.charges=Math.min(5,(Number(c.charges)||0)+1);battle.duelistAttackCount=(Number(battle.duelistAttackCount)||0)+1;const proc=balance.procs.duelist;if(battle.duelistAttackCount>=Number(proc.attacks_required||3)){battle.duelistAttackCount=0;battle.duelistFreeSkill=true;notify(proc.name+" · следующий навык бесплатный");}}if(c.classId==="dragonkin"){battle.dragonkinAttackCount=(Number(battle.dragonkinAttackCount)||0)+1;const proc=balance.procs.dragonkin;if(battle.dragonkinAttackCount>=Number(proc.attacks_required||5)){battle.dragonkinAttackCount=0;battle.nextDamageShield=(Number(battle.nextDamageShield)||0)+Math.max(1,Math.round(engine.maxHp(c)*Number(proc.value||.1)));notify(proc.name+" · щит готов");}}}
  if(c.classId==="dragonkin"&&element&&element!==String(c.element||"fire")){c.element=element;battle.cardBlock=(Number(battle.cardBlock)||0)+5;showFloatingText("player","СТИХИЯ · ЩИТ +5","#78c9ff");}
  if(c.classId==="elemental"&&magicCard){if(!magicChargeSpent)c.magicCharge=Math.min(10,(Number(c.magicCharge)||0)+1);if(element){battle.elementalElements=Array.isArray(battle.elementalElements)?battle.elementalElements:[];if(!battle.elementalElements.includes(element))battle.elementalElements.push(element);const proc=balance.procs.elemental;if(battle.elementalElements.length>=2){battle.nextSkillDamageMultiplier=Number(proc.value)||1.3;battle.elementalElements=[];notify(proc.name+" · следующая техника усилена");}}}
  classResourceCardGain(c,battle,effects,{cost,attackCard,magicCard,freeTotem,useArcaneDiscount,faithAlreadyGained:Number(treeCache.bleedHealPerStack)>0});const resourceAfter=classResourceSpec(c,battle);if(resourceBefore&&resourceAfter&&resourceBefore.value!==resourceAfter.value)logCombatEvent("РЕСУРС · "+resourceAfter.label+" "+resourceBefore.text+" → "+resourceAfter.text,"#e8c77e");
  const statusPayload={...(effects.statuses||{})};for(const key of ["poison","bleed","burn","weak","vulnerable"])if(Number(effects[key])>0)statusPayload[key]=(Number(statusPayload[key])||0)+Number(effects[key]);
  if(Number(effects.stun)>0&&target&&target.alive&&target.hp>0){const previousStun=target.stunned;target.stunned=true;showFloatingText(target,card.reaction?.active?"ПРЕРВАНО":"ПАР · ОГЛУШЕНИЕ","#9bd4ff");recordStatusChange(target,"stunned",previousStun,cardStatusSource(card));logCombatEvent(card.reaction?.active?"ПРЕРЫВАНИЕ · "+card.reaction.label:"Земля · противник оглушён","#9bd4ff");}
  if(Number(effects.conditionalBleed)>0&&target&&Number(target.poison)>0)statusPayload.bleed=(Number(statusPayload.bleed)||0)+Number(effects.conditionalBleed);
  const statusTargets=allDamage>0?(battle.enemies||[]).filter(enemy=>enemy.alive&&enemy.hp>0):target?[target]:[];let applied=false;
  for(const enemy of statusTargets)for(const key of ["poison","bleed","burn","weak","vulnerable"]){const rawStacks=Math.max(0,Number(statusPayload[key])||0),wholeStacks=Math.floor(rawStacks),fractionalStackChance=rawStacks-wholeStacks,stacks=wholeStacks+(fractionalStackChance>0&&gameRandom()<fractionalStackChance?1:0);if(stacks){const previousStatus=enemy[key];enemy[key]=Math.max(0,Number(enemy[key])||0)+stacks;recordStatusChange(enemy,key,previousStatus,cardStatusSource(card));if(typeof playSfx==="function"&&["poison","bleed","burn"].includes(key))playSfx(key==="burn"?"fire":key);applied=true;}}
   if(c.run.dailyChallengeActive&&c.run.dailyChallengeModifier==="fire")for(const enemy of statusTargets)trackStatusValue(enemy,"burn",Math.max(0,Number(enemy.burn)||0)+1,"Модификатор дня: огонь");
  if(combo?.list.length)applyComboAftermath(c,combo,target);afterCardRules(c,target);
  if(battle&&!battle.guildRaid)planEnemyIntents();
  if(Number(effects.playerWeak)>0)trackStatusValue(battle,"playerWeakTurns",Math.max(Number(battle.playerWeakTurns)||0,2),cardStatusSource(card));
  if(Number(effects.fury)>0){battle.playerDamageBuffTurns=Math.max(Number(battle.playerDamageBuffTurns)||0,2);battle.playerDamageBuff=Math.max(Number(battle.playerDamageBuff)||0,Number(effects.fury)*.1);}
  if(Number(effects.spellPower)>0)battle.cardSpellPower=Math.max(0,Number(battle.cardSpellPower)||0)+Number(effects.spellPower);
  if(Number(effects.nextAttackDamage)>0)battle.nextAttackDamageBonus=Math.max(0,Number(battle.nextAttackDamageBonus)||0)+Number(effects.nextAttackDamage);
  if(Number(effects.energy)>0)gainEnergy(c,Number(effects.energy));if(Number(effects.nextCardCostReduction)>0){battle.nextCardCostReduction=Math.max(0,Number(battle.nextCardCostReduction)||0)+Number(effects.nextCardCostReduction);battle.nextCardCostReductionCards=Math.max(1,Math.floor(Number(effects.nextCardsCostReduction)||1));}
  if(Number(effects.draw)>0){const drawAmount=Math.max(0,Number(effects.draw)||0),wholeDraws=Math.floor(drawAmount),fractionalDrawChance=drawAmount-wholeDraws;drawCards(wholeDraws+(fractionalDrawChance>0&&gameRandom()<fractionalDrawChance?1:0));}
  applyBattleCardMods(c,originalCard,effects);
  const generators=Array.isArray(card.generateCards)?card.generateCards:(card.generate?[{id:card.generate,count:1}]:[]);for(const spec of generators){const amount=Math.max(0,Math.floor(Number(spec?.count)||0));for(let n=0;n<amount;n++){const generated=createCardInstance(spec.id);if(!generated)continue;generated.battleGenerated=true;if(c.run.stage?.autoReplay)generated.autoTemporary=true;if(c.hand.length<10)c.hand.push(generated);else c.discard.push(generated);}}
  if(battle)battle.actionDamageLedger={}; // Next preview starts a fresh action.
  if(killed&&battle){if(battle.guildRaid){finishGuildRaid();return;}finishCurrentEnemy();if(!battle)return;}
  if(Number(originalCard.magicNumberIncrement)>0)originalCard.magicNumber=Math.max(0,Number(originalCard.magicNumber)||0)+Number(originalCard.magicNumberIncrement);if(battle?.guildRaid&&Number(battle.cardsPlayedThisTurn)>=3)finishGuildRaid();
 }

 function playerAction(skillId,slotIndex){
  if(battle?.pendingCardChoice)return;
  const c=live();if(!battle||!c||battle.actor?.type!=="player"||battle.busy||battle.paused||battle.playerSkillUsed)return false;
  const skill=resolveSkill(c,skillId);if(!skill||c.level<skill.unlock_level){notify("Навык ещё не изучен");return false;}
  const stats=getSkillStats(c,skill),cooldowns=battle.skillCooldowns||(battle.skillCooldowns={}),cooldown=Math.max(0,Number(skill.cooldown_turns??balance.skill_effects[skill.effect_template]?.cooldown_turns)||0);
  if((cooldowns[skill.id]||0)>0){notify("Навык перезаряжается · "+cooldowns[skill.id]+" х.");return false;}
  if(Number(c.resource)<stats.cost){notify("Недостаточно ресурса");return false;}
  const effect=balance.skill_effects[skill.effect_template]||{},type=effect.type||"strike",targets=(battle.enemies||[]).filter(enemy=>enemy.alive&&enemy.hp>0),target=targets.find(enemy=>enemy.index===battle.targetIndex)||targets[0];
  if(!target){finishCurrentEnemy();return false;}
  c.resource=Math.max(0,Number(c.resource)-stats.cost);battle.playerSkillUsed=true;battle.busy=true;cooldowns[skill.id]=cooldown;
  const power=Math.max(.1,Number(skill.damage_multiplier)||1)*stats.powerMultiplier,base=Math.max(1,Number(engine.getCombatStats(c).attack||engine.getCombatStats(c).dps)||1);
  let dealt=0;const previousSkillStun=target.stunned,previousSkillWeak=target.weak;
  if(type==="heal"||type==="hot"){const heal=Math.max(1,Math.round(engine.maxHp(c)*Number(effect.heal_multiplier||.2)));const before=c.run.playerHp;c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+heal);dealt= c.run.playerHp-before;visualStatusPulse("heal",dealt);logCombatEvent(skill.name+" · лечение +"+dealt,"#76d7a0");}
  else if(type==="shield"){const shield=Math.max(1,Math.round(engine.maxHp(c)*Number(effect.shield_fraction||.2)));battle.cardBlock=(Number(battle.cardBlock)||0)+shield;logCombatEvent(skill.name+" · щит "+shield,"#8acfff");}
  else if(type==="buff"){battle.nextAttackDamageBonus=Math.max(Number(battle.nextAttackDamageBonus)||0,Math.max(1,Math.round(base*(Number(effect.power_multiplier)||.2))));battle.playerDamageBuffTurns=Math.max(1,Number(effect.duration)||1);logCombatEvent(skill.name+" · усиление атаки","#d8b8ff");}
  else if(type==="control"){target.stunned=Math.max(0,Number(effect.stun_duration)||1)>0;recordStatusChange(target,"stunned",previousSkillStun,"Навык «"+skill.name+"»");target.weak=Math.max(Number(target.weak)||0,Number(effect.duration)||1);recordStatusChange(target,"weak",previousSkillWeak,"Навык «"+skill.name+"»");target.slowTurns=Math.max(Number(target.slowTurns)||0,Number(effect.duration)||1);showFloatingText(target,"ПАР · ОГЛУШЕНИЕ","#9bd4ff");logCombatEvent(skill.name+" · противник оглушён и ослаблен","#9bd4ff");}
  else if(type==="debuff"){trackStatusValue(target,"weak",Math.max(Number(target.weak)||0,Number(effect.duration)||1),"Навык «"+skill.name+"»");target.slowTurns=Math.max(Number(target.slowTurns)||0,Number(effect.duration)||1);logCombatEvent(skill.name+" · противник ослаблен","#9bd4ff");}
  else if(type==="dot"){const dotDamage=Math.max(1,Math.round(base*power)),ticks=Math.max(1,Math.floor(Number(effect.ticks)||3));battle.dots=Array.isArray(battle.dots)?battle.dots:[];const existing=battle.dots.find(dot=>Number(dot.targetIndex)===Number(target.index));if(existing){existing.damage=Math.max(Number(existing.damage)||0,dotDamage);existing.ticks=Math.max(Number(existing.ticks)||0,ticks);}else battle.dots.push({targetIndex:Number(target.index),damage:dotDamage,ticks});battle.dot=battle.dots[0]||null;showFloatingText(target,"ЯД · "+ticks+" ХОДА","#9bd4ff");logCombatEvent(skill.name+" · периодический урон "+dotDamage+" × "+ticks,"#9bd4ff");}
  else{
   const selected=type==="aoe"||type==="dot"&&effect.area?targets:[target];
   for(const enemy of selected){if(c.run.playerHp<=0)break;const threshold=Number(effect.execute_threshold)||0,execute=threshold>0&&enemy.hp/enemy.maxHp<=threshold,raw=Math.max(1,Math.round(base*power*(execute?Number(effect.execute_multiplier)||1.5:1)));const result=applyTargetDamage(enemy,raw,effect.damage_type||skill.damage_type||"physical");dealt+=result.dealt;if(type==="dot"){if(effect.status==="poison")trackStatusValue(enemy,"poison",(Number(enemy.poison)||0)+Math.max(1,Number(effect.stacks)||1),"Навык «"+skill.name+"»");else trackStatusValue(enemy,"bleed",(Number(enemy.bleed)||0)+Math.max(1,Number(effect.stacks)||1),"Навык «"+skill.name+"»");}}
   logCombatEvent(skill.name+" · нанесено "+dealt+" урона","#f1c47d");
  }
  if(!battle)return true;if(c.run.playerHp<=0){endFromDamage();return true;}processCombo(slotIndex);battle.busy=false;
  if((battle.enemies||[]).some(enemy=>enemy.hp<=0&&enemy.alive)){finishCurrentEnemy();if(!battle)return true;}
  save();render();return true;
 }
 function basicAttack(){
  if(battle?.pendingCardChoice)return;
  const c=live();if(!battle||!c||battle.actor?.type!=="player"||battle.busy||battle.paused||battle.playerSkillUsed)return false;
  const target=(battle.enemies||[]).find(enemy=>enemy.index===battle.targetIndex&&enemy.alive&&enemy.hp>0);if(!target)return false;
  queueLunge("player","right");battle.playerSkillUsed=true;const profile=engine.basicAttackStats(c.id),attack=Math.max(1,Math.round(Number(profile.damage)||1)),result=applyTargetDamage(target,attack,"physical");
  engine.restoreResource(c.id,profile.resourceGain);
  logCombatEvent("Базовая атака · −"+result.dealt+" ОЗ","#e9d4a0");
  if(c.run.playerHp<=0){endFromDamage();return true;}
  if(result.killed){finishCurrentEnemy();if(!battle)return true;}
  save();render();return true;
 }
 function useCounterSkill(){
  if(battle?.pendingCardChoice)return;
  const c=live();if(!battle||!c||battle.actor?.type!=="player"||battle.busy||battle.paused||battle.playerSkillUsed||battle.counterPrimed)return false;
  const counter=counterAbility(c);if(!counter)return false;
  const cost=c.classId==="duelist"?(balance.resources.class_costs?.duelist?.counter??counter.resource_cost??18):Number(counter.resource_cost??balance.resources.action_costs.counter??18);
  if((Number(battle.counterCooldownTurns)||0)>0){notify("Ответное умение перезаряжается · "+battle.counterCooldownTurns+" х.");return false;}
  if(Number(c.resource)<cost){notify("Недостаточно ресурса для "+counter.name);return false;}
  c.resource=Math.max(0,Number(c.resource)-cost);battle.counterPrimed=true;battle.counterConsumed=false;battle.counterAction=counter;battle.counterTargetIndex=undefined;battle.counterCooldownTurns=Math.max(0,Number(counter.cooldown_turns)||0);battle.playerSkillUsed=true;
  logCombatEvent(counter.name+" · готовность к ответу","#9ed8ff");save();render();return true;
 }
 function useUltimate(){
  if(battle?.pendingCardChoice)return;
  const c=live();if(!battle||!c||battle.actor?.type!=="player"||battle.busy||battle.paused||battle.playerSkillUsed)return false;
  const ultimate=ultimateAbility(c);if(!ultimate)return false;
  const cost=c.classId==="duelist"?(balance.resources.class_costs?.duelist?.ultimate??ultimate.resource_cost??42):Number(ultimate.resource_cost??balance.resources.action_costs.ultimate??42);
  if((Number(battle.ultimateCooldownTurns)||0)>0){notify("Абсолютное умение перезаряжается · "+battle.ultimateCooldownTurns+" х.");return false;}
  if(Number(c.resource)<cost){notify("Недостаточно ресурса для "+ultimate.name);return false;}
  const targets=(battle.enemies||[]).filter(enemy=>enemy.alive&&enemy.hp>0),target=targets.find(enemy=>enemy.index===battle.targetIndex)||targets[0];if(!target)return false;
  c.resource=Math.max(0,Number(c.resource)-cost);battle.playerSkillUsed=true;battle.ultimateCooldownTurns=Math.max(0,Number(ultimate.cooldown_turns)||0);
  queueLunge("player","right","ultimate");const effect=ultimate.effect||"single_burst",stats=engine.getCombatStats(c),configuredMultiplier=Math.max(0,Number(ultimate.damage_multiplier)||2),damage=stats.dps*configuredMultiplier/3;const visualOutcome={damage:0,healed:0,block:0};
  if(effect==="heal_shield"||effect==="heal_aoe"){const before=c.run.playerHp,heal=Math.max(1,Math.round(engine.maxHp(c)*Number(ultimate.heal_fraction||.25)));c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+heal);if(effect==="heal_shield"){const shieldBefore=Number(battle.cardBlock)||0;battle.cardBlock=shieldBefore+Math.max(1,Math.round(engine.maxHp(c)*Number(ultimate.shield_fraction||.2)));visualOutcome.block=battle.cardBlock-shieldBefore;}visualOutcome.healed=c.run.playerHp-before;visualStatusPulse("heal",c.run.playerHp-before);logCombatEvent(ultimate.name+" · лечение +"+(c.run.playerHp-before),"#8ee0b0");}
  if(effect!=="heal_shield"){const list=effect==="aoe_burst"||effect==="heal_aoe"?targets:[target];let total=0;for(const enemy of list){for(let hit=0;hit<3&&enemy.hp>0&&c.run.playerHp>0;hit++){const result=applyTargetDamage(enemy,Math.max(1,Math.round(damage)),ultimate.damage_type||"physical",{ultimate:true});total+=result.dealt;visualOutcome.damage+=Math.max(0,Number(result.dealt)||0);if(!battle||c.run.playerHp<=0)return true;}}logCombatEvent(ultimate.name+" · три удара · нанесено "+total+" урона","#f2ca78");}
  if(!battle)return true;if(c.run.playerHp<=0){endFromDamage();return true;}if((battle.enemies||[]).some(enemy=>enemy.hp<=0&&enemy.alive)){finishCurrentEnemy();if(!battle)return true;}
  save();render();try{window.TowerboundVisual210CombatCinema?.showUltimate?.(ultimate,c.classId,c.branch,visualOutcome,battle.fastBattle||settings().disable_particles);}catch(_){}return true;
 }

 function endPlayerTurn(){
  if(battle?.pendingCardChoice)return;
  if(battle?.guildRaid){notify("В рейде нужно разыграть ровно 3 карты");return;}
  if(!battle||battle.actor?.type!=="player"||battle.paused||battle.busy||battle.isCardAnimating||battle.enemyQueueState)return;
  playSfx("endturn");
  try{
  const c=live();ensureCardDeck(c);let turnVisualReceipt=null;try{turnVisualReceipt=window.TowerboundVisual210Cards?.captureTurn();}catch(_){}const visualHand=turnVisualReceipt?c.hand.slice():[];const doubtWeak=c.hand.reduce((sum,card)=>sum+Math.max(0,Number(cardEffects(card).endTurnPlayerWeak)||0),0);if(doubtWeak){trackStatusValue(battle,"playerWeakTurns",Math.max(Number(battle.playerWeakTurns)||0,doubtWeak),"Карты в руке: "+c.hand.filter(card=>Number(cardEffects(card).endTurnPlayerWeak)>0).map(card=>card.name||card.id).join(", "));notify("Сомнение ослабляет героя: "+doubtWeak+" слабость");}const retained=[],discarded=[];for(const card of c.hand){if(card.retain)retained.push(card);else if(card.ethereal)c.exhaustPile.push(card);else discarded.push(card);}c.discard.push(...discarded);c.hand=retained;c.currentEnergy=0;
  battle.pendingPlayerTactics=window.TowerboundTactics?.observePlayerTactics?.(battle.turnCards,battle.cardBlock)||null;
  battle.isPlayerTurn=false;clearPendingTurnTimer();battle.busy=false;battle.actionDamageLedger={};battle.actionIsPrimaryHit=false;battle.actionIsSkill=false;
  const burnTargets=(battle.enemies||[]).filter(enemy=>enemy.alive&&Number(enemy.burn)>0);for(const enemy of burnTargets){const burn=Math.max(0,Number(enemy.burn)||0);applyTargetDamage(enemy,burn,"fire",{fx:"dot-fire"});if(!battle)return;enemy.burn=0;if(c.run.playerHp<=0){endFromDamage();return;}if(enemy.hp<=0){finishCurrentEnemy();if(!battle)return;}}
  const activeDots=Array.isArray(battle.dots)?battle.dots:(battle.dot?[battle.dot]:[]);for(const dot of activeDots){if(dot?.ticks>0){if(!Number.isFinite(Number(dot.targetIndex)))dot.targetIndex=Number(battle.targetIndex);const target=battle.enemies.find(x=>Number(x.index)===Number(dot.targetIndex)&&x.alive&&Number(x.hp)>0);if(target){applyTargetDamage(target,dot.damage,"dark");if(!battle)return;dot.ticks--;if(c.run.playerHp<=0){endFromDamage();return;}if(target.hp<=0){finishCurrentEnemy();if(!battle)return;}}else dot.ticks=0;}}battle.dots=activeDots.filter(dot=>dot&&dot.ticks>0);battle.dot=battle.dots[0]||null;
  if(battle.hot?.ticks>0){const before=c.run.playerHp;c.run.playerHp=Math.min(engine.maxHp(c),c.run.playerHp+battle.hot.heal);visualStatusPulse("heal",c.run.playerHp-before);battle.hot.ticks--;}
  {const breakTarget=(battle.enemies||[]).find(enemy=>enemy&&enemy.type==="boss"&&enemy.alive&&Number(enemy.hp)>0);if(breakTarget&&(Number(battle.bossBreak)||0)>=Math.max(1,Number(breakTarget.maxHp)||1)*.2){trackStatusValue(breakTarget,"stunned",true,"Разрыв защиты босса: урон за ход");notify("РАЗРЫВ · босс оглушён и отменяет атаку");logCombatEvent("РАЗРЫВ · атака босса сорвана","#ffd27a");}battle.bossBreak=0;}
  if(battle&&!battle.guildRaid)planEnemyIntents();
  if(reconcileBattleCompletion())return;
  const queue=(battle.enemies||[]).filter(enemy=>enemy.alive&&Number(enemy.hp)>0);
  if(!queue.length){if(reconcileBattleCompletion())return;advanceToPlayerTurn();return;}
  battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;const queueToken=battle.enemyQueueToken;
  battle.busy=true;battle.actor={type:"enemy",id:"enemy-phase",name:"Ход противников"};
  battle.enemyQueueState={indices:queue.map(enemy=>Number(enemy.index)).filter(Number.isFinite),cursor:0};
  battle.telegraph=null;notify("Противники атакуют...");save();render();
  try{if(turnVisualReceipt)window.TowerboundVisual210Cards?.endTurn(turnVisualReceipt,visualHand.map((card,index)=>({index,pile:c.exhaustPile?.includes(card)?"exhaust":c.discard?.includes(card)?"discard":null})).filter(entry=>entry.pile));}catch(_){}
  let pause=0;try{if(!window.__TB_BALANCE_TEST_MODE&&window.TowerboundAnim&&!window.TowerboundAnim.reduced()){window.TowerboundAnim.banner("ХОД ВРАГОВ","enemy");pause=battle.fastBattle?300:600;}}catch(_){}
  // The banner delay belongs to the same cancellable enemy ticket as the first attack.
  if(pause)scheduleEnemyTurnQueue(queue,0,queueToken,500+pause);
  else scheduleEnemyTurnQueue(queue,0,queueToken,500);
  }catch(error){recoverPlayerTurn(error);}
 }
 function endTurnButton(){endPlayerTurn();}

 function humanSkillDescription(value){return String(value||'').replace(/class_identity/gi,'особенность класса').replace(/fire_dragon/gi,'Огненный дракон').replace(/ice_dragon/gi,'Ледяной дракон').replace(/black_dragon/gi,'Чёрный дракон').replace(/Огненный дракон specialization skill/gi,'Умение специализации Огненный дракон').replace(/Ледяной дракон specialization skill/gi,'Умение специализации Ледяной дракон').replace(/Чёрный дракон specialization skill/gi,'Умение специализации Чёрный дракон').replace(/([a-z_]+) specialization skill/gi,(_,key)=>'умение специализации '+key.replace(/_/g,' ')).replace(/\s+/g,' ').trim();}
 const talentEffectLabels={attack:'Атаку',health:'Здоровье',critical:'Критический шанс',defense:'Защиту',card_draw:'Добор карт',crit:'Крит'};
 function talentEffectLabel(value){const key=String(value||'');return talentEffectLabels[key]||key.replace(/_/g,' ');}
 function profileSkillDetails(skill,c){
  const effect=balance.skill_effects[skill.effect_template]||{};
  const passive=skill.type==="passive"||skill.is_active===false;
  const scaling=effect.scaling||skill.scaling||"attack";
  const scalingLabel=({attack:"атаки",spell_power:"силы магии",max_health:"максимального здоровья",defense:"защиты",class_primary_stat:"основной характеристики класса"})[scaling]||"атаки";
  const multiplier=Number(skill.damage_multiplier??skill.damage??effect.damage_multiplier??0)||0;
  const cost=passive?0:Number(skill.resource_cost??skill.cost??effect.resource_cost??(c.classId==="duelist"?(balance.resources.class_costs?.duelist?.attack_skill??22):(balance.resources.action_costs?.attack_skill??22)));
  const cooldown=passive?0:Number(skill.cooldown_turns??effect.cooldown_turns??effect.cooldown??0);
  const parts=["Тип: "+(passive?"Пассивное":"Активное")];
  if(passive){parts.push("Стоимость: нет","Откат: отсутствует");}
  else{
    if(["heal","hot"].includes(effect.type))parts.push("Лечение: "+Math.round(Number(effect.heal_multiplier||0)*100)+"% от максимального здоровья");
    else if(effect.type==="shield")parts.push("Щит: "+Math.round(Number(effect.shield_fraction||0)*100)+"% от максимального здоровья");
    else if(effect.type==="buff"||effect.type==="debuff")parts.push("Эффект: "+Math.round(Number(effect.power_multiplier||0)*100)+"% на "+(effect.duration||1)+" хода");
    else if(effect.type==="parry")parts.push("Парирование: "+Math.round(Number(effect.parry_chance||0)*100)+"% шанс");
    else if(multiplier>0)parts.push("Урон: "+Math.round(multiplier*100)+"% от "+scalingLabel+(effect.type==="dot"?" за тик"+(effect.ticks?" · "+effect.ticks+" тика":""):""));
    else parts.push("Особый эффект: "+(skill.effect_template||"уникальная техника"));
    parts.push("Стоимость: "+cost+(c.classId==="duelist"?" ед. энергии":" ед. ресурса"),"Откат: "+(cooldown?cooldown+" хода":"нет"));
  }
  const descriptions={strike:"Мощный удар по одной цели.",aoe:"Поражает всех противников на поле боя.",dot:"Накладывает периодический урон и ослабляет цель.",heal:"Восстанавливает здоровье себе или союзнику.",hot:"Постепенно восстанавливает здоровье в течение нескольких ходов.",buff:"Усиливает характеристики на несколько ходов.",debuff:"Ослабляет противника и снижает его боевую эффективность.",shield:"Создаёт защитный барьер и поглощает входящий урон.",control:"Наносит урон и прерывает действия противника оглушением.",execute:"Добивающий приём, особенно опасный для ослабленной цели.",parry:"Готовит точное парирование и открывает возможность для контратаки."};
  const raw=String(skill.description||"").trim();
  const readable=raw&&!/specialization skill|умение специализации\s+[a-z_]+$/i.test(raw)?humanSkillDescription(raw):"";
  parts.push(readable||descriptions[effect.type]||"Уникальная техника выбранной специализации.");
  return parts.join(" · ");
}
function talentBonusDescription(talent,rank){
  const values=balance.classes.talent_bonuses||{},key=talent.effect_template;
  const specs={
   attack:{value:Number(values.attack_per_rank||0)*100,label:"к Атаке",unit:"%",detail:"Увеличивает силу базовых ударов и приёмов, масштабируемых от атаки."},
   health:{value:Number(values.health_per_rank||0)*100,label:"к максимальному здоровью",unit:"%",detail:"Увеличивает запас здоровья и усиливает эффекты, зависящие от максимального здоровья."},
   critical:{value:Number(values.crit_chance_per_rank||0)*100,label:"к шансу критического удара",unit:" п.п.",detail:"Повышает вероятность критического попадания и дополнительного урона."},
   defense:{value:Number(values.defense_per_rank||0)*100,label:"к Защите",unit:"%",detail:"Снижает входящий урон благодаря более высокой защите героя."},
   card_draw:{value:Number(values.card_draw_per_rank||0)*100,label:"к добору карт",unit:"%",detail:"Каждые три ранга дают +1 карту в начале хода."},
   skill_power:{value:Number(values.skill_power_per_rank||0)*100,label:"к силе умений",unit:"%",detail:"Усиливает урон и полезные эффекты боевых умений."}
  };
  const spec=specs[key];
  if(!spec)return "Усиливает уникальную механику выбранной специализации. Текущий ранг: "+rank+"/"+(talent.max_rank||3)+".";
  const fmt=value=>Number(value.toFixed(2)).toString().replace(/\.0$/,"");
  return "Каждый ранг даёт +"+fmt(spec.value)+spec.unit+" "+spec.label+". Текущий бонус: +"+fmt(spec.value*rank)+spec.unit+". "+spec.detail;
}

 function accountAuthPanel(){const cloud=window.TowerboundCloud,signed=!!cloud?.signedIn,session=cloud?.session,status=cloud?.status?.()||{text:'Подключение к Supabase…',kind:'pending'};if(signed){const synced=status.kind==='online',statusClass=synced?'is-online':status.kind==='error'?'is-error':'is-pending',statusLabel=synced?'✓ Синхронизировано':status.kind==='error'?'⚠ Синхронизация не подтверждена':'… Ожидаем синхронизацию';return '<section class="tb-account-auth"><h3>Облачный аккаунт</h3><p class="tb-account-status '+statusClass+'">'+statusLabel+'</p><small>'+esc(session?.user?.email||'Аккаунт подключён')+' · '+esc(status.text||'')+(status.detail?' · '+esc(String(status.detail).slice(0,160)):'')+'</small><div class="tb-account-actions"><button data-action="account-sync">СИНХРОНИЗИРОВАТЬ СЕЙЧАС</button><button data-action="account-logout">ВЫЙТИ</button></div></section>';}return '<section class="tb-account-auth"><h3>Вход в игровой аккаунт</h3><p>Войди или создай аккаунт, чтобы синхронизировать прогресс.</p><label>Логин<input id="tbAccountLogin" type="text" autocomplete="username" autocapitalize="none" placeholder="Логин"></label><label>Пароль<input id="tbAccountPassword" type="password" autocomplete="current-password" placeholder="Пароль"></label><label class="tb-account-remember"><input id="tbAccountRemember" type="checkbox" checked> Запомнить меня</label><div class="tb-account-actions"><button data-action="account-login">ВОЙТИ</button><button data-action="account-register">ЗАРЕГИСТРИРОВАТЬСЯ</button></div><small class="tb-account-message" aria-live="polite">'+esc(status.text||'Локальное сохранение')+'</small><small class="tb-account-hint">Если у вас еще нет аккаунта, нажмите «Зарегистрироваться».</small></section>';}
 function availableSkillForUpgrade(c,id){const def=classData(c),base=(def.base_skills||[]).find(skill=>skill.id===id),branch=skills.find(skill=>skill.id===id&&skill.class_id===c.classId&&(!skill.branch_id||skill.branch_id===c.branch));return base||branch||null;}

 const TREE_COLORS={crit:"#e65b64",bleed:"#d94d58",poison:"#5dbb78",exorcism:"#d9c16e",healing:"#65cfa0",blessing:"#78a9e8",fire:"#ed754b",ice:"#76c9ed",void:"#a58be8",fists:"#e47752",greatsword:"#d8b46a",arcane:"#7d9be8",darkness:"#a58be8",water:"#65bfe0",earth:"#b5a16b",dual:"#e4bb64",shield:"#72a9d9",rapier:"#c47de1",spirits:"#75c9a0",gods:"#a78be2",nature:"#83b86a",core:"#f0d18a"};
 let talentTreeConfig=null,treeCamera={scale:1.08,x:0,y:0},treePointers=new Map(),treePinch=null,treeDrag=null,treeTouchPoints=new Map(),treeTouchPinch=null,treeTouchDrag=null,treeTouchTap=null,treeDrawn=[];
  const treeIconCache=new Map();
 fetch("./configs/talents_tree.json").then(r=>r.json()).then(d=>{talentTreeConfig=d;if(profileTab==="talents"){render();setTimeout(drawTierLinks,0);}}).catch(e=>console.warn("Конфигурация дерева талантов",e));
 function treePointsEarned(level){return engine.talentPointsForLevel(level);}
 function ensureTalentTreeState(c){if(!c.talentTree||typeof c.talentTree!=="object")c.talentTree={ranks:{}};if(!c.talentTree.ranks||typeof c.talentTree.ranks!=="object")c.talentTree.ranks={};return c.talentTree;}
 function treeNodes(c){return(talentTreeConfig?.nodes||[]).filter(n=>n.classId===c.classId);}
 function talentSearchText(value){return String(value??"").toLocaleLowerCase("ru-RU").replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu," ").trim();}
 function talentNodeType(n){return n.branch==="core"?"Сердце · Начало":n.shape==="diamond"?"Ключевой · Мастерство":n.shape==="square"?"Узловой · Усиленный":"Обычный";}
 function searchTalentNodes(c,query){
  const q=talentSearchText(query),tokens=q.split(" ").filter(Boolean);if(!tokens.length||!c)return[];
  const branches=new Map((classData(c).branches||[]).map(b=>[b.id,b.name]));
  return treeNodes(c).map((n,index)=>{const name=talentSearchText(n.name),other=talentSearchText([branches.get(n.branch),talentNodeType(n),n.id,...Object.entries(n.effect||{}).map(([k,v])=>treeEffectLabel(k,v))].join(" ")),description=talentSearchText(n.description),all=[name,other,description].join(" ");return{n,index,score:tokens.every(t=>all.includes(t))?tokens.reduce((sum,t)=>sum+(name.includes(t)?6:other.includes(t)?3:1),0):-1};}).filter(x=>x.score>=0).sort((a,b)=>b.score-a.score||a.index-b.index).map(x=>x.n);
 }
 function planTalentPath(c,targetId){
  const nodes=c?treeNodes(c):[],byId=new Map(nodes.map(n=>[n.id,n])),target=byId.get(targetId),initial={...(c?.talentTree?.ranks||{})},total=r=>Object.values(r).reduce((a,b)=>a+(Number(b)||0),0),rank=(r,id)=>Number(r[id])||0;
  const spent=total(initial),freePoints=Math.max(0,treePointsEarned(c?.level)-spent),empty={ok:false,path:[],steps:[],additionalPoints:0,freePoints,missingPoints:0,reachableNow:false};
  if(!target)return empty;
  if(rank(initial,target.id)>=target.maxRank)return{...empty,ok:true,reachableNow:true,path:[target.id]};
  const eligible=(r,n,sum)=>rank(r,n.id)<n.maxRank&&(rank(r,n.id)>0||((n.branch==="core"||(n.connections||[]).some(id=>rank(r,id)>0))&&sum>=(Number(n.requiredBranchPoints)||0)));
  const routes=[];
  function walk(n,after,seen){if(seen.has(n.id))return;const path=[n.id,...after];if(rank(initial,n.id)>0||n.branch==="core"){routes.push(path);return;}const next=new Set([...seen,n.id]);for(const id of new Set(n.connections||[])){const parent=byId.get(id);if(parent)walk(parent,path,next);}}
  walk(target,[],new Set());
  let best=null;
  for(const path of routes){
   const r={...initial},steps=[];let sum=spent,valid=true;
   const add=(n,reason)=>{r[n.id]=rank(r,n.id)+1;sum++;steps.push({nodeId:n.id,rank:r[n.id],reason});};
   for(let i=0;i<path.length;i++){
    const n=byId.get(path[i]);if(rank(r,n.id)>0&&n.id!==target.id)continue;
    if(!rank(r,n.id)){
     const gate=Number(n.requiredBranchPoints)||0,future=new Set(path.slice(i));
     while(sum<gate){const pool=nodes.filter(x=>!future.has(x.id)&&eligible(r,x,sum));const pick=pool.find(x=>rank(r,x.id)>0)||pool[0];if(!pick){valid=false;break;}add(pick,"gate");}
    }
    if(!valid||!eligible(r,n,sum)){valid=false;break;}add(n,n.id===target.id?"target":"prerequisite");
   }
   if(!valid)continue;
   if(!best||steps.length<best.steps.length||(steps.length===best.steps.length&&path.length<best.path.length))best={path,steps};
  }
  if(!best)return empty;
  const additionalPoints=best.steps.length,missingPoints=Math.max(0,additionalPoints-freePoints);
  return{ok:true,...best,additionalPoints,freePoints,missingPoints,reachableNow:missingPoints===0};
 }
 function treeVisibleNodes(c){const source=treeNodes(c),core=source.find(n=>n.branch==="core"),branches=classData(c).branches||[],visible=[];if(core)visible.push({...core,x:1125,y:1125});const angles=[-150,-30,90];branches.forEach((branch,branchIndex)=>{const a=(angles[branchIndex%angles.length])*Math.PI/180,nodes=source.filter(n=>n.branch===branch.id).sort((x,y)=>Number(x.id.split(".").pop())-Number(y.id.split(".").pop()));nodes.forEach((node,index)=>{const step=index+1,radius=360+(step-1)*188,curve=Math.sin((step-1)*.31)*72+(step-1)*1.8,dx=Math.cos(a)*radius-Math.sin(a)*curve,dy=Math.sin(a)*radius+Math.cos(a)*curve;visible.push({...node,x:1125+dx,y:1125+dy});});});return visible;}
 function readTreeCache(character){if(!character)return Object.create(null);const ranks=character.talentTree?.ranks||{},cache=Object.create(null);for(const node of treeNodes(character)){const rank=Math.max(0,Number(ranks[node.id])||0);if(!rank||!node.effect)continue;for(const [key,value] of Object.entries(node.effect)){const amount=Number(value)||0;if(amount)cache[key]=(Number(cache[key])||0)+amount*rank;}}return cache;}
 function rebuildTreeCache(character){if(!character)return Object.create(null);ensureTalentTreeState(character);const cache=readTreeCache(character);try{Object.defineProperty(character,"_treeCache",{value:cache,writable:true,configurable:true,enumerable:false});}catch(_){character._treeCache=cache;}return cache;}
 function treeEffect(c,key){const cache=c?._treeCache;if(cache&&Object.prototype.hasOwnProperty.call(cache,key))return Number(cache[key])||0;if(cache)return 0;const ranks=ensureTalentTreeState(c).ranks;return treeNodes(c).reduce((v,n)=>v+(Number(n.effect?.[key])||0)*(Number(ranks[n.id])||0),0);}
  function applyTreePotionHealing(c,beforeHp){const modifier=treeEffect(c,"potionHealingMultiplier");const base=Math.round(engine.maxHp(c)*(Number(balance?.healing?.potion_heal_fraction)||0));const desired=Math.max(0,Math.round(base*Math.max(0,1+modifier)));c.run.playerHp=Math.min(engine.maxHp(c),Math.max(0,Number(beforeHp)||0)+desired);return Math.max(0,c.run.playerHp-(Number(beforeHp)||0));}
 function treeBranchSpent(c,branch){const ranks=ensureTalentTreeState(c).ranks;return treeNodes(c).filter(n=>n.branch===branch).reduce((v,n)=>v+(Number(ranks[n.id])||0),0);}
 function treeStatus(c,n){const ranks=ensureTalentTreeState(c).ranks,rank=Number(ranks[n.id])||0;if(rank>=n.maxRank)return"maxed";if(rank)return"owned";const totalSpent=Object.values(ranks).reduce((a,b)=>a+(Number(b)||0),0);return(n.branch==="core"||(n.connections||[]).some(id=>Number(ranks[id])>0))&&totalSpent>=(Number(n.requiredBranchPoints)||0)?"available":"locked";}
 function purchaseTreeNode(id){const c=live();if(!c||!talentTreeConfig)return;const n=treeNodes(c).find(x=>x.id===id);if(!n)return;const state=ensureTalentTreeState(c),rank=Number(state.ranks[id])||0,spent=Object.values(state.ranks).reduce((a,b)=>a+(Number(b)||0),0);if(c.level<7||treePointsEarned(c.level)<=spent||rank>=n.maxRank||treeStatus(c,n)==="locked"){notify("Узел пока недоступен");return;}state.ranks[id]=rank+1;rebuildTreeCache(c);save();render();notify("Талант улучшен: "+n.name);}
  /* talent tier selection lives outside render() so it survives redraws (see click handlers) */
  const TREE_TIER_ROMAN=["I","II","III","IV","V"],TREE_TIER_NAMES=["Основа","Ядро","Разрыв","Преследование","Мастерство"];
  function treeEffectLabel(key,value){const v=Number(value)||0;if(key==="cardCostReduction")return "Стоимость карт "+(v>0?"−":v<0?"+":"")+String(Number(Math.abs(v).toFixed(1)));const sign=v>0?"+":"";const trimNum=x=>String(Number(x.toFixed(1)));const names={bleedStacks:"Стаки кровотечения",poisonStacks:"Стаки яда",damagePercent:"Урон",potionHealingMultiplier:"Лечение зелий",critChance:"Шанс крита",critCausesBleed:"Криты накладывают кровотечение",lifestealPercent:"Вампиризм",healPercent:"Лечение",blockFlat:"Блок",cardCostReduction:"Стоимость карт",ruleBleedLifestealPercent:"Лечение от урона кровотечения",ruleKillDraw:"Карт тянешь за убийство картой",ruleKillEnergy:"Энергии за убийство картой",rulePoisonLinger:"Яд не спадает за ход врага",rulePoisonContagionPercent:"Яд переходит на соседа при смерти",ruleExecuteBonusPercent:"Урон по врагам ниже 30% ОЗ",ruleEveryThirdBonusPercent:"Урон каждой 3-й карты за ход",ruleCardHealPercent:"Лечение за каждую карту",ruleCardBlockFlat:"Блок за каждую карту",ruleKillHealPercent:"Лечение за убийство картой",ruleLowHpDamagePercent:"Урон, когда ОЗ ниже 50%"};const cardEffects={cardBleed:"Кровотечение",cardPoison:"Яд",cardDamage:"Урон",cardDamagePercent:"Урон",cardDamagePerPoison:"Урон за стак яда",cardDamagePerBleed:"Урон за стак кровотечения",cardHealPerBleed:"Лечение за стак кровотечения",cardBlock:"Блок",cardHeal:"Лечение",cardWeak:"Слабость",cardVulnerable:"Уязвимость",cardFury:"Ярость",cardDraw:"Тянешь карт",cardSpellPower:"Сила заклинаний",cardBurn:"Ожог",cardNextAttackDamage:"Урон следующей атаки"};const pctKey=/Percent|Multiplier|critChance|healPercent/.test(key);const fmt=pct=>sign+(pct?trimNum(v*100)+"%":trimNum(v));const sep=key.indexOf("_");if(sep>0&&cardEffects[key.slice(0,sep)]){const prefix=key.slice(0,sep),cardId=key.slice(sep+1);const card=(typeof CARD_DATABASE!=="undefined"&&CARD_DATABASE[cardId])||null;const cardName=card?card.name:"Карта";return "«"+cardName+"»: "+cardEffects[prefix]+" "+fmt(/Percent/.test(prefix));}return (names[key]||key)+" "+fmt(pctKey);}
  function renderTalentGraph(c){
   const ranks=ensureTalentTreeState(c).ranks,spent=Object.values(ranks).reduce((a,b)=>a+(Number(b)||0),0),free=Math.max(0,treePointsEarned(c.level)-spent);
   return sheetTabsMarkup("talents")+'<section class="tb-talent-graph" aria-label="Древо талантов"><header class="tb-talent-graph-head"><div><small>ПУТЬ МАСТЕРСТВА</small><b>ДРЕВО ТАЛАНТОВ</b></div><span>'+free+' свободн. очк.</span></header><div class="tb-tree-viewport tb-talent-graph-viewport"><canvas id="talentTreeCanvas" aria-label="Граф талантов"></canvas><div id="talentTreeTooltip" class="tb-tree-tooltip" hidden></div></div><p class="tb-talent-graph-hint">Тяни, чтобы двигать, щипай, чтобы масштабировать. Нажми на талант, чтобы увидеть описание.</p></section>';
  }
  function drawTierLinks(){
   const host=root.querySelector(".tb-tn-tiers");const c=live();if(!host||!c)return;
   if(!window.__tbTierResize){window.__tbTierResize=true;window.addEventListener("resize",()=>{if(profileTab==="talents")setTimeout(drawTierLinks,0);});}
   const NS="http://www.w3.org/2000/svg";let svg=host.querySelector(":scope>svg.tb-tn-links");
   if(!svg){svg=document.createElementNS(NS,"svg");svg.setAttribute("class","tb-tn-links");host.prepend(svg);}
   const hr=host.getBoundingClientRect(),W=host.scrollWidth,H=host.scrollHeight;
   svg.setAttribute("width",W);svg.setAttribute("height",H);svg.setAttribute("viewBox","0 0 "+W+" "+H);svg.innerHTML="";
   const pos=new Map();
   host.querySelectorAll("[data-tree-select]").forEach(el=>{const r=el.getBoundingClientRect();pos.set(el.dataset.treeSelect,{x:r.left-hr.left+host.scrollLeft+r.width/2,y:r.top-hr.top+host.scrollTop+r.height/2});});
   const ranks=ensureTalentTreeState(c).ranks,byId=new Map(treeNodes(c).map(n=>[n.id,n])),drawn=new Set(),guide=talentPathTarget?planTalentPath(c,talentPathTarget):null,pathEdges=new Set((guide?.path||[]).slice(1).map((id,i)=>[id,guide.path[i]].sort().join("|")));
   for(const id of pos.keys()){const n=byId.get(id);if(!n)continue;
    for(const o of new Set(n.connections||[])){if(!pos.has(o))continue;const key=[id,o].sort().join("|");if(drawn.has(key))continue;drawn.add(key);
     const a=pos.get(id),b=pos.get(o),ra=Number(ranks[id])||0,rb=Number(ranks[o])||0;
     const line=document.createElementNS(NS,"line");line.setAttribute("x1",a.x);line.setAttribute("y1",a.y);line.setAttribute("x2",b.x);line.setAttribute("y2",b.y);
     line.setAttribute("class",(ra>0&&rb>0?"is-learned":(ra>0||rb>0)?"is-active":"is-locked")+(pathEdges.has(key)?" is-path-edge":""));svg.appendChild(line);}}
  }
  function selectTalentSearchNode(id,asTarget){
   const c=live(),node=c&&treeNodes(c).find(n=>n.id===id);if(!node)return;
   if(node.branch!=="core")treeTierBranch=node.branch;treeTierSelected=node.id;if(asTarget)talentPathTarget=node.id;talentSearchExpanded=false;render();
   requestAnimationFrame(()=>{const el=[...root.querySelectorAll("[data-tree-select]")].find(button=>button.dataset.treeSelect===node.id);el?.scrollIntoView?.({block:"nearest",inline:"nearest",behavior:"auto"});});
  }
  function talentSearchResultsMarkup(c){
   if(!talentSearchExpanded||!talentSearchQuery.trim())return"";
   const results=searchTalentNodes(c,talentSearchQuery),branches=new Map((classData(c).branches||[]).map(b=>[b.id,b.name]));
   if(!results.length)return '<p class="tb-tn-search-empty">Ничего не найдено</p>';
   return '<small class="tb-tn-search-count">Найдено: '+results.length+(results.length>8?' · первые 8, уточни запрос':'')+'</small>'+results.slice(0,8).map(n=>{const rank=Number(c.talentTree?.ranks?.[n.id])||0;return '<button type="button" class="tb-tn-search-result" data-tree-search-result="'+esc(n.id)+'"><b>'+esc(n.name)+'</b><small>'+esc(branches.get(n.branch)||"Сердце")+' · '+esc(talentNodeType(n))+' · '+rank+'/'+n.maxRank+'</small></button>';}).join("");
  }
  function talentPathMarkup(c,plan,target){
   if(!target||!plan?.ok||!plan.additionalPoints)return"";
   const lookup=new Map(treeNodes(c).map(n=>[n.id,n])),branches=new Map((classData(c).branches||[]).map(b=>[b.id,b.name])),route=plan.steps.filter(step=>step.reason!=="gate"),filler=plan.steps.length-route.length,next=plan.steps[0],node=lookup.get(next?.nodeId);
   return '<section class="tb-tn-path-summary" aria-label="Рекомендуемый путь"><div><b>Путь: '+esc(target.name)+'</b><small>'+plan.additionalPoints+' '+ruPoints(plan.additionalPoints)+' всего · '+(plan.missingPoints?'не хватает '+plan.missingPoints:'доступно сейчас')+'</small><button type="button" data-tree-path-clear aria-label="Скрыть путь">×</button></div>'+(node?'<button type="button" data-tree-path-step="'+esc(node.id)+'">Следующий: '+esc(node.name)+' · '+next.rank+'/'+node.maxRank+'</button>':'')+'<details><summary>Показать условия'+(filler?' · '+filler+' очков на выбор':'')+'</summary>'+(filler?'<p>'+filler+' '+ruPoints(filler)+' нужно распределить в любых доступных талантах дерева, чтобы открыть пороги. Это не обязательные конкретные узлы.</p>':'')+'<ol>'+route.map(step=>{const n=lookup.get(step.nodeId);return '<li><button type="button" data-tree-path-step="'+esc(n.id)+'">'+esc(n.name)+' · '+esc(branches.get(n.branch)||"Сердце")+'</button></li>';}).join("")+'</ol></details></section>';
  }
  function renderTalentTiers(c){
   const state=ensureTalentTreeState(c),ranks=state.ranks,branches=classData(c).branches||[];
   const spent=Object.values(ranks).reduce((a,b)=>a+(Number(b)||0),0),free=Math.max(0,treePointsEarned(c.level)-spent);
   if(!treeTierBranch||!branches.some(b=>b.id===treeTierBranch))treeTierBranch=branches[0]?.id||null;
   const branch=branches.find(b=>b.id===treeTierBranch)||branches[0]||{id:"",name:""};
   const source=treeNodes(c),core=source.find(n=>n.branch==="core");
   if(talentSearchHero!==c.id){talentSearchHero=c.id;talentSearchQuery="";talentSearchExpanded=false;talentPathTarget=null;treeTierSelected=null;}
   const pathTarget=source.find(n=>n.id===talentPathTarget),pathPlan=pathTarget?planTalentPath(c,pathTarget.id):null,pathIds=new Set(pathPlan?.path||[]);
   const nodes=source.filter(n=>n.branch===branch.id).sort((a,b)=>Number(a.id.split(".").pop())-Number(b.id.split(".").pop()));
   const tierOf=n=>{const i=Number(String(n.id).split(".").pop());return i<=6?0:i<=10?1:i<=17?2:i<=22?3:4;};
   const tiers=[[],[],[],[],[]];nodes.forEach(n=>tiers[tierOf(n)].push(n));
   if(core)tiers[0].unshift(core);
   const all=core?[core,...nodes]:nodes;
   const sel=all.find(n=>n.id===treeTierSelected)||core||nodes[0]||null;
   treeTierSelected=sel?sel.id:null;
   const tabs=branches.map(b=>'<button type="button" class="tb-tn-tab'+(b.id===branch.id?' is-active':'')+'" data-tree-branch="'+esc(b.id)+'" style="--branch-color:'+(TREE_COLORS[b.id]||"#d8b978")+'"><b>'+esc(b.name)+'</b><small>'+treeBranchSpent(c,b.id)+' '+ruPoints(treeBranchSpent(c,b.id))+'</small></button>').join("");
   const tierMarkup=tiers.map((list,i)=>'<section class="tb-tn-tier"><header><span>'+TREE_TIER_ROMAN[i]+' · '+TREE_TIER_NAMES[i].toUpperCase()+'</span></header><div class="tb-tn-row">'+list.map(n=>{
     const st=treeStatus(c,n),rank=Number(ranks[n.id])||0;
     return '<button type="button" class="tb-tn tb-tn-'+st+(sel&&sel.id===n.id?' is-selected':'')+(n.branch==="core"?' is-core':'')+(pathIds.has(n.id)?' is-path-required':'')+(pathTarget?.id===n.id?' is-path-target':'')+'" data-tree-select="'+esc(n.id)+'" aria-label="'+esc(n.name)+'" title="'+esc(n.name)+'"><span class="tb-tn-ring">'+(n.icon?'<img src="'+esc(n.icon)+'" alt="" loading="lazy">':'')+'</span><b class="tb-tn-rank">'+rank+'/'+n.maxRank+'</b></button>';
   }).join("")+'</div></section>').join("");
   let card="";
   if(sel){
    const st=treeStatus(c,sel),rank=Number(ranks[sel.id])||0;
    const effects=Object.entries(sel.effect||{}).map(([k,v])=>'<li>'+esc(treeEffectLabel(k,v))+'</li>').join("");
    const canBuy=(st==="available"||st==="owned")&&free>0&&rank<sel.maxRank&&c.level>=7;
    const linked=sel.branch==="core"||(sel.connections||[]).some(id=>Number(ranks[id])>0);const lockText=st==="locked"?(linked?"Нужно "+(Number(sel.requiredBranchPoints)||0)+" "+ruPoints(Number(sel.requiredBranchPoints)||0)+" в древе (сейчас "+spent+")":"Сначала открой связанный талант"):"";
    const buyLabel=canBuy?(rank?'УЛУЧШИТЬ · 1 ОЧКО':'ИЗУЧИТЬ · 1 ОЧКО'):(c.level<7?'С 7 УРОВНЯ':(free<=0?'НЕТ ОЧКОВ ТАЛАНТА':(st==='locked'?'НЕДОСТУПНО':'НЕЛЬЗЯ ИЗУЧИТЬ')));const action=rank>=sel.maxRank?'<span class="tb-tn-done">ИЗУЧЕНО</span>':'<button type="button" class="tb-tn-buy" data-tree-node="'+esc(sel.id)+'"'+(canBuy?'':' disabled')+'>'+buyLabel+'</button>';
    card='<div class="tb-tn-card" aria-live="polite"><div class="tb-tn-card-icon">'+(sel.icon?'<img src="'+esc(sel.icon)+'" alt="">':'')+'</div><div class="tb-tn-card-copy"><b>'+esc(sel.name)+'</b><small>'+esc(sel.description||"")+'</small>'+(effects?'<ul>'+effects+'</ul>':'')+'<em>'+rank+' / '+sel.maxRank+(lockText?' · '+lockText:'')+'</em></div>'+action+'</div>';
   }
   return sheetTabsMarkup("talents")+'<section class="tb-tn-screen tb-talent-tiers" aria-label="Древо талантов"><header class="tb-tree-toolbar"><div class="tb-tree-heading"><small>ПУТЬ МАСТЕРСТВА · '+esc(clsName(c)).toUpperCase()+'</small><h2>ДРЕВО ТАЛАНТОВ</h2><p>Уровень '+c.level+' · Изучено '+spent+'</p></div><div class="tb-tree-toolbar-side"><span class="tb-tree-points"><b>'+free+'</b><small>СВОБОДНЫХ ОЧКОВ</small></span></div></header><nav class="tb-tn-tabs" aria-label="Ветки талантов">'+tabs+'</nav><div class="tb-tn-search"><label for="talentTreeSearch">Найти талант</label><div><input id="talentTreeSearch" type="search" autocomplete="off" placeholder="Название, эффект, ветка" value="'+esc(talentSearchQuery)+'"><button type="button" data-tree-search-clear aria-label="Очистить поиск">×</button></div><div class="tb-tn-search-results" aria-live="polite">'+talentSearchResultsMarkup(c)+'</div></div><div class="tb-tn-tiers">'+tierMarkup+'</div>'+talentPathMarkup(c,pathPlan,pathTarget)+card+'</section>';
  }
 function modifierRatio(value){return Number.isFinite(Number(value))?Number(value).toLocaleString("ru-RU",{maximumFractionDigits:4}):"1";}
 function modifierSummary(plan){
  const m=plan.multipliers;
  return "Опыт ×"+modifierRatio(m.xp)+" · серебро ×"+modifierRatio(m.silver)+" · урон врагов ×"+modifierRatio(m.enemyDamage)+(m.cursed!==1?" (на этажах 5, 15, 25… ещё ×"+modifierRatio(m.cursed)+")":"")+" · шанс добычи элиты ×"+modifierRatio(m.eliteLoot)+" · остальных ×"+modifierRatio(m.normalLoot)+" · шанс элиты в группах ×"+modifierRatio(m.eliteChance)+(m.bossNoPotion?" · без зелий у боссов":"")+(plan.legacyDailyChallenge?" · отдельный ежедневный вызов: ещё ×"+modifierRatio(plan.legacyDailyChallenge.xpMultiplier)+" опыта":"");
 }
 function modifierEffectsText(m){
  if(!m)return "";
  const parts=[],effects={...m,...(m.effects||{})},add=(key,label)=>{if(effects[key]!==undefined&&Number(effects[key])!==1)parts.push(label+" ×"+modifierRatio(effects[key]));};
  add("reward_xp_multiplier","Опыт");add("reward_silver_multiplier","Серебро");add("enemy_damage_multiplier","Урон врагов");add("elite_chance_multiplier","Шанс элиты в группах");add("elite_loot_multiplier","Шанс добычи элиты");add("normal_loot_multiplier","Шанс добычи остальных");
  if(effects.boss_no_potion)parts.push("Лечебные зелья против боссов запрещены");
  if(effects.id==="cursed_levels")parts.push("ОЗ и урон врагов ×"+modifierRatio(effects.cursed_stage_multiplier)+" на этажах 5, 15, 25…");
  const unavailable=[];if(effects.first_paid_card_discount)parts.push("Первая платная карта боя −1 энергия");
  if(effects.enemy_attack_speed_multiplier&&effects.id!=="swift_enemies")unavailable.push("скорость старых боёв");if(effects.all_enemies_shield_fraction)unavailable.push("стартовый щит");if(effects.player_damage_multiplier)unavailable.push("бонус урона героя");if(effects.low_hp_damage_multiplier)unavailable.push("бонус при низком ОЗ");if(effects.skill_cooldown_multiplier&&effects.id!=="arcane_hunt")unavailable.push("перезарядка старых умений");
  if(unavailable.length)parts.push("Не действуют в карточном бою: "+unavailable.join(", "));
  return parts.join(" · ")||"Без активного эффекта в карточном бою";
 }
 function modifierEntryStatus(entry,plan){
  if(!entry||entry.status==="pending")return plan.locked?"Нет условия в сохранении":"Определится при старте";
  if(entry.status==="duplicate")return "Не суммируется · совпадает с условием сезона";
  if(entry.status==="excluded")return "Не применяется в этом режиме";
  return plan.locked?"Действует до конца забега":entry.source==="run"&&plan.autoSelected?"Первый предложенный вариант по умолчанию":"Будет зафиксирован при старте";
 }
 function showSeasonModifiersOverlay(){
  const c=live();if(!c)return;
  const plan=engine.getRunModifierPlan(c.id),runPool=balance.run_modifiers?.modifiers||[],labels={season:"СЕЗОН",daily:"ДЕНЬ",run:"УСЛОВИЕ ЗАБЕГА"};
  const entries=plan.entries.map(entry=>'<article class="tb-season-modifier-card '+(entry.status==="active"?'is-active':'')+'" data-modifier-source="'+entry.source+'" data-modifier-status="'+entry.status+'"><b>'+labels[entry.source]+' · '+esc(entry.modifier?.name||"Не определено")+'</b><small>'+esc(modifierEffectsText(entry.modifier))+'</small><span>'+esc(modifierEntryStatus(entry,plan))+'</span></article>').join("");
  const offers=plan.locked?"":(c.run.offeredModifierIds||[]).map(id=>runPool.find(m=>m.id===id)).filter(Boolean).map(m=>{const projected=engine.getRunModifierPlan(c.id,m.id);return '<button type="button" class="tb-season-modifier-card '+(plan.selectedId===m.id?'is-active':'')+'" data-modifier-select="'+esc(m.id)+'" aria-pressed="'+(plan.selectedId===m.id?'true':'false')+'"><b>'+esc(m.name)+'</b><small>'+esc(modifierEffectsText(m))+'</small><small>'+esc(modifierSummary(projected))+'</small><span>'+(plan.selectedId===m.id?"ВЫБРАН":"ВЫБРАТЬ")+'</span></button>';}).join("");
  document.querySelector(".tb-season-modifiers-overlay")?.remove();
  const overlay=document.createElement("div");overlay.className="tb-season-modifiers-overlay";
  overlay.innerHTML='<section class="tb-season-modifiers-dialog" role="dialog" aria-modal="true" aria-labelledby="tbSeasonModifiersTitle"><header><div><small>ПРАВИЛА БАШНИ</small><h2 id="tbSeasonModifiersTitle">Комбинации модификаторов</h2><p>До трёх одновременно: сезон, день и одно выбранное условие. Одинаковые не складываются; сезон имеет приоритет. После старта условия зафиксированы.</p></div><button type="button" data-season-modifiers-close aria-label="Закрыть">×</button></header><h3>'+(plan.locked?"УСЛОВИЯ ТЕКУЩЕГО ЗАБЕГА":"ПРЕДПРОСМОТР СЛЕДУЮЩЕГО ЗАБЕГА")+' · '+plan.activeIds.length+' / '+plan.maxActive+'</h3><div class="tb-season-modifier-list">'+entries+'</div><p class="tb-season-combined" data-modifier-total>'+esc(modifierSummary(plan))+'</p><small>Только модификаторы забега; без учёта экипировки, сложности и прочих бонусов. Шанс элиты относится к генератору групп, не к фиксированному маршруту. Числа могут округляться при расчёте урона. Дневные условия фиксируются в момент старта.</small>'+(offers?'<h3>ВЫБЕРИ ОДНО ИЗ ПРЕДЛОЖЕННЫХ УСЛОВИЙ</h3><div class="tb-season-modifier-list" data-modifier-choices>'+offers+'</div>':'')+'<h3>ДРУГИЕ РЕЖИМЫ</h3><p>Бесконечная Башня использует только свой сезон. Дневной босс, гильдия и тренировка не наследуют комбинацию обычной Башни.</p></section>';
  if(!document.getElementById("tb-season-modifiers-style")){
   const style=document.createElement("style");style.id="tb-season-modifiers-style";style.textContent='.tb-season-modifiers-overlay{position:fixed;inset:0;z-index:2147483605;display:grid;place-items:center;padding:16px;background:#05070ddd;backdrop-filter:blur(10px)}.tb-season-modifiers-dialog{width:min(620px,100%);max-height:88dvh;overflow:auto;padding:18px;border:1px solid #d6b66b66;border-radius:18px;background:linear-gradient(145deg,#292a3d,#111625);color:#f4ead3;box-shadow:0 24px 80px #000b}.tb-season-modifiers-dialog header{display:flex;justify-content:space-between;gap:12px}.tb-season-modifiers-dialog header small{color:#d8b979;font-size:9px;letter-spacing:.16em}.tb-season-modifiers-dialog h2{margin:4px 0 6px;font-size:21px}.tb-season-modifiers-dialog p{margin:4px 0 12px;color:#b9c1d1;font-size:12px;line-height:1.5}.tb-season-modifiers-dialog header button{width:38px;height:38px;flex:0 0 38px;padding:0;font-size:24px}.tb-season-modifiers-dialog h3{margin:16px 0 7px;color:#e5c985;font-size:10px;letter-spacing:.1em}.tb-season-modifier-list{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:7px}.tb-season-modifier-card{display:grid;gap:5px;padding:10px;border:1px solid #ffffff1a;border-radius:11px;background:#ffffff08;min-width:0}.tb-season-modifier-card b{font-size:12px}.tb-season-modifier-card small{color:#b9c1d1;font-size:10px;line-height:1.4}.tb-season-modifier-card span{color:#8ce0ae;font-size:8px;font-weight:900;letter-spacing:.08em}.tb-season-modifier-card.is-active{border-color:#d6b66b99;background:#d6b66b12}.tb-season-modifier-empty{grid-column:1/-1}.tb-season-combined{padding:10px;border:1px solid #d6b66b55;border-radius:8px;color:#edcf98!important}.tb-season-modifier-card[data-modifier-status=duplicate]{opacity:.75}.tb-season-modifier-card[data-modifier-select]{text-align:left;color:#f4ead3;cursor:pointer;min-height:44px}.tb-season-modifier-card[data-modifier-select]:focus-visible{outline:2px solid #edcf98}.tb-season-modifier-card[data-modifier-status=duplicate] span{color:#d6b66b}@media(max-width:520px){.tb-season-modifiers-dialog{padding:14px}.tb-season-modifier-list{grid-template-columns:1fr}}';document.head.appendChild(style);
  }
  const close=()=>overlay.remove();overlay.addEventListener("click",event=>{
   if(event.target===overlay||event.target.closest("[data-season-modifiers-close]")){close();return;}
   const pick=event.target.closest("[data-modifier-select]");if(!pick||!overlay.isConnected||live()!==c)return;
   try{engine.setRunModifier(c.id,pick.dataset.modifierSelect);save();render();const top=overlay.querySelector(".tb-season-modifiers-dialog")?.scrollTop||0;close();showSeasonModifiersOverlay();document.querySelector(".tb-season-modifiers-dialog")?.scrollTo?.(0,top);}
   catch(error){notify(error.message||"Не удалось выбрать условие");}
  });document.body.appendChild(overlay);
 }
 function resetTalentTree(){const c=live();if(!c)return;if(!window.confirm("Вы уверены?"))return;const state=ensureTalentTreeState(c),spent=Object.values(state.ranks).reduce((a,b)=>a+(Number(b)||0),0),cost=Number(balance?.classes?.talent_reset_cost)||0;if(!spent)return;if((Number(c.silver)||0)<cost){notify("Недостаточно серебра для сброса");return;}c.silver-=cost;state.ranks={};rebuildTreeCache(c);save();render();}
  function treeTransform(canvas){const dpr=Math.min(2,window.devicePixelRatio||1),w=canvas.width/dpr,h=canvas.height/dpr,base=Math.min(w,h)*.00042;return{dpr,w,h,base,ox:w/2+treeCamera.x,oy:h/2+treeCamera.y};}
  function centerTalentTreeOnCore(){const canvas=root.querySelector("#talentTreeCanvas");if(!canvas)return;treeCamera={scale:1.08,x:0,y:0};drawTalentTree();}
 function centerTalentTreeOnBranch(){centerTalentTreeOnCore();}
  function treeIconImage(path){if(!path)return null;let img=treeIconCache.get(path);if(img)return img;if(typeof Image==="undefined")return null;img=new Image();treeIconCache.set(path,img);img.onload=()=>drawTalentTree();img.onerror=()=>{const fallback=originalPortraitPath(path);if(fallback&&img.getAttribute("src")!==fallback){img.src=fallback;return;}treeIconCache.set(path,null);};img.src=path;return img;}
  function drawTalentTree(){const canvas=root.querySelector("#talentTreeCanvas"),c=live();if(!canvas||!c||!talentTreeConfig)return;const ctx=canvas.getContext("2d"),t=treeTransform(canvas),list=treeVisibleNodes(c),ranks=ensureTalentTreeState(c).ranks,byId=new Map(list.map(n=>[n.id,n])),k=t.base*treeCamera.scale;if(!k)return;ctx.setTransform(t.dpr,0,0,t.dpr,0,0);ctx.clearRect(0,0,t.w,t.h);const bg=ctx.createRadialGradient(t.w*.5,t.h*.45,8,t.w*.5,t.h*.45,Math.max(t.w,t.h)*.78);bg.addColorStop(0,"#182335");bg.addColorStop(.56,"#0b1320");bg.addColorStop(1,"#050910");ctx.fillStyle=bg;ctx.fillRect(0,0,t.w,t.h);ctx.save();const grid=treeCamera.scale<1.05?96:72;ctx.strokeStyle="rgba(177,194,215,.055)";ctx.lineWidth=1;for(let gx=(t.ox%grid+grid)%grid;gx<t.w;gx+=grid){ctx.beginPath();ctx.moveTo(gx,0);ctx.lineTo(gx,t.h);ctx.stroke();}for(let gy=(t.oy%grid+grid)%grid;gy<t.h;gy+=grid){ctx.beginPath();ctx.moveTo(0,gy);ctx.lineTo(t.w,gy);ctx.stroke();}for(let i=0;i<72;i++){const x=(i*137.5)%t.w,y=(i*83.7)%t.h;ctx.fillStyle=i%4===0?"rgba(211,177,111,.16)":"rgba(151,177,205,.10)";ctx.fillRect(x,y,1.2,1.2);}ctx.translate(t.ox,t.oy);ctx.scale(k,k);ctx.translate(-1125,-1125);const edges=new Set();ctx.lineCap="round";ctx.lineJoin="round";for(const n of list){for(const id of n.connections||[]){const o=byId.get(id);if(!o)continue;const edge=[n.id,id].sort().join("|");if(edges.has(edge))continue;edges.add(edge);const learned=(Number(ranks[n.id])||0)>0&&(Number(ranks[id])||0)>0,active=(Number(ranks[n.id])||0)>0||(Number(ranks[id])||0)>0,color=TREE_COLORS[n.branch]||"#c9a96b";ctx.save();ctx.strokeStyle=learned?color:active?"rgba(190,155,100,.58)":"rgba(105,125,148,.32)";ctx.lineWidth=(learned?2.1:1.35)/k;ctx.shadowColor=learned?color:"transparent";ctx.shadowBlur=learned?7/k:0;const mx=(n.x+o.x)/2,my=(n.y+o.y)/2,dx=o.x-n.x,dy=o.y-n.y,len=Math.max(1,Math.hypot(dx,dy)),bend=(n.branch==="core"?0:Math.min(22,len*.08));ctx.beginPath();ctx.moveTo(n.x,n.y);ctx.quadraticCurveTo(mx-(dy/len)*bend,my+(dx/len)*bend,o.x,o.y);ctx.stroke();ctx.restore();}}treeDrawn=[];for(const n of list){const status=treeStatus(c,n),rank=Number(ranks[n.id])||0,color=TREE_COLORS[n.branch]||"#d5b979",core=n.branch==="core",key=n.shape==="diamond"||n.shape==="square",radius=(core?43:key?20:15)/k,iconSize=(core?66:key?34:26)/k;ctx.save();ctx.translate(n.x,n.y);ctx.shadowColor=status==="owned"||status==="maxed"?"#e7bd62":status==="available"?color:"transparent";ctx.shadowBlur=(status==="owned"||status==="maxed"?10:status==="available"?5:0)/k;ctx.fillStyle=status==="locked"?"#17202b":status==="available"?"#20313b":"#211d19";ctx.beginPath();if(core){ctx.arc(0,0,radius,0,Math.PI*2);}else if(n.shape==="diamond"){ctx.moveTo(0,-radius);ctx.lineTo(radius,0);ctx.lineTo(0,radius);ctx.lineTo(-radius,0);ctx.closePath();}else if(n.shape==="square"){const r=radius*.72;ctx.roundRect(-r,-r,r*2,r*2,3/k);}else ctx.arc(0,0,radius,0,Math.PI*2);ctx.fill();ctx.shadowBlur=0;ctx.strokeStyle=status==="owned"||status==="maxed"?"#f3d17d":status==="available"?"#d8c18a":"#647184";ctx.lineWidth=(core?2.4:key?1.8:1.25)/k;ctx.stroke();const icon=treeIconImage(core?characterPortrait(c):n.icon);if(icon&&icon.complete&&icon.naturalWidth){ctx.save();ctx.globalAlpha=status==="locked"?.42:status==="available"?.88:1;ctx.filter=status==="locked"?"grayscale(1) brightness(.62)":"none";if(core){ctx.beginPath();ctx.arc(0,0,radius*.84,0,Math.PI*2);ctx.clip();ctx.drawImage(icon,-radius*.84,-radius*.84,radius*1.68,radius*1.68);}else ctx.drawImage(icon,-iconSize/2,-iconSize/2,iconSize,iconSize);ctx.restore();}else{ctx.fillStyle=status==="locked"?"#758092":"#f2d89c";ctx.font=(core?15:10)/k+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText((n.name||"✦").slice(0,1),0,0);}if(rank>0){ctx.fillStyle="#f4d58b";ctx.font="bold "+(8/k)+"px system-ui";ctx.textAlign="center";ctx.textBaseline="middle";ctx.fillText(String(rank),radius*.72,radius*.72);}ctx.restore();treeDrawn.push({node:n,x:n.x,y:n.y,r:Math.max(18,iconSize*.78)/k});}ctx.restore();}
  function hitTreeNode(canvas,x,y){const c=live();if(!c||!talentTreeConfig)return null;const t=treeTransform(canvas),k=t.base*treeCamera.scale;let best=null,bestD=Infinity;for(const n of treeVisibleNodes(c)){const sx=t.ox+(n.x-1125)*k,sy=t.oy+(n.y-1125)*k,d=Math.hypot(x-sx,y-sy),radius=Math.max(27,(n.branch==="core"?30:n.shape==="diamond"||n.shape==="square"?25:22));if(d<=radius&&d<bestD){best=n;bestD=d;}}return best;}
  function closeTreeNodePopup(){root.querySelector("#talentTreeNodePopup")?.remove();}
  function showTreeNode(n){const c=live(),canvas=root.querySelector("#talentTreeCanvas"),shell=root.querySelector(".tb-tree-shell,.tb-talent-graph");if(!n||!c||!canvas||!shell){closeTreeNodePopup();return;}const state=ensureTalentTreeState(c),rank=Number(state.ranks[n.id])||0,status=treeStatus(c,n),labels={damagePercent:"Урон",critChance:"Шанс критического удара",bleedHealPerStack:"Лечение за стак кровотечения",bleedStacks:"Стаки кровотечения",blockFlat:"Блок",critCausesBleed:"Кровотечение от критов",healPercent:"Лечение",poisonStacks:"Стаки яда",potionHealingMultiplier:"Эффективность зелий",lifestealPercent:"Вампиризм",ruleBleedLifestealPercent:"Лечение от урона кровотечения",ruleKillDraw:"Карт тянешь за убийство картой",ruleKillEnergy:"Энергии за убийство картой",rulePoisonLinger:"Яд не спадает за ход врага",rulePoisonContagionPercent:"Яд переходит на соседа при смерти",ruleExecuteBonusPercent:"Урон по врагам ниже 30% ОЗ",ruleEveryThirdBonusPercent:"Урон каждой 3-й карты за ход",ruleCardHealPercent:"Лечение за каждую карту",ruleCardBlockFlat:"Блок за каждую карту",ruleKillHealPercent:"Лечение за убийство картой",ruleLowHpDamagePercent:"Урон, когда ОЗ ниже 50%"},effects=Object.entries(n.effect||{}).filter(([,v])=>Number(v)!==0).map(([key,value])=>{const amount=Number(value),match=key.match(/^card([A-Z][A-Za-z]+)_(.+)$/),card=match?CARD_DATABASE[match[2]]:null,cardLabels={DamagePercent:"бонус урона",Damage:"дополнительный урон",Bleed:"кровотечение",Poison:"яд",Burn:"горение",Weak:"слабость",Vulnerable:"уязвимость",Block:"броня",Heal:"лечение",Draw:"добор карт",Fury:"ярость",SpellPower:"сила магии",NextAttackDamage:"урон следующей атаки",DamagePerPoison:"урон за яд",DamagePerBleed:"урон за кровотечение",HealPerBleed:"лечение за кровотечение",Energy:"энергия"},label=match?"Карта «"+(card?.name||match[2])+"»: "+(cardLabels[match[1]]||match[1]):(labels[key]||key),formatted=key==="lifestealPercent"?(amount*100).toFixed(1)+"%":Math.abs(amount)<1?Math.round(Math.abs(amount)*100)+"%":String(Math.abs(amount));return label+": "+(amount>0?"+":"−")+formatted;}).join(" · ")||"Особый талант";let popup=root.querySelector("#talentTreeNodePopup");if(!popup){popup=document.createElement("div");popup.id="talentTreeNodePopup";popup.className="tb-tree-node-popup";popup.setAttribute("role","dialog");popup.setAttribute("aria-live","polite");shell.appendChild(popup);}const canBuy=status!=="locked"&&rank<n.maxRank;popup.innerHTML="<b class='tb-tree-popup-title'>"+esc(n.name)+"</b><p>"+esc(n.description||effects)+"</p><small>"+esc(effects)+"</small><div class='tb-tree-popup-rank'>РАНГ <strong>"+rank+"/"+n.maxRank+"</strong></div><button type='button' data-tree-node='"+esc(n.id)+"' "+(canBuy?"":"disabled")+">"+(rank?"УЛУЧШИТЬ":"ИЗУЧИТЬ")+"</button>";const t=treeTransform(canvas),k=t.base*treeCamera.scale,rect=canvas.getBoundingClientRect(),sr=shell.getBoundingClientRect(),nx=rect.left-sr.left+t.ox+(n.x-1125)*k,ny=rect.top-sr.top+t.oy+(n.y-1125)*k;popup.style.left="0px";popup.style.top="0px";popup.classList.add("is-visible");const w=popup.offsetWidth||260,h=popup.offsetHeight||150,left=Math.max(12,Math.min(shell.clientWidth-w-12,nx-w/2));let top=ny-h-22;if(top<Math.max(72,rect.top-sr.top+8))top=Math.min(shell.clientHeight-h-12,ny+24);popup.style.left=left+"px";popup.style.top=Math.max(72,top)+"px";}
   function initTalentTreeCanvas(){
    const canvas=root.querySelector("#talentTreeCanvas");
    if(!canvas||!talentTreeConfig)return;
    const resize=()=>{
     const rect=canvas.getBoundingClientRect(),dpr=Math.min(2,window.devicePixelRatio||1),width=Math.max(1,Math.round(rect.width)),height=Math.max(280,Math.round(rect.height));
     canvas.style.width="100%";canvas.style.height=height+"px";
     canvas.width=Math.max(1,Math.round(width*dpr));
     canvas.height=Math.max(1,Math.round(height*dpr));
     if(!canvas.dataset.centered){canvas.dataset.centered="1";centerTalentTreeOnBranch();}else drawTalentTree();
    };
    resize();
    if(!window.__tbTalentTreeResize){
     window.__tbTalentTreeResize=true;
     window.addEventListener("resize",()=>{if(profileTab==="talents")initTalentTreeCanvas();});
    }
    if(canvas.dataset.bound)return;
    canvas.dataset.bound="1";
    canvas.style.touchAction="none";
    canvas.style.userSelect="none";
    canvas.style.webkitUserSelect="none";
    const point=(e)=>{
     const rect=canvas.getBoundingClientRect();
     return{x:e.clientX,y:e.clientY,lx:e.clientX-rect.left,ly:e.clientY-rect.top};
    };
    const startPinch=()=>{
     if(treePointers.size!==2)return;
     const p=[...treePointers.values()];
     treeDrag=null;
     treePinch={
      d:Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)),
      mx:(p[0].lx+p[1].lx)/2,
      my:(p[0].ly+p[1].ly)/2
     };
    };
    canvas.addEventListener("pointerdown",e=>{
     if(e.pointerType==="touch")return;
      if(e.pointerType==="mouse"&&e.button!==0)return;
     e.preventDefault();
     try{canvas.setPointerCapture(e.pointerId);}catch(_){}
     treePointers.set(e.pointerId,point(e));
     const tip=root.querySelector("#talentTreeTooltip");
     if(tip)tip.classList.remove("is-visible");
     if(treePointers.size===2)startPinch();
     else if(treePointers.size===1)treeDrag={x:e.clientX,y:e.clientY,cx:treeCamera.x,cy:treeCamera.y,moved:false};
    },{passive:false});
    canvas.addEventListener("pointermove",e=>{
     if(e.pointerType==="touch")return;
      if(!treePointers.has(e.pointerId)){
      if(treePointers.size===0){
       const p=point(e),n=hitTreeNode(canvas,p.lx,p.ly),tip=root.querySelector("#talentTreeTooltip");
       if(tip){
        if(n){
         const status=treeStatus(live(),n);
         tip.innerHTML="<b>"+esc(n.name)+"</b><small>"+esc(n.branch==="core"?"Начало пути":n.branch)+" · "+(status==="locked"?"Заблокировано":status==="available"?"Доступно":"Изучено")+"</small>";
         tip.style.left=Math.max(8,Math.min(canvas.clientWidth-190,p.lx+14))+"px";
         tip.style.top=Math.max(8,Math.min(canvas.clientHeight-54,p.ly+14))+"px";
         tip.classList.add("is-visible");
        }else tip.classList.remove("is-visible");
       }
      }
      return;
     }
     e.preventDefault();
     treePointers.set(e.pointerId,point(e));
     if(treePointers.size>=2&&treePinch){
      const p=[...treePointers.values()],d=Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y));
      const mx=(p[0].lx+p[1].lx)/2,my=(p[0].ly+p[1].ly)/2,t=treeTransform(canvas);
      const oldK=t.base*treeCamera.scale;
      const wx=(treePinch.mx-t.ox)/oldK+1125,wy=(treePinch.my-t.oy)/oldK+1125;
      treeCamera.scale=Math.max(.55,Math.min(3.8,treeCamera.scale*d/treePinch.d));
      const k=t.base*treeCamera.scale;
      treeCamera.x=mx-t.w/2-(wx-1125)*k;
      treeCamera.y=my-t.h/2-(wy-1125)*k;
      treePinch={d,mx,my};
      drawTalentTree();
     }else if(treePointers.size===1&&treeDrag){
      const dx=e.clientX-treeDrag.x,dy=e.clientY-treeDrag.y;
      if(Math.abs(dx)+Math.abs(dy)>4)treeDrag.moved=true;
      treeCamera.x=treeDrag.cx+dx;
      treeCamera.y=treeDrag.cy+dy;
      drawTalentTree();
     }
    },{passive:false});
    const end=(e,cancelled)=>{
     const wasDrag=treeDrag,wasPinch=!!treePinch;
     treePointers.delete(e.pointerId);
     if(treePointers.size===1){
      const remaining=[...treePointers.values()][0];
      treePinch=null;
      treeDrag={x:remaining.x,y:remaining.y,cx:treeCamera.x,cy:treeCamera.y,moved:wasPinch||!!wasDrag?.moved||cancelled};
     }else if(treePointers.size===0){
      treePinch=null;
      treeDrag=null;
      if(!cancelled&&wasDrag&&!wasDrag.moved&&!wasPinch){
       const p=point(e),n=hitTreeNode(canvas,p.lx,p.ly);
       if(n){lastNodeTapAt=Date.now();showTreeNode(n);}else closeTreeNodePopup();
      }
     }else{
      treePinch=null;
      treeDrag=null;
     }
    };
    canvas.addEventListener("pointerup",e=>end(e,false));
    canvas.addEventListener("pointercancel",e=>end(e,true));
    let lastNodeTapAt=0;
    canvas.addEventListener("click",e=>{if(Date.now()-lastNodeTapAt<280)return;const rect=canvas.getBoundingClientRect(),n=hitTreeNode(canvas,e.clientX-rect.left,e.clientY-rect.top);if(n){lastNodeTapAt=Date.now();showTreeNode(n);}else closeTreeNodePopup();});
    canvas.addEventListener("lostpointercapture",e=>{if(treePointers.has(e.pointerId))end(e,true);});
    canvas.addEventListener("pointerleave",()=>{
     if(treePointers.size===0){
      const tip=root.querySelector("#talentTreeTooltip");
      if(tip)tip.classList.remove("is-visible");
     }
    });
    const touchLocal=t=>{const rect=canvas.getBoundingClientRect();return{x:t.clientX,y:t.clientY,lx:t.clientX-rect.left,ly:t.clientY-rect.top};};
     const syncTouchPoints=touches=>{for(const touch of touches)treeTouchPoints.set(touch.identifier,touchLocal(touch));};
     const beginTouchPinch=()=>{if(treeTouchPoints.size!==2)return;const p=[...treeTouchPoints.values()],mx=(p[0].lx+p[1].lx)/2,my=(p[0].ly+p[1].ly)/2,t=treeTransform(canvas),k=t.base*treeCamera.scale;treeTouchDrag=null;treeTouchTap=null;treeTouchPinch={d:Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)),mx,my,wx:(mx-t.ox)/k+1125,wy:(my-t.oy)/k+1125,scale:treeCamera.scale};};
     canvas.addEventListener("touchstart",e=>{e.preventDefault();syncTouchPoints(e.changedTouches);if(treeTouchPoints.size>=2)beginTouchPinch();else if(treeTouchPoints.size===1){const p=[...treeTouchPoints.values()][0];treeTouchTap={x:p.lx,y:p.ly,moved:false};treeTouchDrag={x:p.x,y:p.y,cx:treeCamera.x,cy:treeCamera.y,moved:false};}const tip=root.querySelector("#talentTreeTooltip");if(tip)tip.classList.remove("is-visible");},{passive:false});
     canvas.addEventListener("touchmove",e=>{if(!treeTouchPoints.size)return;e.preventDefault();syncTouchPoints(e.changedTouches);if(treeTouchPoints.size>=2&&treeTouchPinch){const p=[...treeTouchPoints.values()],d=Math.max(1,Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y)),mx=(p[0].lx+p[1].lx)/2,my=(p[0].ly+p[1].ly)/2,t=treeTransform(canvas);treeCamera.scale=Math.max(.55,Math.min(3.8,treeTouchPinch.scale*d/treeTouchPinch.d));const k=t.base*treeCamera.scale;treeCamera.x=mx-t.w/2-(treeTouchPinch.wx-1125)*k;treeCamera.y=my-t.h/2-(treeTouchPinch.wy-1125)*k;drawTalentTree();}else if(treeTouchPoints.size===1&&treeTouchDrag){const p=[...treeTouchPoints.values()][0],dx=p.x-treeTouchDrag.x,dy=p.y-treeTouchDrag.y;if(Math.abs(dx)+Math.abs(dy)>4){treeTouchDrag.moved=true;if(treeTouchTap)treeTouchTap.moved=true;}treeCamera.x=treeTouchDrag.cx+dx;treeCamera.y=treeTouchDrag.cy+dy;drawTalentTree();}},{passive:false});
     const endTouch=e=>{e.preventDefault();const wasPinch=!!treeTouchPinch;for(const touch of e.changedTouches)treeTouchPoints.delete(touch.identifier);if(treeTouchPoints.size===1){const p=[...treeTouchPoints.values()][0];treeTouchPinch=null;treeTouchTap=null;treeTouchDrag={x:p.x,y:p.y,cx:treeCamera.x,cy:treeCamera.y,moved:true};}else if(treeTouchPoints.size===0){const touch=e.changedTouches[0];if(!wasPinch&&treeTouchTap&&!treeTouchTap.moved&&touch){const rect=canvas.getBoundingClientRect(),n=hitTreeNode(canvas,touch.clientX-rect.left,touch.clientY-rect.top);if(n){lastNodeTapAt=Date.now();showTreeNode(n);}else closeTreeNodePopup();}treeTouchPinch=null;treeTouchDrag=null;treeTouchTap=null;}};
     canvas.addEventListener("touchend",endTouch,{passive:false});canvas.addEventListener("touchcancel",endTouch,{passive:false});
     canvas.addEventListener("wheel",e=>{
     e.preventDefault();
     const p=point(e),t=treeTransform(canvas),oldK=t.base*treeCamera.scale;
     const wx=(p.lx-t.ox)/oldK+1125,wy=(p.ly-t.oy)/oldK+1125;
     treeCamera.scale=Math.max(.55,Math.min(3.8,treeCamera.scale*Math.exp(-e.deltaY*.0015)));
     const k=t.base*treeCamera.scale;
     treeCamera.x=p.lx-t.w/2-(wx-1125)*k;
     treeCamera.y=p.ly-t.h/2-(wy-1125)*k;
     drawTalentTree();
    },{passive:false});
   }
function relicRecyclingMarkup(c){
 const state=engine.getRelicRecyclingSnapshot?.(c.id);if(!state)return "";
 const canEdit=state.valid&&engine.state.activeCharacterId===c.id&&!c.run.stage,available=state.echoes.filter(row=>!row.recycled),used=state.echoes.filter(row=>row.recycled).slice().reverse();
 const name=row=>engine.RELICS_DATABASE[row.relicId]?.name||row.relicId;
 return '<section class="tb-relic-echoes" aria-label="Эха реликвий"><header><div><small>НЕАКТИВНЫЕ КОПИИ</small><h3>ЭХА РЕЛИКВИЙ</h3></div><b data-relic-dust>ПРАХ · '+state.dust+' / '+state.capacity+'</b></header><p>Все настоящие реликвии действуют и защищены от разбора. Эха не дают бонусов: они появляются вместо пустой награды за первую победу над боссом, когда все доступные реликвии уже собраны.</p>'+(!state.valid?'<p role="status">'+esc(state.reason)+'</p>':available.length?'<div class="tb-relic-echo-list">'+available.map(row=>'<article data-relic-echo="'+esc(row.id)+'"><div><b>'+esc(name(row))+' · Эхо</b><small>Этаж '+row.stage+' · '+(row.locked?"Защищено":"Неактивно")+'</small></div><div class="tb-relic-echo-actions"><button type="button" data-relic-echo-lock="'+esc(row.id)+'" aria-pressed="'+(row.locked?"true":"false")+'" '+(!canEdit?"disabled":"")+'>'+(row.locked?"СНЯТЬ ЗАЩИТУ":"ЗАЩИТИТЬ")+'</button><button type="button" data-relic-echo-recycle="'+esc(row.id)+'" '+(!canEdit||row.locked||state.dust>=state.capacity?"disabled":"")+'>РАЗОБРАТЬ · +1 ПРАХ</button></div></article>').join("")+'</div>':'<p class="tb-relic-echo-empty">У героя пока нет неактивных эх.</p>')+(state.valid&&used.length?'<details><summary>История разбора · '+used.length+'</summary><ul>'+used.map(row=>'<li>Этаж '+row.stage+' · '+esc(name(row))+' · +1 прах</li>').join("")+'</ul></details>':'')+(!canEdit&&state.valid?'<p>Разбор доступен между боями.</p>':'')+'</section>';
}
function dustExchangeMarkup(c){
 const state=engine.getRelicDustExchangeSnapshot?.(c.id);if(!state)return "";
 const reset=Number.isFinite(state.nextReset)?new Date(state.nextReset).toISOString().slice(0,10).split("-").reverse().join(".")+" 00:00 UTC":"Недоступно";
 return '<section class="tb-dust-exchange" aria-label="Обменник праха"><header><div><small>НЕДЕЛЬНЫЙ ЛИМИТ</small><h3>ОБМЕННИК ПРАХА</h3></div><b data-exchange-dust>ПРАХ · '+state.dust+'</b></header><p>Обмен на обычные расходники, без случайных наград. Обновление: <time data-dust-reset="'+esc(state.week||"")+'">'+esc(reset)+'</time>.</p><div class="tb-dust-offers">'+state.offers.map(offer=>'<article data-dust-offer="'+esc(offer.id)+'"><b>'+esc(offer.name)+'</b><small>'+offer.cost+' прах · осталось '+offer.remaining+'/1 на неделю</small>'+(offer.reason?'<small role="status">'+esc(offer.reason)+'</small>':'')+'<button type="button" data-dust-exchange="'+esc(offer.id)+'" data-dust-week="'+esc(state.week||"")+'" '+(!offer.available?"disabled":"")+'>ОБМЕНЯТЬ · '+offer.cost+' ПРАХ</button></article>').join("")+'</div>'+(state.receipts.length?'<details><summary>История обмена · '+state.receipts.length+'</summary><ul>'+state.receipts.slice().reverse().map(row=>'<li>'+esc(row.week)+' · '+esc(state.offers.find(o=>o.id===row.offerId)?.name||row.offerId)+' · −'+row.cost+' прах</li>').join("")+'</ul></details>':'')+'</section>';
}
function profileRelicShopMarkup(c){
 const relics=Object.values(engine.RELICS_DATABASE||{}).filter(relic=>engine.relicEligible(relic,c)),owned=new Set(c.relics||[]);
 return relicRecyclingMarkup(c)+dustExchangeMarkup(c)+'<section class="tb-relic-shop"><div class="tb-relic-shop-layout"><div class="tb-relic-shop-head"><span class="tb-eyebrow">ПАССИВНЫЕ АРТЕФАКТЫ</span><h2>РЕЛИКВИИ БАШНИ</h2><p>Реликвии усиливают карточную колоду и действуют в каждом бою</p><strong>'+relics.filter(relic=>owned.has(relic.id)).length+' / '+relics.length+'</strong></div><div class="tb-relic-shop-grid">'+relics.map(relic=>'<article class="tb-relic-shop-card '+(owned.has(relic.id)?"is-owned":"")+'"><span class="tb-relic-shop-icon">'+(customRelicArtPath(relic)?customItemImageHtml(customRelicArtPath(relic),"tb-relic-shop-art"):esc(relic.icon||"✦"))+'</span><b>'+esc(relic.name||"Неизвестная реликвия")+'</b><small>'+esc(relic.description||"Описание реликвии пока отсутствует.")+'</small><span class="tb-relic-price">300 серебра</span><button type="button" data-relic-buy="'+esc(relic.id)+'" '+(owned.has(relic.id)||Number(c.silver)<300?"disabled":"")+'>'+(owned.has(relic.id)?"УЖЕ ЕСТЬ":"КУПИТЬ · 300")+'</button></article>').join("")+'</div></div></section>';
}

 function equipmentRefineGlowTier(value){
  const n=Number(value);
  if(!Number.isFinite(n)||n<3)return "normal";
  if(n<6)return "light-blue";
  if(n<10)return "dark-blue";
  if(n<13)return "purple";
  if(n<16)return "light-red";
  return "bright-red";
 }
 function itemProtectionControl(item){
  return '<button type="button" class="tb-item-lock-action" data-item-lock="'+esc(item.id)+'" aria-pressed="'+(item.locked?"true":"false")+'">'+(item.locked?"СНЯТЬ ЗАЩИТУ":"ЗАЩИТИТЬ")+'</button>'+(item.locked?'<small class="tb-protected-mark">Защита от разбора, передачи и автоэкипировки. Не отменяет риск потери при смерти.</small>':"");
 }
 function lockedRefineBlocked(c,item){
  const tier=balance.equipment.refine_tiers.find(t=>Number(item?.refine)>=t.from&&Number(item?.refine)<=t.to);
  return !!(item?.locked&&tier?.failure==="destroy"&&!(c.bag||[]).some(x=>(x.type==="safe_refine"||x.type==="refine_guard")&&Number(x.quantity??1)>0));
 }
 function equipmentPreview(c,request){return engine.previewEquipmentOperation(c.id,request);}
 function equipmentPreviewCost(costs){
  const names={refine_stone:"Камень заточки",safe_refine:"Защита заточки",refine_guard:"Защита заточки",chisel:"Долото",enhancement_stone:"Камень усиления",craft_material:"Ядро монстра"};
  return (costs||[]).map(x=>(names[x.type]||x.type)+" ×"+x.quantity).join(" · ")||"Без расхода материалов";
 }
 function equipmentPreviewDelta(before,after){
  if(!before||!after)return "";
  const fields=[["Боевая мощь",before.combatPower,after.combatPower],["Макс. ОЗ",before.maxHp,after.maxHp],["Текущие ОЗ",before.currentHp,after.currentHp],["Атака",before.combatStats.attack,after.combatStats.attack],["Защита",before.combatStats.defense,after.combatStats.defense]];
  const keys={dps:"Урон/сек",critChance:"Шанс крита",critMultiplier:"Крит. множитель",attackSpeedMultiplier:"Скорость атаки",damageMultiplier:"Множитель урона",basicAttackDamageMultiplier:"Базовая атака",damageReduction:"Снижение урона",healingMultiplier:"Лечение",specializationDamage:"Урон специализации",specializationPower:"Сила специализации",weaponDamage:"Урон оружия",spellPower:"Сила магии",fireDamage:"Огонь",iceDamage:"Лёд",darkDamage:"Тьма",itemLevelBonus:"Бонус уровня вещей"};
  const percent=new Set(["critChance","critMultiplier","attackSpeedMultiplier","damageMultiplier","basicAttackDamageMultiplier","damageReduction","healingMultiplier","specializationDamage","specializationPower","itemLevelBonus"]);
  for(const [key,label] of Object.entries(keys)){const a=before.combatStats[key],b=after.combatStats[key];if(a!==b)fields.push([label,a,b,percent.has(key)]);}
  for(const [key,label] of Object.entries({fire:"Защита от огня",ice:"Защита ото льда",dark:"Защита от тьмы",physical:"Физ. сопротивление"})){const a=before.combatStats.resists?.[key],b=after.combatStats.resists?.[key];if(a!==b)fields.push([label,a,b,true]);}
  for(const [key,label] of [["cardRefineAttack","Урон карт от заточки"],["cardRefineBlock","Броня карт от заточки"]])if(before[key]!==after[key])fields.push([label,before[key],after[key]]);
  if(before.cardBonuses.amount!==after.cardBonuses.amount)fields.push([after.cardBonuses.label||before.cardBonuses.label||"Бонус карт ветки",before.cardBonuses.amount,after.cardBonuses.amount]);
  const fmt=(n,pct)=>Number.isFinite(Number(n))?Number((Number(n)*(pct?100:1)).toFixed(2)).toLocaleString("ru-RU")+(pct?"%":""):"—";
  const rows=fields.map(([name,a,b,pct])=>'<span style="display:block"><small>'+esc(name)+'</small> <strong>'+esc(fmt(a,pct))+' → <span style="color:'+(b>a?'#a1dbad':b<a?'#f0a29b':'inherit')+'">'+esc(fmt(b,pct))+'</span></strong></span>').join("");
  const setLabel=x=>x.setBonuses.pieces+"/9 · "+(x.setBonuses.complete?x.setBonuses.rarity:"нет бонуса"),setChanged=setLabel(before)!==setLabel(after);
  return '<div class="tb-item-stats" style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:5px;text-align:left">'+rows+'</div>'+(setChanged?'<p>Комплект: '+esc(setLabel(before))+' → '+esc(setLabel(after))+'</p>':"")+(before.glow!==after.glow?'<p>Свечение комплекта: '+esc(before.glow||"нет")+' → '+esc(after.glow||"нет")+'</p>':"");
 }
 let reforgeSelection=null;
 const reforgeLabels={crit:"Шанс крита",critDamage:"Критический урон",damageBonus:"Бонус урона",healthPercent:"Максимальные ОЗ"};
 function reforgePct(value){return Number((Number(value)*100).toFixed(2)).toLocaleString("ru-RU")+"%";}
 function reforgePanelMarkup(c,item){
  if(!c||!item||!engine?.getReforgeOptions)return "";
  const opts=engine.getReforgeOptions(c.id,item.id),active=reforgeSelection?.owner===c.id&&reforgeSelection?.itemId===item.id?reforgeSelection:null;
  if(!opts.ok)return '<section class="tb-bag-compare-panel" data-reforge-panel data-reforge-item="'+esc(item.id)+'"><b>ПЕРЕКОВКА</b><p>'+esc(opts.error)+'</p></section>';
  const buttons=opts.options.map(row=>'<button type="button" data-reforge-action="preview" data-reforge-item="'+esc(item.id)+'" data-reforge-from="'+esc(row.from)+'" data-reforge-to="'+esc(row.to)+'" aria-pressed="'+(active?.from===row.from&&active?.to===row.to)+'" '+(opts.available<opts.cost?'disabled':'')+'>'+esc(reforgeLabels[row.from]+" "+reforgePct(row.oldValue)+" → "+reforgeLabels[row.to]+" "+reforgePct(row.value))+'</button>').join("");
  const p=active?.preview,details=p?(p.ok?'<div data-reforge-preview><b>ПОДТВЕРЖДЕНИЕ · '+esc(reforgeLabels[active.from]+" → "+reforgeLabels[active.to])+'</b>'+(p.result.equipped?equipmentPreviewDelta(p.before,p.after):'<p>Предмет в рюкзаке: текущие характеристики героя не изменятся.</p>')+'<p>'+esc(equipmentPreviewCost(p.costs))+'</p><button type="button" class="tb-primary" data-reforge-action="apply" data-reforge-item="'+esc(item.id)+'">ПЕРЕКОВАТЬ · '+p.result.cost+' ЯДЕР</button></div>':'<p role="status">'+esc(p.error)+'</p>')+'<button type="button" data-reforge-action="cancel" data-reforge-item="'+esc(item.id)+'">ОТМЕНИТЬ</button>':"";
  return '<section class="tb-bag-compare-panel" style="display:grid;gap:7px;text-align:left" data-reforge-panel data-reforge-item="'+esc(item.id)+'"><b>ПЕРЕКОВКА · ОДНА ЗАМЕНА</b><p>Одна характеристика заменяется навсегда. Заточка, камни, редкость, защита и комплект сохранятся.</p><small>Стоимость: '+opts.cost+' ядер монстра · доступно '+opts.available+'</small>'+buttons+details+'</section>';
 }
 function handleReforgeAction(target){
  const c=live(),itemId=target.dataset.reforgeItem,panel=target.closest("[data-reforge-panel]"),item=c&&[...(c.gear||[]),...(c.bag||[])].find(x=>x?.id===itemId);
  if(!c||!item||!panel||!root.contains(panel)||panel.dataset.reforgeItem!==itemId||screen!=="profile"||battle||trainingSession||guildRaid||dailyBossSession||towerFloorSession||c.run?.stage)return;
  const refresh=()=>{if(panel.isConnected)panel.outerHTML=reforgePanelMarkup(c,item);};
  if(target.dataset.reforgeAction==="cancel"){reforgeSelection=null;refresh();return;}
  if(target.dataset.reforgeAction==="preview"){
   const from=target.dataset.reforgeFrom,to=target.dataset.reforgeTo,preview=engine.previewEquipmentOperation(c.id,{kind:"reforge",itemId,from,to});
   reforgeSelection={owner:c.id,itemId,from,to,preview};refresh();return;
  }
  if(target.dataset.reforgeAction!=="apply")return;
  const chosen=reforgeSelection;if(!chosen||chosen.owner!==c.id||chosen.itemId!==itemId||!chosen.preview.ok){notify("Сначала выбери замену и проверь предпросмотр");return;}
  reforgeSelection=null;
  try{const fx=captureRewardVisual(target);engine.applyReforge(c.id,{kind:"reforge",itemId,from:chosen.from,to:chosen.to,expected:chosen.preview.result.expected});save();renderWithScrollSave();rewardVisual("reforge",fx);notify("Предмет перекован. Остальные улучшения сохранены.");}
  catch(error){refresh();notify(error.message||"Не удалось перековать предмет");}
 }
 let refinementHistoryOpen=false;
 function refinementHistoryMarkup(c,itemId=null){
  const isItem=itemId!=null,rows=engine.getRefinementHistory(c.id,itemId),shown=isItem?rows.slice(0,5):rows;
  const previous=isItem?root.querySelector('.tb-item-detail-overlay [data-refinement-history="item"]'):null;
  const expanded=isItem?previous?.dataset.refinementItemId===String(itemId)&&previous.open:refinementHistoryOpen;
  const list=shown.length?'<ol class="tb-refinement-history-rows">'+shown.map(row=>{
   const outcome=row.success?"УСПЕХ":row.destroyed?"УНИЧТОЖЕН":row.guardCost?"НЕУДАЧА · ЗАСТРАХОВАН":row.after===row.before?"НЕУДАЧА · БЕЗ ИЗМЕНЕНИЙ":"НЕУДАЧА",transition="+"+row.before+" → "+(row.destroyed?"УНИЧТОЖЕН":"+"+row.after);
   const time=Number.isFinite(row.time)?new Date(row.time).toLocaleString("ru-RU",{day:"2-digit",month:"2-digit",year:"numeric",hour:"2-digit",minute:"2-digit"}):"";
   const cost="Камень заточки ×"+Number(row.refineStoneCost||0)+" · "+(row.guardType==="refine_guard"?"Страховка заточки":"Камень страховки")+" ×"+Number(row.guardCost||0);
   return '<li class="tb-refinement-history-row '+(row.success?'is-success':row.destroyed?'is-destroyed':'is-failure')+'" data-refinement-result="'+(row.success?'success':row.destroyed?'destroyed':'failure')+'"><div class="tb-refinement-history-line"><b>'+esc(row.itemName||"Предмет экипировки")+'</b><time datetime="'+esc(new Date(row.time).toISOString())+'">'+esc(time)+'</time></div><div class="tb-refinement-history-line"><strong>'+esc(transition)+'</strong><span class="tb-refinement-history-result">'+esc(outcome)+'</span></div><small>Шанс успеха: '+Math.round(row.chance*1000)/10+'%</small><small>'+esc(cost)+'</small></li>';
  }).join("")+'</ol>':'<p class="tb-refinement-history-empty">Пока нет реальных попыток заточки.</p>';
  return '<details class="tb-refinement-history" data-refinement-history="'+(isItem?'item':'global')+'" '+(expanded?'open':'')+(isItem?' data-refinement-item-id="'+esc(itemId)+'"':'')+'><summary><b>'+(isItem?"ИСТОРИЯ ЗАТОЧКИ ПРЕДМЕТА":"ИСТОРИЯ ЗАТОЧКИ · ВСЕ ПРЕДМЕТЫ")+'</b><span>'+rows.length+'</span></summary><p class="tb-refinement-history-caption">'+(isItem?"Последние 5 попыток этого предмета":"Последние 50 попыток героя, включая уничтоженные предметы")+'</p>'+list+'</details>';
 }
 function equipmentPreviewPanel(c,request,title){
  const p=equipmentPreview(c,request);
  if(!p.ok)return '<div class="tb-bag-compare-panel" data-equipment-preview="'+esc(request.kind)+'"><b>'+esc(title)+'</b><p>'+esc(p.error)+'</p></div>';
  if(request.kind==="refine"){
   const branch=(outcome,label)=>outcome?'<p><b>'+esc(label)+'</b> · '+(outcome.destroyed?'ПРЕДМЕТ БУДЕТ УНИЧТОЖЕН':'заточка +'+outcome.refine)+'</p><small>'+esc(equipmentPreviewCost(outcome.costs))+'</small>'+equipmentPreviewDelta(p.before,outcome.after):"";
   const protectedFailure=p.failure?.costs?.some(x=>x.type==="safe_refine"||x.type==="refine_guard");
   return '<div class="tb-bag-compare-panel" style="display:block;text-align:left" data-equipment-preview="refine"><b>ШАНС УСПЕХА '+Math.round(p.chance*1000)/10+'%</b>'+(protectedFailure?'<p>Защита сработает автоматически при неудаче.</p>':"")+branch(p.success,"УСПЕХ")+branch(p.failure,"НЕУДАЧА · "+Math.round((1-p.chance)*1000)/10+"%")+'</div>';
  }
  const displaced=(p.displacedItems||[]).map(item=>{const gear=(c.gear||[]).find(x=>x?.id===item.id);return gear?itemBagTitle(gear):item.name||item.slot;});
  return '<div class="tb-bag-compare-panel" data-equipment-preview="'+esc(request.kind)+'" style="display:block;text-align:left"><b>'+esc(title)+'</b>'+equipmentPreviewDelta(p.before,p.after)+(displaced.length?'<p>Будет снято: '+esc(displaced.join(", "))+'</p>':"")+'<small>'+esc(equipmentPreviewCost(p.costs))+'</small></div>';
 }
 function equipmentStonePicker(c,item,stones){
  const stone=stones.find(x=>x.id===stonePreviewId);
  return '<div class="tb-stone-picker"><b>ВЫБЕРИ КАМЕНЬ ДЛЯ ПРЕДПРОСМОТРА</b>'+stones.map(x=>'<button type="button" data-stone-preview="'+esc(x.id)+'" aria-pressed="'+(x.id===stonePreviewId)+'"><span>'+esc(x.stoneType?.name||x.name||"Камень")+'</span><small>Ур. '+Number(x.level||1)+'</small></button>').join("")+(stone?equipmentPreviewPanel(c,{kind:"gem",itemId:item.id,stoneId:stone.id},"ПОСЛЕ УСТАНОВКИ КАМНЯ")+'<button type="button" data-stone-choice="'+esc(stone.id)+'" data-stone-item="'+esc(item.id)+'" '+(equipmentPreview(c,{kind:"gem",itemId:item.id,stoneId:stone.id}).ok?"":"disabled")+' >УСТАНОВИТЬ КАМЕНЬ</button>':"")+'</div>';
 }
 function equipmentCollectionMarkup(c){
  const parts=arguments[1];
  const names=["Оружие","Броня","Шлем","Ботинки","Перчатки","Ожерелье","Вторая рука","Кольцо","Пояс"],slots=(c.gear||[]).slice(0,9);
  const branchId=typeof c.branch==="object"?(c.branch?.id||c.branch?.branchId):c.branch;
   const setState=engine.getSetBonuses(c.id)||{pieces:0,bonuses:[],complete:false},setPieces=Math.max(0,Math.min(9,Number(setState.pieces)||0));
   const milestoneMarkup=[3,6,9].map(threshold=>{const active=setPieces>=threshold,title=({3:"Сбор комплекта",6:"Почти полный комплект",9:"Полный комплект"}[threshold]),description=({3:"Надето три части",6:"Надето шесть частей",9:"Надеты все девять частей · открыт бонус"}[threshold]);return '<article class="tb-equipment-set-milestone '+(active?'is-active':'')+'"><span>'+threshold+'/9</span><div><b>'+title+'</b><small>'+description+'</small></div><strong>'+(active?'СОБРАНО':'ЗАКРЫТО')+'</strong></article>';}).join("");
   const setBonusLabels={damage:"урона",health:"здоровья",defense:"защиты",skillPower:"силы карт",crit:"шанса критического удара",damageReduction:"снижения входящего урона"};
   const setBonusMarkup=setState.complete?'<div class="tb-equipment-set-active-bonuses">'+(setState.bonuses||[]).map(bonus=>'<span>+'+(Number(bonus.value||0)*100).toFixed(1)+'% '+esc(setBonusLabels[bonus.key]||bonus.label||bonus.key)+'</span>').join("")+'</div>':'<p class="tb-equipment-set-locked-copy">Бонус комплекта откроется, когда будут надеты все 9 предметов. Редкость комплекта определит самый слабый предмет.</p>';
   const setPanel='<section class="tb-equipment-set-panel '+(setState.complete?'is-complete':'')+'"><header><div><small>КОМПЛЕКТ КЛАССА</small><h3>'+esc(clsName(c))+' · Снаряжение</h3><p>'+(setState.complete?'Редкость комплекта: '+esc(setState.rarity):'Полный комплект · 9 разных слотов')+'</p></div><strong>'+setPieces+'<small>/ 9 ЧАСТЕЙ</small></strong></header><div class="tb-equipment-set-progress"><i style="width:'+(setPieces/9*100)+'%"></i></div><div class="tb-equipment-set-milestones">'+milestoneMarkup+'</div>'+setBonusMarkup+'</section>';
   const cardBonusState=engine.getEquipmentCardBonuses(c.id)||{amount:0,pieces:0};
   const activeBranchName=(classData(c).branches||[]).find(entry=>entry.id===branchId)?.name||"Специализация не выбрана";
   const stackBonusEffects=["poison","bleed","burn","weak","vulnerable"],bonusAmount=Number(cardBonusState.amount)||0,bonusValueLabel=bonusAmount<=0?"—":stackBonusEffects.includes(cardBonusState.effect)?(bonusAmount<1?Math.round(bonusAmount*100)+"% шанс +1 стака":"+"+bonusAmount.toFixed(1)+" стака"):cardBonusState.effect==="draw"?(bonusAmount<1?Math.round(bonusAmount*100)+"% шанс +1 карта":"+"+bonusAmount.toFixed(1)+" карты"):cardBonusState.effect==="fury"?"+"+(bonusAmount*10).toFixed(1)+"% силы":"+"+bonusAmount.toFixed(1)+" к "+({damage:"урону",block:"защите",heal:"лечению"}[cardBonusState.effect]||"эффекту");
   const cardBonusPanel='<section class="tb-equipment-card-bonus"><header><div><small>УЛУЧШЕНИЕ КАРТ · АКТИВНАЯ ВЕТКА</small><b>'+esc(activeBranchName)+'</b></div><strong>'+esc(bonusValueLabel)+'</strong></header><p>'+(bonusAmount>0?esc(cardBonusState.description||"Эпические и более редкие предметы усиливают карты выбранной ветки.")+' · предметов с бонусом: '+Number(cardBonusState.pieces||0):'Эпические, легендарные и богоподобные предметы постепенно усиливают карты только выбранной ветки.')+'</p></section>';
   const equipmentSlotLabel=item=>{const parts=itemBagTitle(item).split(" · ");return parts.length>2?parts.slice(2).join(" · "):parts.at(-1)||itemDisplayName(item);};
   const slotPositions=[[1,1],[3,1],[1,2],[3,2],[1,3],[3,3],[1,4],[3,4],[2,5]];const slotMarkup=names.map((name,index)=>{const item=slots[index],position=slotPositions[index]||[1,1];return '<button type="button" class="tb-paper-slot '+(item?'is-filled':'is-empty')+'" style="grid-column:'+position[0]+';grid-row:'+position[1]+'" data-rarity="'+(item?esc(item.rarity||""):"")+'" data-slot-index="'+index+'" '+(item?'data-refine-glow="'+equipmentRefineGlowTier(item.refine)+'" data-item-select="'+esc(item.id)+'" aria-label="Управление: '+esc(itemBagTitle(item))+'"':'disabled')+'><span class="tb-paper-slot-art">'+(item?inventoryIconHtml(item,true):'<span class="tb-equipped-empty-mark">＋</span>')+'</span><small>'+name+'</small><b>'+(item?esc(equipmentSlotLabel(item)):"ПУСТО")+'</b><em>'+(item?esc(item.rarity||"Экипировка")+(item.locked?' · 🔒':''):"СЛОТ СВОБОДЕН")+'</em>'+(item?'<span class="tb-paper-slot-refine">+'+Number(item.refine||0)+'</span>':"")+'</button>';}).join("");
  const heroMarkup='<div class="tb-paper-hero" data-slot-hero="true" style="grid-column:2;grid-row:2 / span 3"><img src="'+esc(characterArt(c))+'"'+heroArtFallbackAttrs(c)+' alt="'+esc(clsName(c))+'" loading="eager"><small>'+esc(c.name)+' · УР. '+Number(c.level||1)+'</small></div>';
  const candidates=(c.bag||[]).filter(item=>{const itemClass=item?.classId||item?.class_id,eligible=!!(item&&item.type==="equipment"&&!item.legacyEquipment&&item.stats&&item.rarity&&(!itemClass||itemClass===c.classId));return eligible&&(bagPurposeFilter!=="salvage"||engine.canSalvageItem(c.id,item.id).allowed);});
   const bagMarkup=candidates.length?candidates.map(item=>{
   return '<article class="tb-equipment-choice" style="flex-wrap:wrap"><div class="tb-equipment-choice-art" data-refine-glow="'+equipmentRefineGlowTier(item.refine)+'">'+inventoryIconHtml(item,true)+'</div><div class="tb-equipment-choice-copy"><b>'+esc(itemBagTitle(item))+'</b><small>'+esc(item.rarity)+' · ур. '+Number(item.itemLevel||1)+' · '+esc(item.slot||"экипировка")+(item.locked?' · 🔒':'')+'</small><div class="tb-equipment-choice-comparison">'+'<span class="tb-gear-delta is-even">Точный расчёт при выборе</span>'+'</div></div><div class="tb-equipment-choice-actions" style="display:flex;align-items:center;gap:6px;flex:0 0 auto;max-width:100%;flex-wrap:wrap;justify-content:flex-end"><button type="button" data-item-select="'+esc(item.id)+'">СРАВНИТЬ</button><button type="button" data-salvage="'+esc(item.id)+'" '+(!engine.canSalvageItem(c.id,item.id).allowed?'disabled':'')+'>РАЗОБРАТЬ</button></div></article>';
  }).join(""):'<p class="tb-equipment-empty">'+("В рюкзаке пока нет подходящих предметов.")+'</p>';
  const gearPurposeMarkup='<div class="tb-bag-filter-panel"><div class="tb-bag-filter-group"><small>СПИСОК ПРЕДМЕТОВ</small><div class="tb-gear-filter tb-bag-filters"><button type="button" data-bag-purpose="all" class="'+(bagPurposeFilter==="all"?"active":"")+'">ВСЕ ПРЕДМЕТЫ</button><button type="button" data-bag-purpose="salvage" class="'+(bagPurposeFilter==="salvage"?"active":"")+'">МОЖНО РАЗОБРАТЬ</button></div></div></div>';
  const selectedGear=(c.gear||[]).find(item=>item&&item.id===selectedItemId)||(!parts?candidates.find(item=>item.id===selectedItemId):null);
  const equippedGear=!!selectedGear&&(c.gear||[]).some(item=>item?.id===selectedGear.id);
  const selectedStones=selectedGear?matchingStonesForItem(c,selectedGear):[];
  const selectedSockets=selectedGear?installedGemsOf(selectedGear):[];
  const openSocket=!!(selectedGear&&(Number(selectedGear.socketsAvailable)||0)>selectedSockets.length);
  const chiselCount=(c.bag||[]).filter(item=>item.type==="chisel").reduce((n,item)=>n+Math.max(1,Number(item.quantity)||1),0);
  const refineCount=(c.bag||[]).filter(item=>item.type==="refine_stone").reduce((n,item)=>n+Math.max(1,Number(item.quantity)||1),0);
  const gemPicker=selectedGear&&stonePickerItemId===selectedGear.id&&openSocket?equipmentStonePicker(c,selectedGear,selectedStones):"";
  const gearStatsMarkup=selectedGear?'<div class="tb-item-stats">'+Object.entries(effectiveEquipmentStats(selectedGear)).filter(([,value])=>Number(value)!==0).map(([key,value])=>{const statLabels={attack:"ФИЗ. УРОН",defense:"ЗАЩ",health:"ОЗ",crit:"ШАНС КРИТА",critDamage:"КРИТ. УРОН",damageBonus:"УРОН",healthPercent:"ОЗ %",evasion:"УКЛОН",spellPower:"МАГ. УРОН",fireDamage:"ОГОНЬ",iceDamage:"ЛЁД",darkDamage:"ТЬМА"};const percent=["crit","critDamage","damageBonus","healthPercent","evasion","dodge","attackSpeed"].includes(key),formatted=percent?(Number(value)*100).toFixed(1)+"%":Math.round(Number(value));return '<span><b>'+esc(statLabels[key]||key)+'</b> '+(Number(value)>0?"+":"")+formatted+'</span>';}).join("")+'</div>':"";
  const gearDetail=selectedGear?'<dialog class="tb-item-detail-overlay" aria-label="Улучшение экипировки" data-item-modal-id="'+esc(selectedGear.id)+'"><section class="tb-item-detail-sheet"><button type="button" class="tb-item-detail-close" data-item-select="">×</button><div class="tb-item-detail-art" data-refine-glow="'+equipmentRefineGlowTier(selectedGear.refine)+'">'+inventoryIconHtml(selectedGear,true)+'</div><h3>'+esc(itemBagTitle(selectedGear))+'</h3><p class="tb-item-detail-description">'+esc(selectedGear.rarity||"Экипировка")+' · уровень предмета '+Number(selectedGear.itemLevel||1)+'</p>'+itemProtectionControl(selectedGear)+uniqueEquipmentMarkup(selectedGear)+(selectedGear.description||selectedGear.desc?'<p class="tb-item-detail-lore">'+esc(selectedGear.description||selectedGear.desc)+'</p>':'')+(equippedGear?"":equipmentPreviewPanel(c,{kind:"equip",itemId:selectedGear.id},"ЕСЛИ НАДЕТЬ"))+(equippedGear?'<button type="button" class="tb-gear-unequip-action" data-unequip-slot="'+(c.gear||[]).indexOf(selectedGear)+'">СНЯТЬ ПРЕДМЕТ</button>':'<button type="button" data-equip="'+esc(selectedGear.id)+'" '+(!engine.equipmentSlotAvailable(c,selectedGear)?'disabled':'')+'>'+(engine.equipmentSlotAvailable(c,selectedGear)?'НАДЕТЬ ПРЕДМЕТ':'С '+engine.equipmentSlotUnlockLevel(selectedGear)+' УРОВНЯ')+'</button>')+gearStatsMarkup+equipmentPreviewPanel(c,{kind:"refine",itemId:selectedGear.id},"ЗАТОЧКА")+reforgePanelMarkup(c,selectedGear)+'<div class="tb-gear-upgrade-actions"><div><b>ЗАТОЧКА +'+Number(selectedGear.refine||0)+'</b><small>Камней заточки: '+refineCount+'</small><button type="button" data-refine-item="'+esc(selectedGear.id)+'" '+(!refineCount||lockedRefineBlocked(c,selectedGear)||Number(selectedGear.refine||0)>=Number(balance.equipment.refine_max)?"disabled":"")+'>ЗАТОЧИТЬ</button></div><div><b>ГНЕЗДА · '+selectedSockets.length+'/'+Number(selectedGear.socketsAvailable||0)+'</b><small>Долота: '+chiselCount+'</small><button type="button" data-add-socket="'+esc(selectedGear.id)+'" '+(!chiselCount||Number(selectedGear.socketsAvailable||0)>=Number(balance.equipment.max_sockets)?"disabled":"")+'>ГНЕЗДО · 1 ДОЛОТО</button></div></div>'+(selectedSockets.length?'<div class="tb-installed-gems"><b>УСТАНОВЛЕННЫЕ КАМНИ</b>'+selectedSockets.map((gem,index)=>'<div class="tb-installed-gem"><span><strong>'+esc(gem.stoneType?.name||gem.stoneType?.branch_id||"Камень")+'</strong><small>Уровень '+Number(gem.level||1)+'</small></span><button type="button" data-extract-gem="'+esc(selectedGear.id)+'" data-gem-index="'+index+'">ИЗВЛЕЧЬ</button></div>').join("")+'</div>':'')+(openSocket&&selectedStones.length?'<button type="button" data-stone-picker="'+esc(selectedGear.id)+'">'+(stonePickerItemId===selectedGear.id?"СКРЫТЬ КАМНИ":"ВСТАВИТЬ КАМЕНЬ")+'</button>':openSocket?'<p class="tb-equipment-empty">Подходящих камней специализации в рюкзаке нет.</p>':'')+gemPicker+refinementHistoryMarkup(c,selectedGear.id)+'</section></dialog>':"";
  if(parts)return{gearDetail,setPanel,cardBonusPanel,setPieces,slots,names};
  return '<section class="tb-equipment-screen"><header class="tb-equipment-heading" aria-label="Экипировка класса"><div><small>Снаряжение героя</small><h2>СНАРЯЖЕНИЕ</h2><p>С 2 ур. — оружие, нагрудник, вторая рука; с 4 — шлем, сапоги, перчатки; с 8 — украшения и пояс. Сравнивай и надевай новые предметы.</p></div><div class="tb-equipment-heading-actions" style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;justify-content:flex-end"><button type="button" data-action="equip-best" '+(c.level<2?"disabled":"")+'>АВТОЭКИПИРОВКА</button><button type="button" data-action="salvage-gray">РАЗОБРАТЬ СЕРЫЕ</button></div></header><div class="tb-equipment-overview"><div><small>БОЕВАЯ МОЩЬ</small><b>'+Number(engine.combatPower(c)||0).toLocaleString('ru-RU')+'</b></div><div><small>НАДЕТО</small><b>'+slots.filter(Boolean).length+' / 9</b></div><div><small>КОМПЛЕКТ</small><b>'+setPieces+' / 9</b></div></div><div class="tb-paper-doll-grid">'+slotMarkup+heroMarkup+'</div>'+setPanel+cardBonusPanel+refinementHistoryMarkup(c)+gearPurposeMarkup+'<section class="tb-equipment-bag"><h3>ПРЕДМЕТЫ ДЛЯ ЭКИПИРОВКИ <span>'+candidates.length+'</span></h3>'+bagMarkup+'</section><button type="button" class="tb-equipment-open-bag" data-tab="bag" >ПЕРЕЙТИ В РЮКЗАК</button>'+gearDetail+'</section>';
 }
 
  function discoveryIconHtml(kind,row){
  if(kind==="equipment"){const item={type:"equipment",classId:row.classId,rarity:row.rarity,slot:row.slot,branchId:row.branchId||null,weaponType:row.variant||undefined,offhandType:row.variant||undefined,stats:{}};return inventoryIconHtml(item,true);}
  if(kind==="cards"&&Object.prototype.hasOwnProperty.call(CARD_DATABASE,row.id))return '<img src="'+esc(cardArtPath(CARD_DATABASE[row.id]))+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=&#39;./assets/cards/strike.png&#39;">';
  if(kind==="relics"&&Object.prototype.hasOwnProperty.call(engine.RELICS_DATABASE||{},row.id))return relicIconHtml(engine.RELICS_DATABASE[row.id]);
  if(kind==="item")return '<img src="./assets/item-art/10-materials/04-keys-chests/C19_10_golden_chest.png" alt="" loading="lazy" decoding="async">';
  return '<span aria-hidden="true">▣</span>';
 }
 function equipmentCollectionJournalMarkup(c){
   const snapshot=engine.getEquipmentCollection(c.id),classes=balance.classes.classes||{},ids=Object.keys(classes),selected=ids.includes(equipmentCollectionClassFilter)?equipmentCollectionClassFilter:c.classId;
   equipmentCollectionClassFilter=selected;
   const rarities=snapshot.rarities||["Обычная","Редкая","Эпическая","Легендарная","Богоподобная"],slots=[["weapon","Оружие"],["chest","Броня"],["head","Шлем"],["boots","Ботинки"],["hands","Перчатки"],["amulet","Амулет"],["offhand","Вторая рука"],["ring","Кольцо"],["belt","Пояс"]];
   const classData=snapshot.classes?.[selected]||{name:classes[selected]?.name||selected,slots:{}},found=rarities.reduce((sum,rarity)=>sum+(Number(classData.slots?.[rarity]?.collected)||0),0),max=rarities.length*slots.length;
   const classTabs=ids.map(id=>'<button type="button" data-collection-class="'+esc(id)+'" class="'+(id===selected?'is-active':'')+'">'+esc(classes[id]?.name||id)+'</button>').join("");
   const rows=rarities.map(rarity=>{
    const cells=slots.map(([slot,label])=>{
     const key=[selected,rarity,slot].join("|"),entry=snapshot.entries?.[key],item=entry?{...entry,id:"journal-"+key,type:"equipment",classId:selected,branchId:entry.branchIds?.[0]||null,rarity,slot,weaponType:entry.variants?.[0]||undefined,offhandType:entry.variants?.[0]||undefined,stats:{}}:null;
     return '<article class="tb-equip-journal-cell '+(entry?'is-found':'is-hidden')+' rarity-'+rarityClass(rarity)+'"><span class="tb-equip-journal-art">'+(item?inventoryIconHtml(item,true):'<b>?</b>')+'</span><span class="tb-equip-journal-copy"><b>'+label+'</b><small>'+rarity+'</small><em>'+(entry?'ОТКРЫТО':'НЕ НАЙДЕНО')+'</em></span>'+(entry&&entry.variants?.length>1?'<i class="tb-equip-journal-variants">'+entry.variants.length+' вида</i>':'')+'</article>';
    }).join("");
    const progress=Number(classData.slots?.[rarity]?.collected)||0;
    return '<section class="tb-equip-journal-tier"><header><b>'+rarity+'</b><span>'+progress+' / 9</span></header><div class="tb-equip-journal-grid">'+cells+'</div></section>';
   }).join("");
   const total=Number(snapshot.collected)||0,grand=Number(snapshot.total)||315,percent=grand?Math.floor(total/grand*100):0;
   return '<section class="tb-equip-journal"><button type="button" class="tb-collection-book-link" data-action="open-discoveries">КНИГА ОТКРЫТИЙ</button><header class="tb-equip-journal-head"><div><small>АРХИВ СОБРАННОГО СНАРЯЖЕНИЯ</small><h2>КОЛЛЕКЦИЯ ЭКИПИРОВКИ</h2><p>Запись остаётся в журнале, даже если предмет разобран или больше не хранится в рюкзаке.</p></div><strong>'+total+'<small> / '+grand+'</small><em>'+percent+'%</em></strong></header><div class="tb-equip-journal-progress"><i style="width:'+percent+'%"></i></div><nav class="tb-equip-journal-classes">'+classTabs+'</nav><div class="tb-equip-journal-class-progress"><b>'+esc(classData.name||selected)+'</b><span>'+found+' / '+max+' предметов по редкости</span></div>'+rows+'</section>';
  }
  let presetPreviewId=null;
  function equipmentPresetsMarkup(c){
   const presets=engine.getEquipmentPresets(c.id)||[],branchId=typeof c.branch==="object"?(c.branch?.id||c.branch?.branchId):c.branch,branchName=(classData(c).branches||[]).find(entry=>entry.id===branchId)?.name||"Без специализации";
   const decks=ensureCardDecks(c),slotNames=["Оружие","Броня","Шлем","Ботинки","Перчатки","Ожерелье","Вторая рука","Кольцо","Пояс"],items=[...(c.gear||[]).filter(Boolean),...(c.bag||[])];
   const cards=presets.length?presets.map(preset=>{
    const branch=(classData(c).branches||[]).find(entry=>entry.id===preset.branchId)?.name||"Без специализации",linked=linkedPresetDeck(c,preset),canApply=!!preset.canApply&&linked.valid,reason=preset.reason||linked.reason,slots=(preset.slots||[]).filter(Boolean).length,current=!!preset.current&&linked.valid;
    const icons=slotNames.map((label,index)=>{const id=preset.slots?.[index],item=id&&items.find(entry=>String(entry?.id)===String(id)),bad=!preset.ready?.[index];const status=bad?preset.errors?.[index]||"Недоступно":item?itemBagTitle(item)+(item.refine?" +"+item.refine:""):"Пустой слот";return '<span class="'+(item?'is-filled ':'')+(bad?'is-missing':'')+'" title="'+esc(label+": "+status)+'" aria-label="'+esc(label+": "+status)+'">'+(item?relicIconHtml(item,item.slot,'tb-preset-item-icon'):bad?'!':'·')+'</span>';}).join("");
    const deckLabel=preset.deckId?linked.deck?.name||"Недоступная колода":"Только экипировка";
    return '<article class="tb-equip-preset-card '+(!canApply?'is-incomplete ':'')+(current?'is-current':'')+'" data-preset-id="'+esc(preset.id)+'"><div class="tb-equip-preset-card-head"><span class="tb-equip-preset-emblem">✦</span><div><b>'+esc(preset.name)+'</b><small>'+esc(branch)+' · '+slots+' / 9 предметов'+(current?' · ВЫБРАН':'')+'</small></div><button type="button" data-preset-delete="'+esc(preset.id)+'" aria-label="Удалить набор '+esc(preset.name)+'">×</button></div><div class="tb-equip-preset-slots">'+icons+'</div><p class="tb-preset-linked-deck"><b>КОЛОДА НА СЛЕДУЮЩИЙ ЗАБЕГ</b><br>'+esc(deckLabel)+'</p><p>'+esc(reason||(current?"Набор уже надет и выбран.":"Комплект готов. Снаряжение сменится сразу, текущая боевая колода не меняется."))+'</p>'+(canApply&&!current?'<button type="button" class="tb-preset-preview-btn" data-preset-preview="'+esc(preset.id)+'">СРАВНИТЬ ХАРАКТЕРИСТИКИ</button>':'')+(presetPreviewId===preset.id&&canApply?equipmentPreviewPanel(c,{kind:"preset",presetId:preset.id},"ПОСЛЕ СМЕНЫ НАБОРА"):"")+'<button type="button" data-preset-apply="'+esc(preset.id)+'" '+(canApply&&!current?'':'disabled')+'>'+(current?'✓ ВЫБРАН':'ПРИМЕНИТЬ НАБОР')+'</button></article>';
   }).join(""):'<p class="tb-equip-presets-empty">Сохранённых наборов пока нет. Надень нужные предметы и сохрани первый набор.</p>';
   const locked=c.level<10,setDeckOptions='<option value="">Только экипировка</option>'+decks.list.map(deck=>{const check=validateCardDeck(c,deck);return '<option value="'+esc(deck.id)+'" '+(!check.valid?'disabled':decks.equipped===deck.id?'selected':'')+'>'+esc(deck.name)+(check.valid?'':' · требуется 15 карт')+'</option>';}).join("");
   return '<section class="tb-equip-presets"><header><div><small>СНАРЯЖЕНИЕ И КОЛОДЫ</small><h2>МОИ НАБОРЫ</h2><p>До пяти комплектов для своего класса и специализации. Смена ветки не выполняется автоматически.</p></div><strong>'+presets.length+' / 5</strong></header><div class="tb-equip-presets-current"><span>ТЕКУЩАЯ СПЕЦИАЛИЗАЦИЯ</span><b>'+esc(branchName)+'</b><small>Снаряжение меняется между боями. Колода действует со следующего забега. Предметы и их улучшения не копируются.</small></div><div class="tb-equip-presets-create"><label for="tbEquipPresetName">НАЗВАНИЕ НАБОРА</label><div><input id="tbEquipPresetName" type="text" maxlength="22" data-preset-name placeholder="Например: Босс / Фарм / Защита" '+(locked?'disabled':'')+'><button type="button" data-preset-save '+(locked?'disabled':'')+'>СОХРАНИТЬ ТЕКУЩИЙ</button></div><label for="tbPresetDeck">КОЛОДА ДЛЯ СЛЕДУЮЩЕГО ЗАБЕГА</label><select id="tbPresetDeck" data-preset-deck '+(locked?'disabled':'')+'>'+setDeckOptions+'</select><small>Сохранение под тем же названием обновляет комплект после подтверждения. Максимум — 5.</small></div><div class="tb-equip-presets-list">'+cards+'</div>'+(locked?'<p class="tb-equip-presets-lock">Пресеты откроются после 10 уровня персонажа.</p>':'')+'</section>';
  }

function cardMerchantPrice(card){return ({common:100,rare:180,epic:300,legendary:500})[String(card?.rarity||"common").toLowerCase()]||100;}
 function cardMerchantMarkup(c){
  const unlocked=new Set(unlockedCardIds());
  const cards=Object.values(CARD_DATABASE).filter(card=>card&&card.type!=="curse"&&card.type!=="status"&&!card.effects?.unplayable&&(card.classId==="common"||!card.classId||card.classId===c.classId)).sort((a,b)=>({common:0,rare:1,epic:2,legendary:3}[a.rarity]??0)-({common:0,rare:1,epic:2,legendary:3}[b.rarity]??0)||String(a.name).localeCompare(String(b.name),"ru"));
  return '<section class="tb-card-merchant-rebuild"><header><div><small>ТОРГОВЕЦ БАШНИ</small><h3>КАРТЫ ДЛЯ КОЛОДЫ</h3><p>Покупай постоянные открытия для своего класса. Уже открытые карты доступны в библиотеке.</p></div><strong>'+Number(c.silver||0)+'<small>СЕРЕБРА</small></strong></header><div class="tb-card-merchant-grid">'+cards.map(card=>{const owned=unlocked.has(card.id),price=cardMerchantPrice(card),image=cardArtPath(card);return '<article class="tb-card-merchant-item '+(owned?'is-owned':'')+'"><div class="tb-card-merchant-art"><img src="'+esc(image)+'" alt="" loading="lazy" onerror="this.onerror=null;this.src=\'./assets/cards/strike.png\'"></div><div class="tb-card-merchant-copy"><b>'+esc(card.name)+'</b><small>'+esc(String(card.rarity||"common").toUpperCase())+' · '+esc(card.classId==="common"?"ОБЩАЯ":clsName(c))+'</small><p>'+esc(card.description||"Боевой приём для колоды")+'</p></div><button type="button" data-card-purchase="'+esc(card.id)+'" '+(owned||Number(c.silver)<price?"disabled":"")+'>'+(owned?"УЖЕ ОТКРЫТА":"КУПИТЬ · "+price)+'</button></article>';}).join("")+'</div></section>';
 }
 function pushPermissionLabel(){
  if(typeof Notification==="undefined")return "Этот браузер не поддерживает системные уведомления";
  if(Notification.permission==="granted")return "Разрешение браузера получено";
  if(Notification.permission==="denied")return "Уведомления запрещены в настройках браузера";
  return "Разреши уведомления, чтобы получать важные события";
 }
 const TB_PUSH_VAPID_PUBLIC_KEY="";
 function isIosDevice(){
  const ua=navigator.userAgent||"";
  return /iPhone|iPad|iPod/i.test(ua)||(navigator.platform==="MacIntel"&&Number(navigator.maxTouchPoints)>1);
 }
 function isInstalledHomeScreenApp(){
  return navigator.standalone===true||!!window.matchMedia?.("(display-mode: standalone)").matches;
 }
 function decodePushApplicationKey(value){
  const base64=String(value||"").replace(/-/g,"+").replace(/_/g,"/");
  const padded=base64+"=".repeat((4-base64.length%4)%4);
  const raw=atob(padded);
  return Uint8Array.from(raw,char=>char.charCodeAt(0));
 }
 function requestPushNotifications(){
  if(!window.isSecureContext||typeof Notification==="undefined"||!("serviceWorker" in navigator)){
   notify("Для уведомлений нужен поддерживающий их браузер и защищённое HTTPS-подключение");
   return;
  }
  if(isIosDevice()&&!isInstalledHomeScreenApp()){
   notify("На iPhone сначала добавь Towerbound на экран «Домой», открой игру её значком и повтори запрос");
   return;
  }
  if(Notification.permission==="denied"){
   notify("Уведомления запрещены. Разреши их в системных настройках браузера или приложения");
   render();
   return;
  }
  const permissionRequest=Notification.permission==="granted"?Promise.resolve("granted"):Notification.requestPermission();
  permissionRequest.then(async permission=>{
   if(permission!=="granted"){
    try{engine.saveSettings({push_notifications:false,push_permission:permission});save();render();}catch(_){}
    notify("Разрешение на уведомления не получено");
    return;
   }
   try{
    const registration=await navigator.serviceWorker.register("./service-worker.js",{scope:"./",updateViaCache:"none"});
    await navigator.serviceWorker.ready;
    let subscription=null;
    if(registration.pushManager){
     subscription=await registration.pushManager.getSubscription();
     if(!subscription&&TB_PUSH_VAPID_PUBLIC_KEY){
      subscription=await registration.pushManager.subscribe({
       userVisibleOnly:true,
       applicationServerKey:decodePushApplicationKey(TB_PUSH_VAPID_PUBLIC_KEY)
      });
     }
    }
    const patch={push_notifications:true,push_permission:"granted",push_worker_registered:true};
    if(subscription)patch.push_subscription=subscription.toJSON();
    engine.saveSettings(patch);
    save();
    render();
    notify(subscription
     ?"Уведомления разрешены. Это устройство подписано на получение уведомлений"
     :"Разрешение получено, фоновый обработчик подключён. Подписку и отправку с сервера настроим отдельно");
   }catch(error){
    notify(error?.message||"Не удалось подключить службу уведомлений");
   }
  }).catch(error=>notify(error?.message||"Не удалось запросить разрешение на уведомления"));
 }
 function openBattleSettings(){
  const open=document.getElementById("tbBattleSettings");
  if(open){open.remove();return;}
  const sound=settings().sound_enabled!==false;
  const node=document.createElement("div");
  node.id="tbBattleSettings";node.className="tb-battle-settings-backdrop";
  node.innerHTML='<section class="tb-battle-settings-card" role="dialog" aria-label="Настройки боя"><h3>НАСТРОЙКИ БОЯ</h3><button type="button" data-bs="sound">Звук: '+(sound?"включён":"выключен")+'</button><button type="button" data-bs="speed">Скорость: '+(battle?.fastBattle?"×2":"×1")+'</button><button type="button" data-bs="close">Закрыть</button></section>';
  node.addEventListener("click",event=>{
    const button=event.target.closest("[data-bs]");
    if(!button){if(event.target===node)node.remove();return;}
    const kind=button.dataset.bs;
    node.remove();
    if(kind==="sound"){engine.saveSettings({sound_enabled:!sound});save();render();notify(sound?"Звук выключен":"Звук включён");}
    else if(kind==="speed"&&battle){toggleBattleSpeed();}
  });
  document.body.appendChild(node);
}
 function diagnosticFlags(mode){
  const cloud=window.TowerboundCloud?.recoveryStatus?.(),online=window.TowerboundOnline?.recoveryStatus?.(),c=live();
  // Compare only in this owning runtime. Nothing from the canonical save is
  // passed into the journal/report. No writes, load/restore, or forced sync.
  let localCommitted=false;
  try{localCommitted=engine?.state?localStorage.getItem("tb-rpg-v2")===JSON.stringify(engine.state):diagnosticBootFailed&&!diagnosticLocalWriteObserved;}catch(_){}
  const rewardPending=!!(c?.pendingCardReward?.length||c?.run?.pendingRelicChoices?.length||c?.run?.bonusReward||c?.run?.pendingEchoStage||postBattleSummary?.ready||document.querySelector(".tb-victory-overlay,.card-reward-overlay,.tb-relic-reward-overlay,.tb-map-event-overlay,.tb-loot-overlay"));
  // Recovery UI is in the account screen. Never reconstruct a live combat or
  // temporary arena, nor change an actor/selection/queue as a side effect.
  return{runtimeReady:!!engine,bootFailed:diagnosticBootFailed,localCommitted,localSaveFailed:diagnosticLocalSaveFailed,
   cardPending:!!pendingCardAction||pendingCardTimer!==null,enemyPending:!!(enemyTurnTicket||battle?.enemyQueueState)||pendingTimer!==null,
   battleBusy:!!battle,temporarySession:!!(trainingSession||guildRaid||dailyBossSession||towerFloorSession),
   autoReplay:!!(autoReplaySession||c?.run?.stage?.autoReplay),expeditionStarting:!!expeditionBattleStarting,pvpPending:!!pvpSearchOperation,
   rewardPending,commitPending:!!(dialogOpen||activityScreen||diagnosticRecoveryBusy||(mode==="rerender"&&(screen!=="profile"||profileTab!=="account"||!c))),
   cloudKnown:cloud?.known===true&&online?.known===true,cloudDirty:cloud?.dirty,cloudSyncing:cloud?.syncing,cloudRestoring:cloud?.restoring,
   cloudConflict:cloud?.conflict,authBusy:cloud?.authBusy===undefined?undefined:!!(cloud.authBusy||document.querySelector("#tbCloudOverlay.open")),onlinePending:online?.pending,hidden:!!document.hidden};
 }
 function diagnosticPanelMarkup(startup=false){
  if(!window.TowerboundErrorJournal)return"";
  const count=window.TowerboundErrorJournal.entries().length;
  return '<details class="tb-diagnostic-panel" '+(startup?'open':'')+' style="margin:12px 0;padding:10px;border:1px solid #8e754a;border-radius:8px;color:#eadbbd;background:#131015"><summary style="cursor:pointer;font-weight:800">Диагностика · '+count+'</summary><p style="font:12px/1.4 system-ui">Локальный журнал кодов ошибок. Без паролей, токенов, адресов и содержимого сохранений. Никуда не отправляется.</p><div style="display:grid;gap:6px"><button type="button" data-diagnostic-action="report">Показать отчёт</button><button type="button" data-diagnostic-action="copy">Скопировать отчёт</button>'+(startup?'':'<button type="button" data-diagnostic-action="rerender">Обновить интерфейс</button><button type="button" data-diagnostic-action="reload">Перезагрузить страницу</button>')+'</div><p data-diagnostic-status role="status" style="font:12px/1.4 system-ui;color:#e8c585">Восстановление возможно только после завершения действий и сохранения.</p><textarea data-diagnostic-report readonly hidden rows="7" aria-label="Безопасный диагностический отчёт" style="box-sizing:border-box;width:100%;font:12px/1.3 monospace;color:#e4dbc9;background:#080b10;resize:vertical"></textarea></details>';
 }
 function diagnosticReason(reason){
  if(reason==="LOCAL_NOT_COMMITTED"||reason==="localSaveFailed")return"Сохранение ещё не подтверждено. Прогресс не изменён.";
  if(reason==="cloudConflict")return"Сначала завершите выбор облачного сохранения.";
  if(["cloudDirty","cloudSyncing","cloudRestoring","authBusy","onlinePending"].includes(reason))return"Дождитесь завершения синхронизации.";
  if(reason==="RECOVERY_FAILED")return"Не удалось обновить интерфейс. Повторного сброса или перезагрузки не было.";
  if(reason==="STATUS_UNKNOWN"||reason==="RUNTIME_UNAVAILABLE")return"Безопасность восстановления пока не подтверждена.";
  return"Завершите текущее действие или получение награды. Прогресс не изменён.";
 }
 function handleDiagnosticAction(action){
  const api=window.TowerboundErrorJournal;if(!api)return;
  const panel=root.querySelector(".tb-diagnostic-panel"),status=panel?.querySelector("[data-diagnostic-status]"),report=panel?.querySelector("[data-diagnostic-report]");
  const say=text=>{if(status?.isConnected)status.textContent=text;};
  if(action==="report"||action==="copy"){
   const value=api.formatReport();if(report){report.hidden=false;report.value=value;}
   if(action==="report"){say("Отчёт показан. Отправка не выполнялась.");return;}
   const fallback=()=>{if(report?.isConnected){report.hidden=false;report.focus();report.select();}say("Скопируйте выделенный отчёт вручную.");};
   try{if(!navigator.clipboard?.writeText){fallback();return;}Promise.resolve(navigator.clipboard.writeText(value)).then(()=>say("Безопасный отчёт скопирован."),fallback);}catch(_){fallback();}return;
  }
  if(action!=="rerender"&&action!=="reload")return;
  const result=api.attemptRecovery(action,()=>diagnosticFlags(action),{
   rerender:()=>{diagnosticRecoveryBusy=true;try{render();}finally{diagnosticRecoveryBusy=false;}},
   reload:()=>window.location.reload()
  });
  if(!result.allowed){api.record(result.reason==="RECOVERY_FAILED"?"RECOVERY_RENDER_FAILED":"RECOVERY_BLOCKED",{screen:diagnosticBootFailed?"boot":screen});say(diagnosticReason(result.reason));return;}
  if(action==="rerender"){const next=root.querySelector(".tb-diagnostic-panel");if(next){next.open=true;const el=next.querySelector("[data-diagnostic-status]");if(el)el.textContent="Интерфейс обновлён. Прогресс не сбрасывался.";}}
 }
function cardAppearanceMarkup(){
  const rows=engine?.cardAppearanceOptions?.()||[],card=CARD_DATABASE.strike;if(!rows.length||!card)return "";
  return '<section class="tb-card-appearance" aria-label="Оформление карт"><h3>ОФОРМЛЕНИЕ КАРТ</h3><p>Для всех героев аккаунта · только внешний вид. Урон, редкость и стоимость не меняются.</p><div class="tb-card-appearance-grid">'+rows.map(row=>{
   const disabled=!row.available||row.active,action=row.owned?"data-card-appearance-equip":"data-card-appearance-unlock",label=row.active?"ВЫБРАНО":row.owned?"ПРИМЕНИТЬ":row.available?"ОТКРЫТЬ":"ЭТАЖ "+row.requiredFloor;
   return '<article class="tb-card-appearance-option'+(row.active?' is-active':'')+'"><div class="tb-card-appearance-preview rarity-'+esc(card.rarity||"common")+'" data-preview-skin="'+esc(row.id)+'"><img src="'+esc(cardArtPath(card))+'" alt="" loading="lazy"><span class="tb-card-appearance-preview-cost">'+Number(card.cost||0)+'</span><b>'+esc(card.name)+'</b></div><span class="tb210-card-gallery-back" data-v210-back="'+esc(row.id)+'" aria-hidden="true"></span><strong>'+esc(row.name)+'</strong><small>'+(row.id==="classic"?"Всегда доступно":row.owned?"В коллекции":"Пройди этаж "+row.requiredFloor)+'</small><button type="button" '+action+'="'+esc(row.id)+'" aria-pressed="'+(row.active?'true':'false')+'" '+(disabled?'disabled':'')+'>'+label+'</button></article>';
  }).join("")+'</div></section>';
 }
function accountSettingsMarkup(){
  const prefs=settings(),volumeLevel=Math.round(Math.max(0,Math.min(1,Number(prefs.volume_master??1)))*5);
  const permission=typeof Notification==="undefined"?"unsupported":Notification.permission;
  const toggle=(key,label,description)=>'<label class="tb-account-setting"><span><b>'+label+'</b><small>'+description+'</small></span><input type="checkbox" data-setting="'+key+'" '+(prefs[key]===false?'':'checked')+'></label>';
  const pushButtonLabel=permission==="granted"?"ПРОВЕРИТЬ ПОДКЛЮЧЕНИЕ УВЕДОМЛЕНИЙ":"РАЗРЕШИТЬ УВЕДОМЛЕНИЯ БРАУЗЕРА";
  return '<section class="tb-account-settings"><header><small>ПЕРСОНАЛИЗАЦИЯ</small><h3>НАСТРОЙКИ ИГРЫ</h3><p>Параметры сохраняются вместе с аккаунтом и прогрессом.</p></header><label class="tb-account-setting tb-account-volume" for="tbMasterVolume"><div class="tb-account-volume-head"><span><b>Общая громкость</b><small>Громкость музыки и звуковых эффектов</small></span><output data-volume-output for="tbMasterVolume">'+volumeLevel+' / 5</output></div><input id="tbMasterVolume" type="range" min="0" max="5" step="1" data-setting="volume_master" value="'+volumeLevel+'" aria-label="Общая громкость от 0 до 5"><div class="tb-account-volume-scale" aria-hidden="true"><span>0</span><span>1</span><span>2</span><span>3</span><span>4</span><span>5</span></div></label><label class="tb-account-setting tb-account-volume"><span><b>Громкость музыки</b></span><input type="range" min="0" max="1" step="0.05" data-setting="volume_music" aria-label="Громкость музыки" value="'+Math.max(0,Math.min(1,Number(prefs.volume_music??.7)))+'"></label><label class="tb-account-setting tb-account-volume"><span><b>Громкость эффектов</b></span><input type="range" min="0" max="1" step="0.05" data-setting="volume_effects" aria-label="Громкость эффектов" value="'+Math.max(0,Math.min(1,Number(prefs.volume_effects??.8)))+'"></label><button type="button" class="tb-mute-toggle" data-action="toggle-mute">'+(prefs.sound_enabled===false?'ЗВУК ВЫКЛ':'ЗВУК ВКЛ')+'</button>'+toggle("sound_enabled","Звуковые эффекты","Звуки карт, ударов и действий")+toggle("music_enabled","Музыка","Фоновая музыка башни")+hapticSettingMarkup(prefs)+toggle("auto_pause_on_blur","Пауза при сворачивании","Автоматически приостанавливать бой при выходе из игры")+toggle("disable_screen_shake","Без тряски экрана","Отключить тряску при сильных ударах")+toggle("clean_ui","Компактный интерфейс","Уменьшить декоративные элементы")+'<button type="button" class="tb-account-notifications" data-action="push-notifications">'+pushButtonLabel+'</button><small class="tb-account-push-state" data-push-state aria-live="polite">'+pushPermissionLabel()+'</small><small class="tb-account-push-help">На iPhone добавь игру на экран «Домой» и открывай её значком. Для отправки уведомлений с сервера позже подключим ключ и подписку устройства.</small><button type="button" class="tb-account-character-select" data-action="return-character-select" style="display:block;width:100%;margin:18px 0 6px;padding:14px 16px;border:1px solid #b88a4d;border-radius:7px;background:linear-gradient(135deg,#3b2630,#17131b);color:#f4d59a;font:700 12px Cinzel,Georgia,serif;letter-spacing:.08em;box-shadow:inset 0 0 0 1px #e0b56a22">← ВЕРНУТЬСЯ К ВЫБОРУ ПЕРСОНАЖЕЙ</button>'+cardAppearanceMarkup()+diagnosticPanelMarkup()+'</section>';
 }

 function openProfileTab(tab){
  if(trainingSession)return finishTraining("abort");
  const next=String(tab||"");
  if(!next)return false;
  invDetailOpen=false;
  if(next==="bag"){selectedItemId=null;stonePickerItemId=null;if(bagPurposeFilter==="salvage")bagPurposeFilter="all";}
  if(next==="gear"&&bagPurposeFilter!=="salvage")bagPurposeFilter="all";
  if(next!=="stats")pendingBranchId=null;
  profileTab=next;
  statsOverlayOpen=next==="stats";
  screen="profile";
  render();
  if(next==="talents")setTimeout(drawTierLinks,0);
  return true;
 }
 function sheetTabsMarkup(active){
  const icons={
   stats:'<svg viewBox="0 0 24 24"><path d="M6 3h12l1 5c0 3-3 5-7 5S5 11 5 8Z" fill="#d9a44d" stroke="#ffe0a0" stroke-width="1.2"/><path d="M9 13v4l-2 4h10l-2-4v-4" fill="#3a2412" stroke="#c99a4f" stroke-width="1.4" stroke-linejoin="round"/><path d="M12 3v6" stroke="#7a4a1e" stroke-width="1.4"/></svg>',
   talents:'<svg viewBox="0 0 24 24"><path d="M12 21v-8M12 13 7 9M12 13l5-4M8 9V4M16 9V5M5 7l3 2M19 7l-3 2" fill="none" stroke="#e0b05f" stroke-width="1.6" stroke-linecap="round"/><circle cx="8" cy="4" r="1.6" fill="#c98a3c"/><circle cx="16" cy="5" r="1.6" fill="#c98a3c"/><circle cx="12" cy="21" r="1.4" fill="#8a6a3d"/></svg>',
   gear:'<svg viewBox="0 0 24 24"><path d="m4 4 6 6-2 2-6-6Zm16 0-6 6 2 2 6-6ZM3 20l6-6 1 1-6 6Zm18 0-6-6-1 1 6 6Z" fill="#c9984f" stroke="#f0c987" stroke-width="1.1" stroke-linejoin="round"/></svg>',
   bag:'<svg viewBox="0 0 24 24"><path d="M6 8h12l2 12H4Z" fill="#6a4a24" stroke="#e0b05f" stroke-width="1.5" stroke-linejoin="round"/><path d="M8 8V6a4 4 0 0 1 8 0v2" fill="none" stroke="#e0b05f" stroke-width="1.5"/><path d="M9 13h6" stroke="#f4d79a" stroke-width="1.4" stroke-linecap="round"/></svg>',
   craft:'<svg viewBox="0 0 24 24"><path d="M3 10h12l4-3h2v4l-3 2v3h-4v4H8v-4H6l-3 3Z" fill="#b98641" stroke="#f0c987" stroke-width="1.3" stroke-linejoin="round"/><path d="M6 10V7h7v3" fill="none" stroke="#e0b05f" stroke-width="1.4"/></svg>',
   skills:'<svg viewBox="0 0 24 24"><rect x="5" y="4" width="10" height="14" rx="1.4" fill="#3a2412" stroke="#e0b05f" stroke-width="1.4" transform="rotate(-8 10 11)"/><rect x="9" y="6" width="10" height="14" rx="1.4" fill="#7a3a25" stroke="#f0c987" stroke-width="1.4" transform="rotate(7 14 13)"/></svg>',
   extra:'<svg viewBox="0 0 24 24"><path d="m12 2 2.6 7.4L22 12l-7.4 2.6L12 22l-2.6-7.4L2 12l7.4-2.6Z" fill="#c9984f" stroke="#ffe0a0" stroke-width="1.1" stroke-linejoin="round"/><circle cx="12" cy="12" r="2" fill="#3a1a0c"/></svg>'
  };
  const gearTabs=["gear","bag","collection","presets","relics","stash","merchant"];
  const activeTab=gearTabs.includes(active)?"gear":active;
  const tabs=[["stats","Характеристики"],["talents","Таланты"],["gear","Снаряжение"],["craft","Развитие"],["skills","Колода"],["extra","Дополнительно"]];
  return '<nav class="tb-sheet-tabs" aria-label="Разделы персонажа">'+tabs.map(([k,l])=>'<button type="button" data-tab="'+k+'" class="'+(k===activeTab?'is-active':'')+'"'+(k===activeTab?' aria-current="page"':'')+'><i aria-hidden="true">'+(icons[k]||'')+'</i><span>'+l+'</span></button>').join("")+'</nav>';
 }
 function profileSectionsMarkup(){
  const icon=(src,alt)=>'<span class="tb-profile-hub-emoji" aria-hidden="true"><img src="./assets/ui/sections/'+src+'" alt="'+alt+'" loading="lazy"></span>';
  return '<section class="tb-profile-sections tb-profile-hub"><header><small>УПРАВЛЕНИЕ ГЕРОЕМ</small><h3>РАЗДЕЛЫ ПЕРСОНАЖА</h3></header><div class="tb-profile-hub-links"><button type="button" class="tb-profile-hub-card" data-tab="stats">'+icon('profile-assassin-closeup.jpg','Портрет героя')+'<span class="tb-profile-hub-copy"><b>ХАРАКТЕРИСТИКИ</b><small>Параметры, специализация и сила героя</small></span><span class="tb-profile-hub-arrow">›</span></button><button type="button" class="tb-profile-hub-card" data-tab="talents">'+icon('talents-crystal-tree.jpg','Древо талантов')+'<span class="tb-profile-hub-copy"><b>ТАЛАНТЫ</b><small>Древо талантов и развитие способностей</small></span><span class="tb-profile-hub-arrow">›</span></button><button type="button" class="tb-profile-hub-card" data-tab="skills">'+icon('card-library-floating-cards.jpg','Боевые карты')+'<span class="tb-profile-hub-copy"><b>КОЛОДА</b><small>Библиотека карт и боевые комбинации</small></span><span class="tb-profile-hub-arrow">›</span></button><button type="button" class="tb-profile-hub-card" data-tab="gear">'+icon('profile-armored-knight.jpg','Экипировка героя')+'<span class="tb-profile-hub-copy"><b>СНАРЯЖЕНИЕ</b><small>Слоты героя, новые предметы, рюкзак, коллекция и реликвии</small><span class="tb-profile-hub-subnav"><span role="button" tabindex="0" data-tab="bag">Рюкзак</span><span role="button" tabindex="0" data-tab="relics">Реликвии</span><span role="button" tabindex="0" data-tab="stash">Стеш</span><span role="button" tabindex="0" data-tab="merchant">Торговец картами</span></span></span><span class="tb-profile-hub-arrow">›</span></button><button type="button" class="tb-profile-hub-card" data-tab="craft">'+icon('forge-blacksmith.jpg','Кузница')+'<span class="tb-profile-hub-copy"><b>РАЗВИТИЕ</b><small>Крафт, улучшения и мастерская</small><span class="tb-profile-hub-subnav"><span role="button" tabindex="0" data-tab="speedrun">Спидран</span></span></span><span class="tb-profile-hub-arrow">›</span></button><button type="button" class="tb-profile-hub-card" data-tab="paragon">'+icon('talents-crystal-tree.jpg','Древо Парагона')+'<span class="tb-profile-hub-copy"><b>ПАРАГОН</b><small>Постоянные бонусы характеристик после 100 уровня</small></span><span class="tb-profile-hub-arrow">›</span></button><button type="button" class="tb-profile-hub-card" data-shop-open>'+icon('merchant-emerald-coins.jpg','Магазин')+'<span class="tb-profile-hub-copy"><b>МАГАЗИН БАШНИ</b><small>Зелья, усиления, материалы для кузницы и редкие товары</small></span><span class="tb-profile-hub-arrow">›</span></button></div></section>';
 }
 function deckTitleMarkup(text){
  const name=String(text??"");
  const longest=Math.max(1,...name.split(/\s+/).map(w=>[...w].length));
  const size=Math.min(name.length>14?8.8:10.4,145/longest);
  return '<span class="tb-deck-title-text" style="--title-size:'+size.toFixed(2)+'cqw">'+esc(name)+'</span>';
 }
function deckDescMarkup(text){
  const safe=String(text==null?"":text).replace(/[&<>"']/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[ch]));
  return safe.replace(/(\d+)/g,'<b class="tb-dk-val">$1</b>');
}
// Collection search is a read-only projection of the canonical cards and existing ownership.
const DECK_EFFECT_LABELS={damage:"Урон",block:"Броня",heal:"Лечение",draw:"Добор",energy:"Энергия",poison:"Яд",bleed:"Кровотечение",burn:"Горение",weak:"Слабость",vulnerable:"Уязвимость",strength:"Сила",dexterity:"Ловкость"};
const DECK_EFFECT_FIELDS={damage:["damage","damageAll","damagePerEnergy","damagePerPoison","damagePerBleed","damageMissingHp","bonusDamageIfBlock"],block:["block","shield"],heal:["heal","healPerBleed"],draw:["draw"],energy:["energy"],poison:["poison"],bleed:["bleed"],burn:["burn"],weak:["weak"],vulnerable:["vulnerable"],strength:["strength"],dexterity:["dexterity"]};
function deckOwnedIds(c){const result=new Set(defaultDeckIds(c?.classId)),account=engine.state.account?.unlockedCards;for(const id of Array.isArray(account)?account:[])result.add(id);for(const hero of engine.state.characters||[])for(const id of Array.isArray(hero.unlockedCards)?hero.unlockedCards:[])result.add(id);return result;}
function deckClassScope(c,card){return !!card&&![card.classId,card.class_id].some(value=>value&&value!=="common"&&value!==c?.classId);}
function deckCardCost(card){return card?.costX||card?.isXCost?"X":Math.max(0,Number(card?.cost)||0);}
function deckCardGroup(card){const type=displayCardType(card);return type==="attack"?"attack":type==="defense"?"defense":["skill","power"].includes(type)?"skill":"special";}
function deckCardBranch(card){return card.branchId||card.branch_id||null;}
function deckSearchText(value){return String(value??"").normalize("NFKC").toLocaleLowerCase("ru-RU").replace(/ё/g,"е").replace(/[^\p{L}\p{N}]+/gu," ").trim();}
function deckEffectMatches(card,key){return (DECK_EFFECT_FIELDS[key]||[]).some(field=>Number(card.effects?.[field])>0);}
function filterDeckCards(c,cards,owned,opt={}){
 const set=owned&&typeof owned.has==="function"?owned:new Set(owned||[]),inDeck=opt.inDeck&&typeof opt.inDeck.has==="function"?opt.inDeck:new Set(Array.isArray(opt.inDeck)?opt.inDeck:Object.keys(opt.inDeck||{}).filter(id=>opt.inDeck[id])),tokens=deckSearchText(opt.query).split(" ").filter(Boolean);
 const rarity={common:0,rare:1,epic:2,legendary:3},branch=opt.branch||"all",effect=opt.effect||"all",cost=opt.cost||"all",type=opt.type||"all",availability=opt.availability||"all";
 const currentBranch=typeof c?.branch==="object"?(c.branch?.id||c.branch?.branchId):c?.branch,unique=new Set(),shown=(cards||[]).filter(card=>{
  if(!deckClassScope(c,card)||!card.id||unique.has(card.id))return false;
  unique.add(card.id);
  if(opt.view==="deck"&&!inDeck.has(card.id))return false;
  const known=set.has(card.id),value=deckCardCost(card),cardBranch=deckCardBranch(card);
  if(availability==="open"&&!known||availability==="locked"&&known)return false;
  if(type!=="all"&&deckCardGroup(card)!==type)return false;
  if(cost!=="all"&&(cost==="x"?value!=="X":cost==="4plus"?value==="X"||value<4:value==="X"||value!==Number(cost)))return false;
  if(branch==="current"&&cardBranch&&cardBranch!==currentBranch||branch==="general"&&cardBranch||!["all","current","general"].includes(branch)&&branch!==cardBranch)return false;
  if(effect!=="all"&&(!known||!deckEffectMatches(card,effect)))return false;
  if(tokens.length){if(!known)return false;const text=deckSearchText([card.name,card.description,...Object.keys(DECK_EFFECT_LABELS).filter(k=>deckEffectMatches(card,k)).map(k=>DECK_EFFECT_LABELS[k])].join(" "));if(!tokens.every(token=>text.includes(token)))return false;}
  return true;
 });
 const numeric=card=>deckCardCost(card)==="X"?Infinity:deckCardCost(card),byId=(x,y)=>String(x.id).localeCompare(String(y.id)),name=(x,y)=>set.has(x.id)&&set.has(y.id)?String(x.name||x.id).localeCompare(String(y.name||y.id),"ru")||byId(x,y):byId(x,y);
 return shown.sort((x,y)=>Number(set.has(y.id))-Number(set.has(x.id))||(opt.sort==="cost"?(numeric(x)-numeric(y)||0):opt.sort==="name"?0:(rarity[y.rarity]??0)-(rarity[x.rarity]??0))||name(x,y));
}
function resetDeckSearchFilters(){deckQuery="";deckFilter="all";deckCost="all";deckEffect="all";deckBranch="all";deckAvailability="all";}
function ensureDeckSearchOwner(c){
 if(deckSearchHero===c.id)return;
 if(deckSearchHero!==null){resetDeckSearchFilters();deckView="deck";deckSelectedCard=null;}
 deckSearchHero=c.id;
}
function readDeckSearchActive(c){const d=c.cardDecks;return d?.drafts?.find(row=>row.id===d.active)||d?.list?.find(row=>row.id===d.active)||null;}
function deckSearchModel(c,deck){
 const owned=deckOwnedIds(c),allCards=Object.values(CARD_DATABASE).filter(card=>deckClassScope(c,card)),inDeck=Object.create(null);
 for(const id of deck?.cards||[])inDeck[id]=(inDeck[id]||0)+1;
 const shown=filterDeckCards(c,allCards,owned,{view:deckView,inDeck,type:deckFilter,cost:deckCost,effect:deckEffect,branch:deckBranch,availability:deckAvailability,query:deckQuery,sort:deckSort});
 const pick=shown.find(card=>card.id===deckSelectedCard)||shown[0]||null;deckSelectedCard=pick?.id||null;
 return{c,deck,owned,allCards,inDeck,shown,pick,poolCount:deckView==="all"?allCards.length:allCards.filter(card=>inDeck[card.id]).length};
}
function deckSearchTileMarkup(model,card){
 const known=model.owned.has(card.id),image=cardArtPath(card),n=model.inDeck[card.id]||0;
 return '<button type="button" class="tb-dk-card rarity-'+esc(card.rarity||"common")+(known?'':' is-locked')+(model.pick?.id===card.id?' is-selected':'')+'" data-deck-card="'+esc(card.id)+'" aria-label="'+esc(known?card.name:"Не открыта")+'"><img src="'+esc(image)+'" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src=\'./assets/cards/strike.png\'"><b class="tb-dk-cost">'+deckCardCost(card)+'</b>'+(n?'<em class="tb-dk-copies">×'+n+'</em>':'')+'<span class="tb-dk-name">'+deckTitleMarkup(known?card.name:"Не открыта")+'</span><small class="tb-dk-description">'+(known?deckDescMarkup(cardDescriptionWithTraits(card)||"Без описания."):"Не открыта")+'</small>'+(known?'':'<i class="tb-dk-lock"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7Zm2 0h4V5a2 2 0 0 0-4 0Z" fill="currentColor"/></svg></i>')+'</button>';
}
function deckSearchGridMarkup(model){return model.shown.length?model.shown.map(card=>deckSearchTileMarkup(model,card)).join(""):'<p class="tb-inv-empty">Нет карт по этим условиям. Измени поиск или фильтры.</p>';}
function deckSearchControls(c,model){
 const select=(key,label,value,entries)=>'<label class="tb-dk-filter-select"><span>'+esc(label)+'</span><select data-deck-'+key+' aria-label="'+esc(label)+'">'+entries.map(([id,text])=>'<option value="'+esc(id)+'" '+(id===value?'selected':'')+'>'+esc(text)+'</option>').join("")+'</select></label>';
 const types=[["all","Все"],["attack","Атака"],["defense","Защита"],["skill","Навык"],["special","Особая"]];
 const branches=[["all","Все ветки"],["current","Текущая + общие"],["general","Без ветки"],...(classData(c).branches||[]).map(b=>[b.id,b.name])];
 const sortLabel={rarity:"По редкости",cost:"По стоимости",name:"По названию"}[deckSort];
 const expanded=[deckCost,deckEffect,deckBranch,deckAvailability].some(v=>v!=="all");
 return '<section class="tb-dk-search-controls" aria-label="Поиск и фильтры карт"><div class="tb-dk-search-row"><label for="tbDeckSearch" class="tb-dk-search-label">Поиск карт</label><input id="tbDeckSearch" type="search" maxlength="120" autocomplete="off" placeholder="'+(deckView==="deck"?"Поиск в колоде":"Поиск открытых карт")+'" value="'+esc(deckQuery)+'"><button type="button" data-deck-search-clear aria-label="Очистить поиск">×</button></div><div class="tb-dk-type-row">'+types.map(([id,label])=>'<button type="button" data-deck-filter="'+id+'" class="'+(deckFilter===id?"is-active":"")+'" aria-pressed="'+(deckFilter===id)+'">'+label+'</button>').join("")+'</div><details class="tb-dk-extra-filters" '+(expanded?"open":"")+'><summary>Стоимость · Эффекты · Ветка · Доступность</summary><div class="tb-dk-filter-grid">'+select("cost","Стоимость",deckCost,[["all","Любая"],["0","0"],["1","1"],["2","2"],["3","3"],["4plus","4+"],["x","X"]])+select("effect","Эффект (открытые)",deckEffect,[["all","Любой"],...Object.entries(DECK_EFFECT_LABELS)])+select("branch","Ветка",deckBranch,branches)+select("availability","Доступность",deckAvailability,[["all","Все"],["open","Открытые"],["locked","Закрытые"]])+'</div></details><div class="tb-dk-results-row"><span data-deck-result-count role="status" aria-live="polite">Найдено: '+model.shown.length+' из '+model.poolCount+'</span><button type="button" class="tb-dk-sort" data-deck-sort>Сортировка: <b>'+esc(sortLabel)+'</b></button><button type="button" data-deck-search-reset>Сбросить</button></div></section>';
}
function updateDeckSearchResults(){
 const c=live(),host=root.querySelector(".tb-dk-search-controls"),grid=root.querySelector(".tb-dk-grid"),detail=root.querySelector(".tb-dk-detail");if(!c||!host||!grid||deckSearchHero!==c.id)return;
 const model=deckSearchModel(c,readDeckSearchActive(c));grid.innerHTML=deckSearchGridMarkup(model);grid.scrollLeft=0;
 const count=host.querySelector("[data-deck-result-count]");if(count)count.textContent="Найдено: "+model.shown.length+" из "+model.poolCount;
 host.querySelectorAll("[data-deck-filter]").forEach(b=>{const on=deckFilter===b.dataset.deckFilter;b.classList.toggle("is-active",on);b.setAttribute("aria-pressed",String(on));});
 const sort=host.querySelector("[data-deck-sort] b");if(sort)sort.textContent={rarity:"По редкости",cost:"По стоимости",name:"По названию"}[deckSort];
 if(detail)detail.outerHTML=deckCardDetailMarkup(c,model.pick,model);
}
 let deckAnalysisExpanded=false;
 document.addEventListener('toggle',event=>{const el=event.target;if(el?.isConnected&&el.classList?.contains('tb-dk-analysis'))deckAnalysisExpanded=!!el.open;},true);
 function deckAnalysisMarkup(c,deck,owned){
  const a=window.TowerboundDeckSynergy?.analyzeDeck?.(deck?.cards,CARD_DATABASE,{classId:c.classId,owned,branch:typeof c.branch==='object'?(c.branch?.id||c.branch?.branchId):c.branch});if(!a)return '';
  const avg=a.averageCost===null?'—':a.averageCost.toLocaleString('ru-RU',{maximumFractionDigits:2});
  const values=[['0',a.costBuckets['0']],['1',a.costBuckets['1']],['2',a.costBuckets['2']],['3+',a.costBuckets['3+']],['X',a.xCount]],scale=Math.max(1,...values.map(x=>x[1]));
  const bars=values.map(([label,count])=>'<span class="tb-dk-analysis-bin" data-cost-bin="'+esc(label)+'"><span class="tb-dk-analysis-track"><i style="height:'+(100*count/scale)+'%"></i></span><b>'+count+'</b><small>'+esc(label)+'</small></span>').join('');
  const tags=a.synergies.map(tag=>'<li><b>'+esc(tag.icon+' '+tag.label)+'</b><span>'+tag.count+(tag.next?' / '+tag.next:' · максимум')+' · '+(tag.tier?'ур. '+tag.tier:'ещё не активна')+'</span></li>').join('');
  const hints=[];if(a.attackKind&&a.defenseKind)hints.push('Контрудар: атака после защиты.');if(a.attackKind>=3)hints.push('Натиск: третья атака подряд.');
  if(a.attackKind&&a.synergies.some(x=>x.id==='poison')&&a.synergies.some(x=>x.id==='bleed'))hints.push('Заражённые раны: атака по цели с ядом и кровотечением.');
  const warning=a.unknownCount||a.invalidCount||a.unknownCostCount?'<p class="tb-dk-analysis-warning">Не в расчёте: '+a.unknownCount+' неизвестных, '+a.invalidCount+' недопустимых; '+a.unknownCostCount+' без точной цены.</p>':'';
  return '<details class="tb-dk-analysis" data-deck-analysis="'+esc(deck.id)+'" '+(deckAnalysisExpanded?'open':'')+'><summary><span><b>Анализ колоды</b><small>Редактируемая сборка · базовые карты</small></span><strong data-analysis-average="'+(a.averageCost===null?'':a.averageCost)+'">'+avg+' ⚡<small>фикс. · X '+a.xCount+'</small></strong></summary><div class="tb-dk-analysis-metrics"><span><b data-analysis-damage="'+a.damageCards+'">'+a.damageCards+'</b><small>С уроном</small></span><span><b data-analysis-block="'+a.blockCards+'">'+a.blockCards+'</b><small>С бронёй</small></span><span><b data-analysis-draw="'+a.drawCards+'">'+a.drawCards+'</b><small>С добором</small></span></div><div class="tb-dk-analysis-bins" aria-label="Распределение базовой цены">'+bars+'</div><p>Средняя по '+a.fixedCount+' картам с фиксированной ценой из '+a.total+'. X зависит от энергии, не считается бесплатным. Без скидок и боевых эффектов.</p>'+warning+'<p>Атаки, броня и добор — число карт с эффектом, а не итоговая сила. Одна карта может считаться в нескольких группах. Урон '+a.conditionalDamageCards+' карт зависит от условий.</p><h4>Потенциал связок</h4>'+(tags?'<ul class="tb-dk-analysis-tags">'+tags+'</ul>':'<p>Пока нет общих меток.</p>')+(a.branchCombo?'<p><b>'+esc(a.branchCombo.name)+'</b> · '+esc(a.branchCombo.text)+'</p>':'')+(hints.length?'<p>'+esc(hints.join(' '))+'</p>':'')+'<p>Комбо требуют условий боя; метки отражают состав этой сборки, не обещают срабатывание.</p></details>';
 }
function deckCardDetailMarkup(c,pick,model){
  if(!pick||!deckClassScope(c,pick))return '<section class="tb-dk-detail is-empty"><p>Выбери карту, чтобы увидеть её свойства и добавить в колоду</p></section>';
  const rarityRu={common:"Обычная",rare:"Редкая",epic:"Эпическая",legendary:"Легендарная"},kind={attack:"АТАКА",defense:"ЗАЩИТА",skill:"ТЕХНИКА",power:"СИЛА",curse:"ПРОКЛЯТИЕ",status:"СТАТУС"};
  const known=(model?.owned||deckOwnedIds(c)).has(pick.id),deck=model?.deck||readDeckSearchActive(c),inDeck={};
  (deck?.cards||[]).forEach(id=>{inDeck[id]=(inDeck[id]||0)+1;});
  const cost=deckCardCost(pick),effects=pick.effects||{},chips=[],copies=inDeck[pick.id]||0;
  if(Number(effects.damage)>0)chips.push(["Урон",Number(effects.damage)]);if(Number(effects.damageAll)>0)chips.push(["Урон всем",Number(effects.damageAll)]);if(Number(effects.block)>0)chips.push(["Броня",Number(effects.block)]);if(Number(effects.shield)>0)chips.push(["Щит",Number(effects.shield)]);if(Number(effects.heal)>0)chips.push(["Лечение",Number(effects.heal)]);if(Number(effects.draw)>0)chips.push(["Добор",Number(effects.draw)]);if(Number(effects.energy)>0)chips.push(["Энергия",Number(effects.energy)]);
  [["bleed","Кровотечение"],["poison","Яд"],["burn","Горение"],["weak","Слабость"],["vulnerable","Уязвимость"]].forEach(([key,label])=>{if(Number(effects[key])>0)chips.push([label,Number(effects[key])]);});
  const canAdd=known&&deckCardAllowed(c,pick)&&!!deck&&deck.cards.length<DECK_MAX&&copies<deckCardLimit(pick),canRemove=copies>0&&!!deck&&deck.cards.length>DECK_MIN;
  return '<section class="tb-dk-detail rarity-'+esc(pick.rarity||"common")+'"><div class="tb-dk-detail-card rarity-'+esc(pick.rarity||"common")+(known?'':' is-locked')+'"><img src="'+esc(cardArtPath(pick))+'" alt="" onerror="this.onerror=null;this.src=\'./assets/cards/strike.png\'"><b class="tb-dk-cost">'+cost+'</b>'+(copies?'<em class="tb-dk-copies">×'+copies+'</em>':'')+'<span class="tb-dk-name">'+deckTitleMarkup(known?pick.name:"Не открыта")+'</span><small class="tb-dk-description">'+(known?deckDescMarkup(cardDescriptionWithTraits(pick)||"Без описания."):"Открой эту карту в награде после боя.")+'</small></div><div class="tb-dk-detail-info"><h4>'+esc(known?pick.name:"Не открыта")+'</h4><p class="tb-dk-rar">'+esc(rarityRu[pick.rarity]||"Обычная")+' карта'+((pick.classId==="common"||!pick.classId&&!pick.class_id)?' · общая':known&&deckCardBranch(pick)?' · '+esc((classData(c).branches||[]).find(b=>b.id===deckCardBranch(pick))?.name||'Специализация'):'')+'</p><p class="tb-dk-desc">'+esc(known?(cardDescriptionWithTraits(pick)||"Без описания."):"Открой эту карту в награде после боя.")+'</p></div>'+(window.TowerboundCardGallery210?.gallery(known,cardArtPath(pick),pick.name)||"")+(known?'<dl class="tb-dk-facts"><div><dt>Тип карты</dt><dd>'+(displayCardType(pick)==="attack"?'<img src="./assets/ui/deck-attack.png" alt="">':'')+esc(kind[displayCardType(pick)]||"КАРТА")+'</dd></div><div><dt>Стоимость</dt><dd><img src="./assets/ui/deck-gem.png" alt="">'+cost+'</dd></div>'+chips.map(entry=>'<div><dt>'+esc(entry[0])+'</dt><dd>'+(entry[0]==="Кровотечение"?'<img src="./assets/ui/deck-drop.png" alt="">':'')+entry[1]+'</dd></div>').join("")+'</dl>':'')+'<div class="tb-dk-actions"><button type="button" class="tb-dk-primary" data-deck-owner="'+esc(c.id)+'" data-deck-target="'+esc(deck?.id||"")+'" data-deck-add="'+esc(pick.id)+'" '+(canAdd?'':'disabled')+'>Добавить<br>в колоду</button><button type="button" data-deck-owner="'+esc(c.id)+'" data-deck-target="'+esc(deck?.id||"")+'" data-deck-remove="'+esc(pick.id)+'" '+(canRemove?'':'disabled')+'>Убрать<br>из колоды</button><button type="button" data-deck-owner="'+esc(c.id)+'" data-deck-target="'+esc(deck?.id||"")+'" data-deck-reset="1">Сбросить<br>колоду</button></div></section>';
 }
 function profileScreen(){
  const c=live();if(!c)return characterList();
  if(profileTab==="account")return heroProfileTopBar(c)+accountAuthPanel()+accountSettingsMarkup();
  const def=classData(c),branch=(def.branches||[]).find(b=>b.id===c.branch),stats=balance.classes.base_stats,combatStats=engine.getCombatStats(c),gearSlotNames=["Оружие","Броня","Шлем","Ботинки","Перчатки","Ожерелье","Вторая рука","Кольцо","Пояс"],gearSlotKeys=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"];
  const equippedSetState=engine.getSetBonuses(c.id)||{complete:false,rarity:null},rarityFrame=equippedSetState.complete?({"Эпическая":"tb-rarity-frame-epic","Легендарная":"tb-rarity-frame-legendary","Богоподобная":"tb-rarity-frame-godlike"}[equippedSetState.rarity]||""):"";
  const treeBranches=classData(c).branches||[];const treeState=ensureTalentTreeState(c),spent=Object.values(treeState.ranks).reduce((a,b)=>a+b,0),free=Math.max(0,treePointsEarned(c.level)-spent);
  if(profileTab==="talents"){return renderTalentTiers(c);}
 
  if(profileTab==="stats"){
   const gear=(c.gear||[]).filter(Boolean),gearCount=gear.length,combat=engine.getCombatStats(c),resists=combat.resists||{};
   const pct=v=>(Math.max(0,Number(v)||0)*100).toFixed(1).replace(/\.0$/,"")+"%";
   const number=v=>Math.round(Number(v)||0).toLocaleString("ru-RU");
   const statIcon=(kind)=>{const art={
    health:'<path d="M256 438S62 318 62 184C62 112 112 70 174 70c39 0 67 20 82 53 15-33 43-53 82-53 62 0 112 42 112 114 0 134-194 254-194 254Z" fill="#e85d72" stroke="#ffb5bd" stroke-width="18" stroke-linejoin="round"/><path d="M126 174c8-35 33-54 66-54" fill="none" stroke="#ffe0e2" stroke-width="18" stroke-linecap="round"/>',
    attack:'<path d="M330 54 458 54 458 182 405 182 170 417 95 417 95 342Z" fill="#d9e3ed" stroke="#f8d28a" stroke-width="18" stroke-linejoin="round"/><path d="m95 342 75 75M330 54l128 128M276 205l31 31" fill="none" stroke="#fff4d8" stroke-width="18" stroke-linecap="round"/><path d="m77 435 58-58" stroke="#b77b45" stroke-width="28" stroke-linecap="round"/>',
    defense:'<path d="M256 48 432 112v122c0 111-72 184-176 230C152 418 80 345 80 234V112Z" fill="#397cae" stroke="#a9dcff" stroke-width="20" stroke-linejoin="round"/><path d="m158 248 65 65 132-142" fill="none" stroke="#e8f7ff" stroke-width="25" stroke-linecap="round" stroke-linejoin="round"/>',
    crit:'<circle cx="256" cy="256" r="166" fill="#7655a8" stroke="#d6b8ff" stroke-width="20"/><circle cx="256" cy="256" r="80" fill="none" stroke="#fff0c4" stroke-width="18"/><circle cx="256" cy="256" r="20" fill="#fff0c4"/><path d="M256 38v78M256 396v78M38 256h78M396 256h78" stroke="#fff0c4" stroke-width="20" stroke-linecap="round"/>',
    critdamage:'<path d="M270 34c20 102-34 126-14 195 16-23 42-42 70-55 2 65 92 103 83 197-7 77-68 123-153 123-96 0-160-62-160-151 0-67 42-119 96-170-5 56 7 83 26 101 4-88 74-139 52-240Z" fill="#ed713b" stroke="#ffc078" stroke-width="18" stroke-linejoin="round"/><path d="M256 288c-12 38-54 66-54 119 0 37 23 62 57 62 39 0 66-28 66-68 0-42-34-73-69-113Z" fill="#ffe2a0"/>',
    speed:'<path d="M286 28 106 278h125l-22 206 197-274H279Z" fill="#45b9d8" stroke="#b9f4ff" stroke-width="20" stroke-linejoin="round"/><path d="m282 92-99 154h91l-12 104 105-151h-91Z" fill="#e5fbff"/>',
    drop:'<path d="M256 36C196 150 112 232 112 330c0 88 64 150 144 150s144-62 144-150c0-98-84-180-144-294Z" fill="#c9161c" stroke="#ff8a7a" stroke-width="18"/><path d="M190 330c0 34 22 60 54 68" fill="none" stroke="#ffd6cc" stroke-width="16" stroke-linecap="round"/>',
    burst:'<path d="m256 28 47 136 128-74-74 128 136 47-136 47 74 128-128-74-47 136-47-136-128 74 74-128L18 265l136-47-74-128 128 74Z" fill="#e85a1c" stroke="#ffc27a" stroke-width="16" stroke-linejoin="round"/><circle cx="256" cy="265" r="46" fill="#ffe2a0"/>',
    shieldgold:'<path d="M256 48 432 112v122c0 111-72 184-176 230C152 418 80 345 80 234V112Z" fill="#8a6a2c" stroke="#f0c987" stroke-width="20" stroke-linejoin="round"/><path d="m176 256 54 54 108-116" fill="none" stroke="#ffe9b8" stroke-width="26" stroke-linecap="round" stroke-linejoin="round"/>',
    bonuspct:'<path d="M330 54 458 54 458 182 405 182 170 417 95 417 95 342Z" fill="#d9a44d" stroke="#ffe0a0" stroke-width="18" stroke-linejoin="round"/><path d="m120 392 60-60" stroke="#7a4a1e" stroke-width="24" stroke-linecap="round"/>',
    target:'<circle cx="256" cy="256" r="150" fill="none" stroke="#e0b05f" stroke-width="26"/><circle cx="256" cy="256" r="56" fill="none" stroke="#e0b05f" stroke-width="26"/><path d="M256 40v96M256 376v96M40 256h96M376 256h96" stroke="#ffe0a0" stroke-width="26" stroke-linecap="round"/>'
   };const medal={health:'medal-heart.png',attack:'medal-sword.png',defense:'shield-ornate-dark.png'};if(medal[kind])return '<img class="tb-stat-medal" src="./assets/ui/main-menu/v2/'+medal[kind]+'" alt="" aria-hidden="true" width="26" height="26">';return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" aria-hidden="true" focusable="false">'+(art[kind]||art.crit)+'</svg>';};
   const statCard=(icon,label,value,sub,tone)=>'<button type="button" class="tb-stats-main-card '+(tone||'')+'" data-stat-info="'+esc(tone||'general')+'" aria-label="'+esc(label)+': '+esc(value)+'. Нажми, чтобы узнать подробнее"><span class="tb-stats-icon">'+icon+'</span><div><small>'+label+'</small><b>'+value+'</b><em>'+sub+'</em><i class="tb-stat-more">ПОДРОБНЕЕ ⓘ</i></div></button>';
   const detailRow=(label,value)=>'<div class="tb-stats-detail-row"><span>'+label+'</span><b>'+value+'</b></div>';
   const branchMarkup='<section class="tb-stats-section tb-stats-specialization"><div class="tb-stats-section-heading"><div><small>ПУТЬ ГЕРОЯ</small><h3>Специализация</h3></div><span class="tb-stats-section-mark">✦</span></div>'+(c.branch?'<div class="tb-stats-current-branch"><b>'+esc(branch?.name||c.branch)+'</b><p>'+esc(branch?.theme||specializationDescription(c.classId,c.branch)||"")+'</p></div>':'<p class="tb-stats-muted">Выбери ветку специализации с 5 уровня.</p>')+'<div class="tb-branch-options">'+(def.branches||[]).map(b=>'<button type="button" data-branch="'+b.id+'" data-branch-preview="'+esc(specializationDescription(c.classId,b.id))+'" aria-label="'+esc(b.name)+'" aria-pressed="'+(pendingBranchId===b.id||(!pendingBranchId&&c.branch===b.id)?"true":"false")+'" title="'+esc(specializationDescription(c.classId,b.id))+'" '+(c.level<5?"disabled":"")+' class="'+((pendingBranchId===b.id||(!pendingBranchId&&c.branch===b.id))?"active":"")+'"><span class="tb-branch-label">'+esc(b.name)+'</span></button>').join("")+'</div><p class="tb-branch-description" id="tbBranchDescription" aria-live="polite">'+(pendingBranchId?esc(specializationDescription(c.classId,pendingBranchId)):branch?esc(specializationDescription(c.classId,branch.id)):"Нажми на ветку, чтобы посмотреть её особенности.")+'</p>'+(pendingBranchId&&pendingBranchId!==c.branch?'<div class="tb-branch-confirm"><button class="tb-primary" data-action="confirm-branch">ПОДТВЕРДИТЬ ВЫБОР</button><button data-action="cancel-branch">ОТМЕНА</button></div>':'')+'<small class="tb-stats-footnote">Первая специализация с 5 уровня бесплатна. Смена ветки стоит '+balance.classes.respec_cost+' серебра.</small></section>';
   const mainStats=[
    statCard(''+statIcon("health")+'', "ЗДОРОВЬЕ",number(engine.maxHp(c)),"Максимальный запас здоровья","health"),
    statCard(''+statIcon("attack")+'', "АТАКА",number(combat.attack),"Сила основного удара","attack"),
    statCard(''+statIcon("defense")+'', "ЗАЩИТА",number(combat.defense),"Снижение входящего урона","defense"),
    statCard(''+statIcon("crit")+'', "КРИТИЧЕСКИЙ ШАНС",pct(combat.critChance),"Вероятность критического удара","crit"),
    statCard(''+statIcon("critdamage")+'', "КРИТИЧЕСКИЙ УРОН",Math.round((Number(combat.critMultiplier)||1)*100)+"%","Множитель критического удара","critdamage"),
    statCard(''+statIcon("speed")+'', "СКОРОСТЬ",Number(combat.speed||1).toFixed(2).replace(/\.00$/,""),"Коэффициент скорости героя","speed")
   ].join("");
   const damageBonus=Math.max(0,(Number(combat.damageMultiplier)||1)-1);
   const detailStats=[
    detailRow("Сила заклинаний",number(combat.spellPower)),
    detailRow("Бонус общего урона",pct(damageBonus)),
    detailRow("Снижение получаемого урона",pct(combat.damageReduction)),
    detailRow("Огонь · бонус урона",pct(combat.fireDamage)),
    detailRow("Лёд · бонус урона",pct(combat.iceDamage)),
    detailRow("Тьма · бонус урона",pct(combat.darkDamage))
   ].join("");
   const resistanceRows=[
    detailRow("Физическое сопротивление",pct(resists.physical)),
    detailRow("Огненное сопротивление",pct(resists.fire)),
    detailRow("Ледяное сопротивление",pct(resists.ice)),
    detailRow("Тёмное сопротивление",pct(resists.dark))
   ].join("");
   const spentTalents=Object.values(ensureTalentTreeState(c).ranks||{}).reduce((sum,value)=>sum+(Number(value)||0),0);
   const sheetTabs=sheetTabsMarkup("stats");
   const slotBtn=(idx,label)=>{const item=(c.gear||[])[idx];return '<button type="button" class="tb-sheet-slot'+(item?' is-filled':'')+'" '+(item?'data-refine-glow="'+equipmentRefineGlowTier(item.refine)+'" ':'')+'data-tab="gear" aria-label="'+esc(label)+(item?': '+esc(item.name||label):': пусто')+'">'+(item?'<span class="tb-sheet-slot-art">'+inventoryIconHtml(item,true)+'</span>':'<span class="tb-sheet-slot-empty">+</span>')+'<small>'+label+'</small></button>';};
   const relicIds=(c.relics||[]).slice(0,5);
   const relicSlots=[0,1,2,3,4].map(i=>{const id=relicIds[i],relic=id?engine.RELICS_DATABASE?.[id]:null;return relic?'<span class="tb-sheet-relic is-filled">'+relicIconHtml(relic)+'</span>':'<span class="tb-sheet-relic"><b>✦</b></span>';}).join("");
   const xpLevelNow=Math.max(1,Number(c.level)||1),xpCap=Number(engine.balance?.xp_curve?.max_level)||9999,xpAtCap=xpLevelNow>=xpCap;let xpBeforeNow=0;for(let l=1;l<xpLevelNow;l++)xpBeforeNow+=Number(engine.requiredXp(l))||0;const xpInto=xpAtCap?0:Math.max(0,(Number(c.xp)||0)-xpBeforeNow),xpNeed=xpAtCap?1:Math.max(1,Number(engine.requiredXp(xpLevelNow))||1),xpPct=xpAtCap?100:Math.max(0,Math.min(100,xpInto/xpNeed*100));
   const resistVals=Object.values(resists).map(v=>Number(v)||0),resistAvg=resistVals.length?resistVals.reduce((a,b)=>a+b,0)/resistVals.length:0;
   const sheetRow=(icon,label,value)=>'<div class="tb-sheet-row">'+(icon?'<i class="tb-sheet-ico">'+statIcon(icon)+'</i>':'')+'<span>'+label+'</span><b>'+value+'</b></div>';
   const heroSlotBtn=(idx,label,key)=>{const item=(c.gear||[])[idx];return '<button type="button" class="tb-hs-slot'+(item?' is-filled':' is-empty')+'" '+(item?'data-refine-glow="'+equipmentRefineGlowTier(item.refine)+'" ':'')+'data-tab="gear" data-hs-slot="'+key+'" aria-label="'+esc(label)+(item?': '+esc(item.name||label):': пусто')+'">'+(item?'<span class="tb-hs-slot-art">'+inventoryIconHtml(item,true)+'</span>':'<span class="tb-hs-slot-empty" aria-hidden="true">'+(key==='weapon'?'+':'')+'</span>')+'<small>'+label+'</small></button>';};
   const heroDoll='<section class="tb-hs-doll" aria-label="Экипировка героя"><div class="tb-hs-slots tb-hs-slots-left">'+heroSlotBtn(2,"Шлем","head")+heroSlotBtn(1,"Нагрудник","chest")+heroSlotBtn(4,"Перчатки","hands")+heroSlotBtn(8,"Пояс","belt")+'</div><div class="tb-hs-art"><img src="'+esc(characterArt(c)||fullBody(c.classId))+'"'+heroArtFallbackAttrs(c)+'><div class="tb-hs-offhand">'+heroSlotBtn(6,"Вторая рука","offhand")+'</div></div><div class="tb-hs-slots tb-hs-slots-right">'+heroSlotBtn(0,"Оружие","weapon")+heroSlotBtn(5,"Амулет","amulet")+heroSlotBtn(7,"Кольцо","ring")+heroSlotBtn(3,"Поножи","legs")+'</div></section>';
   const heroClassDesc=branch?specializationDescription(c.classId,c.branch):(def.role||"Герой Башни")+". Специализация пока не выбрана — открой раздел ниже.";
   const heroClassCard='<section class="tb-hs-class"><img class="tb-hs-class-emblem" src="./assets/ui/reference-v3/parts/ch/class-emblem.png" alt="" aria-hidden="true"><div class="tb-hs-class-copy"><b>Класс: '+esc(clsName(c))+'</b><p>'+esc(heroClassDesc)+'</p></div><button type="button" class="tb-hs-class-btn" data-action="hero-class-change"><span aria-hidden="true">⟳</span><b>'+ (branch?'Изменить специализацию':'Выбрать специализацию') +'</b></button></section>';
   const heroRow=(icon,label,value)=>'<div class="tb-hs-row">'+(icon?'<i>'+statIcon(icon)+'</i>':'')+'<span>'+label+'</span><b>'+value+'</b></div>';
   const heroMainRows=heroRow("health","Здоровье",number(engine.maxHp(c)))+heroRow("attack","Атака",number(combat.attack))+heroRow("defense","Защита",number(combat.defense))+heroRow("crit","Магия",number(combat.spellPower))+heroRow("speed","Скорость",Number(combat.speed||1).toFixed(2).replace(/\.00$/,""));
   const heroBattleRows=heroRow("drop","Крит. шанс",pct(combat.critChance))+heroRow("burst","Крит. урон",Math.round((Number(combat.critMultiplier)||1)*100)+"%")+heroRow("shieldgold","Снижение урона",pct(combat.damageReduction))+heroRow("bonuspct","Бонус урона",pct(Math.max(0,(Number(combat.damageMultiplier)||1)-1)))+heroRow("target","Сопротивление",pct(resistAvg));
   const heroLevelCard='<section class="tb-hs-panel tb-hs-level"><div class="tb-hs-level-head">Уровень героя</div><div class="tb-hs-level-row"><b class="tb-hs-level-num">'+xpLevelNow+'</b><div class="tb-hs-xp"><div class="tb-hs-xp-track" role="progressbar" aria-label="Опыт уровня" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+Math.round(xpPct)+'"><i style="width:'+xpPct.toFixed(1)+'%"></i></div><span class="tb-hs-xp-num">'+(xpAtCap?"МАКСИМАЛЬНЫЙ УРОВЕНЬ":number(xpInto)+" / "+number(xpNeed))+'</span></div></div></section>';
   const heroSide='<div class="tb-hs-right">'+heroLevelCard+'<section class="tb-hs-panel tb-hs-block"><h3>Основные характеристики</h3>'+heroMainRows+'</section><section class="tb-hs-panel tb-hs-block"><h3>Боевые параметры</h3>'+heroBattleRows+'</section><button type="button" class="tb-sheet-battle tb-hs-battle" data-action="play" aria-label="В бой!"><span>⚔ В бой!</span></button></div>';
   const heroTitleRow='<div class="tb-hs-titlebar"><button type="button" class="tb-hs-back" data-action="stats-close" aria-label="Назад">‹</button><h1 class="tb-hs-title"><span>Персонаж</span></h1></div>';
   const identity='<section class="tb-sheet-id"><div class="tb-sheet-medal"><img src="'+esc(characterPortrait(c))+'" alt=""><span class="tb-sheet-level">'+c.level+'</span></div><div class="tb-sheet-id-copy"><h2>'+esc(c.name)+'</h2><p>'+esc(clsName(c))+' · '+esc(branch?.name||"Специализация не выбрана")+'</p><div class="tb-sheet-xp"><i style="width:'+xpPct.toFixed(1)+'%"></i><span>Опыт: '+number(xpInto)+' / '+number(xpNeed)+'</span></div><div class="tb-sheet-power">⚔ <b>'+number(engine.combatPower(c))+'</b><span>мощь</span></div></div></section>';
   const leftCol='<aside class="tb-sheet-col-left">'+identity+'<section class="tb-sheet-block"><h4>Основные характеристики</h4>'+sheetRow("health","Здоровье",number(engine.maxHp(c)))+sheetRow("attack","Атака",number(combat.attack))+sheetRow("defense","Защита",number(combat.defense))+'</section><section class="tb-sheet-block"><h4>Дополнительные</h4>'+sheetRow("crit","Крит. шанс",pct(combat.critChance))+sheetRow("critdamage","Крит. урон",Math.round((Number(combat.critMultiplier)||1)*100)+"%")+sheetRow("speed","Скорость",Number(combat.speed||1).toFixed(2).replace(/\.00$/,""))+sheetRow("","Сопротивление",pct(resistAvg))+'</section></aside>';
   const dollCol='<section class="tb-sheet-col-right"><div class="tb-sheet-doll"><div class="tb-sheet-slots tb-sheet-slots-left">'+slotBtn(2,"Шлем")+slotBtn(1,"Нагрудник")+slotBtn(4,"Перчатки")+slotBtn(8,"Пояс")+'</div><div class="tb-sheet-art" style="--tb-sheet-art:url('+esc(characterArt(c))+')"><img src="'+esc(characterArt(c))+'"'+heroArtFallbackAttrs(c)+' alt="'+esc(clsName(c))+'" loading="eager"></div><div class="tb-sheet-slots tb-sheet-slots-right">'+slotBtn(0,"Оружие")+slotBtn(5,"Амулет")+slotBtn(7,"Кольцо")+slotBtn(3,"Поножи")+'</div><div class="tb-sheet-slot-offhand">'+slotBtn(6,"Вторая рука")+'</div></div>'+'<button type="button" class="tb-sheet-relics" data-tab="relics"><small>РЕЛИКВИИ · '+relicIds.length+' / 5</small><span class="tb-sheet-relic-row">'+relicSlots+'</span></button>'+'<section class="tb-sheet-block tb-sheet-features"><h4>Особенности класса</h4><div class="tb-sheet-feature-row"><div><b>Специализация</b><small>'+esc(branch?.name||"не выбрана")+'</small></div><div><b>Экипировка</b><small>'+gearCount+' из 9</small></div><div><b>Таланты</b><small>'+spentTalents+' рангов</small></div></div></section></section>';
   const sourcesBlock='<section class="tb-stats-section tb-stats-sources"><div class="tb-stats-section-heading"><div><small>ИСТОЧНИКИ МОЩИ</small><h3>Из чего складывается сила</h3></div></div><div class="tb-stats-source-list"><article class="tb-stats-source-item"><div class="tb-stats-source-copy"><b>Экип.</b><small>Занятые слоты снаряжения из девяти доступных</small></div><strong>'+gearCount+' <i>/ 9</i></strong></article><article class="tb-stats-source-item"><div class="tb-stats-source-copy"><b>Реликвии</b><small>Реликвии, собранные и хранящиеся у героя</small></div><strong>'+(Array.isArray(c.relics)?c.relics.length:0)+'</strong></article><article class="tb-stats-source-item"><div class="tb-stats-source-copy"><b>Таланты</b><small>Суммарное количество вложенных рангов талантов</small></div><strong>'+spentTalents+'</strong></article></div></section>';
   const moreBlock='<details class="tb-sheet-more"'+(pendingBranchId?' open':'')+'><summary>Специализация и смена ветки</summary>'+branchMarkup+'</details>';
   const battleFooter='<footer class="tb-sheet-footer"><button type="button" class="tb-sheet-battle" data-action="play">⚔ В бой!</button></footer>';
   return '<section class="tb-stats-screen tb-sheet tb-hero-sheet" role="dialog" aria-modal="true" aria-label="Персонаж">'+heroProfileTopBar(c)+heroTitleRow+sheetTabs+'<div class="tb-stats-scroll tb-hs-scroll"><div class="tb-hs-main"><div class="tb-hs-left">'+heroDoll+heroClassCard+'</div>'+heroSide+'</div>'+moreBlock+'</div></section>';
  }
  let body="";
  if(profileTab==="stats"){
   body="";
  }else if(profileTab==="talents"){
   body="";
  }else if(profileTab==="skills"){
    ensureDeckSearchOwner(c);const activeSkillSlots=ensureLoadout(c),activeSkillMarkup='<section class="tb-active-skills-panel"><header><div><small>ПАНЕЛЬ БОЕВЫХ УМЕНИЙ</small><h3>АКТИВНЫЕ НАВЫКИ</h3></div><span>'+activeSkillSlots.filter(Boolean).length+' / 6</span></header><div class="tb-active-skills-grid">'+activeSkillSlots.map((skill,index)=>'<article class="tb-active-skill-slot"><span>'+(index+1)+'</span><div><b>'+(skill?esc(skill.name):"Пустой слот")+'</b><small>'+(skill?esc(humanSkillDescription(profileSkillDetails(skill,c))):"Выбери доступное умение")+'</small></div><button type="button" data-replace-skill="'+index+'">'+(skill?"ЗАМЕНИТЬ":"ВЫБРАТЬ")+'</button></article>').join("")+'</div><small class="tb-active-skills-note">'+(activeSkillSlots.every(Boolean)?"Все 6 слотов заняты":"Свободные слоты можно заполнить изученными навыками")+'</small></section>';
    const decks=ensureCardDecks(c),deck=activeCardDeck(c),model=deckSearchModel(c,deck),{allCards,owned,shown,pick}=model;
    const saved=savedActiveCardDeck(decks),draft=deckDraft(decks,deck.id),deckValidation=draft?deckDraftValidation(c,decks,draft):validateCardDeck(c,deck),deckOk=deckValidation.valid,savedValidation=validateCardDeck(c,saved),applied=engine.equippedSavedDeck(c.id),deckEquipped=engine.selectedDeckMatches(c,saved),sameAppliedId=applied?.id===deck.id,appliedValid=validateCardDeck(c,applied).valid;
    const draftControls=draft?'<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;padding:8px 0"><p style="grid-column:1/-1;margin:0;color:#e3c88c">ЧЕРНОВИК · не меняет выбранную колоду</p><button class="tb-primary" data-deck-owner="'+esc(c.id)+'" data-deck-target="'+esc(deck.id)+'" data-deck-save="'+esc(deck.id)+'" '+(!deckOk?'disabled':'')+'>СОХРАНИТЬ</button><button class="tb-primary" data-deck-owner="'+esc(c.id)+'" data-deck-target="'+esc(deck.id)+'" data-deck-cancel="'+esc(deck.id)+'">ОТМЕНИТЬ</button>'+(!deckOk?'<small style="grid-column:1/-1">'+esc(deckValidation.reason)+'</small>':'')+'</div>':'';
    const deckList=decks.list.map(entry=>'<button type="button" class="tb-dk-deck'+(entry.id===deck.id?' is-active':'')+(entry.id===applied?.id&&appliedValid?' is-equipped':'')+'" data-deck-pick="'+esc(entry.id)+'"><img src="./assets/ui/deck-icon-'+(Number(entry.icon)||0)%4+'.png" alt=""><span><b>'+esc(entry.name)+'</b><small>'+entry.cards.length+' карт'+(deckDraft(decks,entry.id)?' · ЧЕРНОВИК':'')+(entry.id===applied?.id?(appliedValid?' · СЛЕДУЮЩИЙ ЗАБЕГ':' · ТРЕБУЕТ ПРОВЕРКИ'):'')+'</small></span></button>').join("")+(decks.list.length<DECK_SLOTS?'<button type="button" class="tb-dk-deck tb-dk-deck-new" data-deck-new="1"><i>+</i><span><b>Создать колоду</b></span></button>':'');
    const detail=deckCardDetailMarkup(c,pick,model);
    const skillList=activeSkillSlots.map((skill,index)=>'<button type="button" class="tb-dk-skill'+(skill?'':' is-empty')+'" data-replace-skill="'+index+'"><i>'+(index+1)+'</i><span><b>'+(skill?esc(skill.name):"Пустой слот")+'</b><small>'+(skill?esc(humanSkillDescription(profileSkillDetails(skill,c))):"Выбери доступное умение")+'</small></span><em>'+(skill?"ЗАМЕНИТЬ":"ВЫБРАТЬ")+'</em></button>').join("");
    body='<section class="tb-deck-hub tb-dkx"><div class="tb-dk-shortcuts"><div class="tb-training-entry"><button type="button" class="tb-primary" data-action="training-open"><b>ТРЕНИРОВКА</b><small>Без наград и изменений героя</small></button></div><button type="button" class="tb-card-appearance-shortcut" data-action="bottom-account">ОФОРМЛЕНИЕ КАРТ ✦</button></div><div class="tb-dk-layout"><section class="tb-dk-decks"><header><h3>Мои колоды</h3><button type="button" class="tb-dk-info" data-deck-info="1" aria-label="Правила колоды">i</button></header><div class="tb-dk-decklist">'+deckList+'</div></section><section class="tb-dk-main"><header class="tb-dk-main-head"><h3>'+esc(deck.name)+'</h3><button type="button" class="tb-dk-edit" data-deck-rename="1" aria-label="Переименовать">✎</button>'+(decks.list.length>1?'<button type="button" class="tb-dk-trash" data-deck-delete="1" aria-label="Удалить колоду" title="'+esc(deckDeletionReason(c,decks,deck)||'Удалить колоду')+'" '+(deckDeletionReason(c,decks,deck)?'disabled':'')+'>✕</button>':'')+'<strong class="'+(deckOk?'':'is-bad')+'"><svg viewBox="0 0 20 20" aria-hidden="true"><rect x="3" y="4" width="11" height="14" rx="2" fill="none" stroke="currentColor" stroke-width="1.6"/><rect x="7" y="2" width="11" height="14" rx="2" fill="#120c08" stroke="currentColor" stroke-width="1.6"/></svg>'+deck.cards.length+' / '+DECK_MAX+'<small class="tb-dk-need">НУЖНО РОВНО '+DECK_MAX+'</small></strong></header><section class="tb-dk-loadout'+(deckEquipped&&appliedValid?' is-equipped':'')+'"><div class="tb-dk-loadout-copy"><small>КОЛОДА ДЛЯ СЛЕДУЮЩЕГО ЗАБЕГА</small><b>'+(appliedValid?'Выбрана: '+esc(applied.name):'Колода ещё не выбрана')+'</b><span>'+(sameAppliedId&&!deckEquipped?'Следующий забег использует ранее применённую версию.':deckEquipped?'Сохранённая версия выбрана для следующего забега.':savedValidation.valid?'Примени сохранённую версию для следующего забега.':esc(savedValidation.reason))+'</span>'+(c.run?.active?'<span class="tb-dk-current-run">Текущий забег: '+esc(c.run.deckName||"сохранённая колода")+' · награды и улучшения действуют только здесь.</span>':"")+'</div><button type="button" class="tb-dk-equip" data-deck-owner="'+esc(c.id)+'" data-deck-target="'+esc(deck.id)+'" data-deck-equip="'+esc(deck.id)+'" '+(!savedValidation.valid||deckEquipped?'disabled':'')+'>'+(deckEquipped?'✓ ВЫБРАНА НА СЛЕДУЮЩИЙ ЗАБЕГ':'ПРИМЕНИТЬ СОХРАНЁННУЮ КОЛОДУ')+'</button></section>'+draftControls+deckAnalysisMarkup(c,deck,owned)+'<div class="tb-dk-seg"><button type="button" data-deck-view="deck" class="'+(deckView==="deck"?'is-active':'')+'">В колоде</button><button type="button" data-deck-view="all" class="'+(deckView==="all"?'is-active':'')+'">Коллекция '+allCards.filter(card=>owned.has(card.id)).length+' / '+allCards.length+'</button></div>'+deckSearchControls(c,model)+'<div class="tb-dk-grid-wrap"><button type="button" class="tb-dk-nav tb-dk-nav-prev" data-deck-scroll="-1" aria-label="Прокрутить влево">‹</button><div class="tb-dk-grid">'+deckSearchGridMarkup(model)+'</div><button type="button" class="tb-dk-nav tb-dk-nav-next" data-deck-scroll="1" aria-label="Прокрутить вправо">›</button></div></section></div>'+detail+'<details class="tb-dk-skills-box"><summary>Активные навыки · '+activeSkillSlots.filter(Boolean).length+' / 6</summary><div class="tb-dk-skills">'+skillList+'</div></details></section>';
 }else if(profileTab==="craft"){
   const materials=(c.bag||[]).filter(item=>item.type==="craft_material").reduce((sum,item)=>sum+(Number(item.quantity)||1),0);
   const stones=(c.bag||[]).filter(item=>item.type==="enhancement_stone");
   const craftStoneTypes=(balance.equipment.stone_types||[]).filter(item=>item.class_id===c.classId&&item.branch_id===c.branch);
   const craftStoneButtons=craftStoneTypes.map(item=>'<button type="button" class="tb-forge-button" data-craft-stone="'+esc(item.id)+'" '+(materials<20?'disabled':'')+'>'+esc(item.name)+' · 20 МАТ.</button>').join('');
   const groups={};stones.forEach(item=>{const key=stoneMergeKey(item);if(!groups[key])groups[key]={item,count:0};groups[key].count+=Math.max(1,Number(item.quantity)||1);});
   const stoneRows=Object.values(groups).map(group=>'<article class="tb-system-row"><span class="tb-craft-resource-art">'+inventoryIconHtml(group.item,false)+'</span><div><b>'+esc(group.item.stoneType?.name||group.item.stoneType?.branch_id||"Камень усиления")+' · Уровень '+(group.item.level||1)+'</b><small>В наличии: '+group.count+' / 5 для слияния</small></div><button data-merge="'+group.item.id+'" '+(group.count<5?'disabled':'')+'>СЛИТЬ 5 КАМНЕЙ</button></article>').join("");
   const refineCount=(c.bag||[]).filter(item=>item.type==="refine_stone").reduce((sum,item)=>sum+(Number(item.quantity)||1),0),chiselCount=(c.bag||[]).filter(item=>item.type==="chisel").reduce((sum,item)=>sum+(Number(item.quantity)||1),0);
   body='<div class="tb-system-actions"><button type="button" data-action="open-workshop">МАСТЕРСКАЯ · РУНЫ · ЧЁРНЫЙ РЫНОК · АПГРЕЙДЫ</button></div><section class="tb-craft-rebuild"><section class="tb-craft-main-card"><h3>Крафт и улучшение</h3><div class="tb-craft-material-summary"><span class="tb-craft-resource-art">'+inventoryIconHtml({type:"craft_material"},false)+'</span><p class="tb-craft-material-count">Материалы для крафта: '+materials+' / 20</p></div>'+craftStoneButtons+'</section><section class="tb-system-card"><h3>Слияние камней</h3>'+(stoneRows||'<small>Камней усиления пока нет.</small>')+'</section><section class="tb-system-card"><h3>Камни заточки и инструменты</h3><div class="tb-craft-material-summary"><span class="tb-craft-resource-art">'+inventoryIconHtml({type:"refine_stone"},false)+'</span><p>Камни заточки: '+refineCount+'</p></div><p>Долота: '+chiselCount+' · открывают гнёзда в экипировке.</p></section></section>';
  }else if(profileTab==="extra"){
   body=profileSectionsMarkup().replace(/<button type="button" class="tb-profile-hub-card" data-tab="(stats|talents|gear|bag|craft|skills)"[\s\S]*?<\/button>/g,'');
  }else if(profileTab==="account"){
   body=accountAuthPanel()+accountSettingsMarkup();
  }else if(profileTab==="speedrun"){
   const speedRuns=Number(c.stats?.speed_runs||0),bestStage=Number(c.progress?.highestEver||0);
   body='<section class="speedrun-container"><div class="speedrun-eyebrow">ИСПЫТАНИЕ СКОРОСТИ</div><h2 class="speedrun-title">Спидран Башни</h2><div class="speedrun-record-row"><div class="speedrun-record"><small>РЕКОРД ЭТАПА</small><strong>'+bestStage+' / 250</strong><small>Ускоренные бои ×2: '+speedRuns+'</small></div><button class="speedrun-status" type="button" disabled>В ПРОЦЕССЕ</button></div><p class="speedrun-description">Отслеживание быстрых забегов и прогресса. Ускоренные бои ×2 учитываются отдельно.</p><p class="speedrun-note">Результаты обновляются по событиям игры; отдельный таймер не запускается в фоне.</p></section>';
  }else if(profileTab==="paragon"){
   const config=balance.paragon||{},p=c.paragon||{level:0,xp:0,stats:{}},stats=p.stats||{},unlock=Math.max(1,Number(config.unlock_level)||100),maxLevel=Math.max(1,Number(config.max_level)||100),xpPer=Math.max(1,Number(config.xp_per_point)||500000),pointsPerLevel=Math.max(1,Number(config.points_per_level)||1),cap=Math.max(0,Number(config.max_points_per_stat)||30);
   const unlocked=Number(c.level)>=unlock,available=Math.max(0,(Number(p.level)||0)*pointsPerLevel),spent=Object.values(stats).reduce((sum,value)=>sum+Math.max(0,Number(value)||0),0),free=Math.max(0,available-spent);
   const progress=unlocked?(Number(p.level)>=maxLevel?100:Math.max(0,Math.min(100,(Number(p.xp)||0)/xpPer*100))):Math.max(0,Math.min(100,Number(c.level)/unlock*100));
   const formatPct=value=>(Math.max(0,Number(value)||0)*100).toFixed(2).replace(/\.00$/,"").replace(/(\.\d)0$/,"");
   const definitions=[
    {id:"attack",name:"Атака",desc:"Увеличивает наносимый героем урон",rate:Number(config.bonuses?.attack_per_point)||0,icon:'<path d="M74 8 92 26 40 78 22 60Z"/><path d="m14 86 18-18 16 16-18 18Z"/><path d="m63 19 18 18"/>',tone:"attack"},
    {id:"health",name:"Здоровье",desc:"Увеличивает максимальный запас здоровья",rate:Number(config.bonuses?.health_per_point)||0,icon:'<path d="M50 88S12 65 12 38C12 15 40 9 50 32 60 9 88 15 88 38c0 27-38 50-38 50Z"/>',tone:"health"},
    {id:"defense",name:"Защита",desc:"Повышает защиту и стойкость в бою",rate:Number(config.bonuses?.defense_per_point)||0,icon:'<path d="M50 7 86 20v27c0 22-14 37-36 47C28 84 14 69 14 47V20Z"/><path d="m31 49 13 13 26-29"/>',tone:"defense"},
    {id:"critical",name:"Критический шанс",desc:"Повышает вероятность критического удара",rate:Number(config.bonuses?.critical_per_point)||0,icon:'<circle cx="50" cy="50" r="37"/><circle cx="50" cy="50" r="17"/><path d="M50 4v17M50 79v17M4 50h17M79 50h17"/>',tone:"critical"},
    {id:"resistance",name:"Сопротивление урону",desc:"Снижает входящий урон от противников",rate:Number(config.bonuses?.resistance_per_point)||0,icon:'<path d="M50 7 88 29v42L50 93 12 71V29Z"/><path d="m29 50 14 14 29-31"/>',tone:"resistance"}
   ];
   const nodes=definitions.map(item=>{
    const rank=Math.max(0,Number(stats[item.id])||0),bonus=rank*item.rate,canAdd=unlocked&&free>0&&rank<cap;
    return '<article class="tb-paragon-node tb-paragon-'+item.tone+'"><div class="tb-paragon-node-head"><span class="tb-paragon-node-icon"><svg viewBox="0 0 100 100" aria-hidden="true">'+item.icon+'</svg></span><span class="tb-paragon-rank">'+rank+' / '+cap+'</span></div><h3>'+item.name+'</h3><p>'+item.desc+'</p><strong class="tb-paragon-bonus">+'+formatPct(bonus)+'%</strong><small>+'+formatPct(item.rate)+'% за очко</small><button type="button" data-paragon-assign="'+item.id+'" '+(canAdd?'':'disabled')+'>ВЛОЖИТЬ ОЧКО</button></article>';
   }).join("");
   const resetCost=Math.max(0,Number(config.reset_cost_silver)||0),canReset=spent>0&&Number(c.silver)>=resetCost;
   body='<section class="tb-paragon-panel"><header class="tb-paragon-heading"><div><span class="tb-eyebrow">ПОСТОЯННОЕ РАЗВИТИЕ · ПОСЛЕ 100 УРОВНЯ</span><h2>ПАРАГОН</h2><p>Первое очко выдаётся на 100 уровне; далее — по одному за каждые '+xpPer.toLocaleString('ru-RU')+' опыта.</p></div><div class="tb-paragon-level"><b>'+Number(p.level||0)+'<small> / '+maxLevel+'</small></b><span>УРОВЕНЬ ПАРАГОНА</span></div></header><div class="tb-paragon-progress"><div class="tb-paragon-progress-copy"><span>'+(unlocked?(Number(p.level)>=maxLevel?'МАКСИМАЛЬНЫЙ УРОВЕНЬ ПАРАГОНА':'ОПЫТ ДО СЛЕДУЮЩЕГО ОЧКА'):'ДО ОТКРЫТИЯ ПАРАГОНА · УРОВЕНЬ ГЕРОЯ '+c.level+' / '+unlock)+'</span><b>'+Math.round(progress)+'%</b></div><div class="tb-paragon-progress-track"><i style="width:'+progress+'%"></i></div></div><div class="tb-paragon-points"><div><span>ДОСТУПНО ОЧКОВ</span><b>'+free+'</b></div><div><span>РАСПРЕДЕЛЕНО</span><b>'+spent+' / '+available+'</b></div><div><span>СЕРЕБРО</span><b>'+Number(c.silver||0).toLocaleString('ru-RU')+'</b></div></div>'+(unlocked?'':'<p class="tb-paragon-locked">Парагон откроется после достижения 100 уровня. Уже сейчас можно посмотреть все ветви и их бонусы.</p>')+'<div class="tb-paragon-tree"><div class="tb-paragon-core"><span>✦</span><b>ПУТЬ ГЕРОЯ</b><small>'+Number(p.level||0)+' ОЧКОВ СИЛЫ</small></div><div class="tb-paragon-nodes">'+nodes+'</div></div><footer class="tb-paragon-footer"><p>Каждое очко усиливает выбранную характеристику навсегда. В каждой ветви можно вложить до '+cap+' '+ruPoints(cap)+'.</p><button type="button" data-paragon-reset '+(canReset?'':'disabled')+'>СБРОСИТЬ РАСПРЕДЕЛЕНИЕ · '+resetCost.toLocaleString('ru-RU')+' СЕРЕБРА</button></footer></section>';
  }else if(profileTab==="stash"){
   const rank={"Обычная":0,"Редкая":1,"Эпическая":2,"Легендарная":3,"Богоподобная":4},stash=(engine.state.stash||[]).map(item=>'<article class="tb-system-row"><div><b>'+esc(item.name)+'</b><small>'+esc(item.rarity)+((item.itemLevel??item.item_level)!=null?' · Уровень предмета '+(item.itemLevel??item.item_level):'')+'</small></div><button data-stash-withdraw="'+item.id+'">ЗАБРАТЬ</button></article>').join(""),depositable=(c.bag||[]).filter(item=>item.rarity&&rank[item.rarity]>=rank[balance.stash.min_rarity]&&!item.bound&&!item.bossLoot).map(item=>'<article class="tb-system-row"><div><b>'+esc(item.name)+'</b><small>'+esc(item.rarity)+((item.itemLevel??item.item_level)!=null?' · Уровень предмета '+(item.itemLevel??item.item_level):'')+'</small></div><button data-stash-deposit="'+item.id+'">В ОБЩИЙ СТЕШ</button></article>').join("");
   body='<section class="tb-system-card"><h2>Общий стеш · '+(engine.state.stash||[]).length+'/'+balance.stash.slots+'</h2><p>Предметы от '+esc(balance.stash.min_rarity)+' и выше.</p>'+(stash||'<small>Общий стеш пуст.</small>')+'<h3>Экипировка для передачи</h3>'+(depositable||'<small>Нет подходящих предметов.</small>')+'</section>';
  }else if(profileTab==="merchant"){
   body='<section class="tb-system-card"><h2>Торговец картами</h2><p>Покупка новых карт и удаление лишних из колоды.</p>'+cardMerchantMarkup(c)+'</section>';
  }else if(profileTab==="relics"){
   body=profileRelicShopMarkup(c);
  }else if(profileTab==="gear"){
   body=equipmentCollectionMarkup(c);
  }else if(profileTab==="collection"){
   body=equipmentCollectionJournalMarkup(c);
  }else if(profileTab==="presets"){
   body=equipmentPresetsMarkup(c);
  }else{
   const tools='<div class="tb-bag-tools"><button data-action="equip-best">АВТО-ЭКИПИРОВКА</button><button data-action="salvage-gray">РАЗОБРАТЬ СЕРЫЙ МУСОР</button></div>';
   const labels={attack:"АТК",defense:"ЗАЩ",health:"ОЗ",crit:"КРИТ",critDamage:"КРИТ. УРОН",evasion:"УКЛОН",dodge:"УКЛОН",spellPower:"СИЛА МАГИИ",fireDamage:"ОГОНЬ",iceDamage:"ЛЁД",darkDamage:"ТЬМА"};
   const percentStats=new Set(["crit","critDamage","evasion","dodge","attackSpeed","critChance","criticalChance","critical_chance","crit_chance","evasionChance","evasion_chance","dodgeChance"]);
   const formatStat=(key,value)=>percentStats.has(key)?((Number(value)>0?"+":"")+(Number(value)*100).toFixed(1).replace(/\.0$/,"")+"%"):((Number(value)>0?"+":"")+Number(value).toFixed(0));
   const isEquipment=item=>!!(item&&item.stats&&item.rarity&&(item.type==="equipment"||Number.isInteger(item.slot)||["weapon","chest","head","helmet","legs","boots","hands","accessory","amulet","offhand","ring","belt"].includes(item.slot)));
   const itemScore=item=>Object.values(effectiveEquipmentStats(item)||{}).reduce((sum,value)=>sum+Number(value||0),0);
   const upgradeSlotIx=item=>({weapon:0,chest:1,head:2,legs:3,hands:4,accessory:5,amulet:5,offhand:6,ring:7,belt:8})[item&&item.slot]??-1;
   const upgradeDelta=item=>{if(!item||!isEquipment(item))return -1e9;const ix=upgradeSlotIx(item);if(ix<0)return -1e9;const cur=c.gear[ix];if(!cur)return itemScore(item)+1e6;if(cur.id===item.id)return -1e9;return itemScore(item)-itemScore(cur);};
   const itemKey=item=>String(item.itemId||item.type||"");
   const isConsumable=item=>["healing_potion","antidote","pvp_talent_reset"].includes(item.type)||!!engine.inventoryChestKind(item)||!!balance.economy?.consumables?.[itemKey(item)];
   const isMaterial=item=>["craft_material","enhancement_stone","refine_stone","chisel","enchant_scroll"].includes(item.type)||["craft_material","enhancement_stone","refine_stone","chisel","enchant_scroll"].includes(itemKey(item));
   const isUpgrade=item=>["enhancement_stone","refine_stone","chisel","enchant_scroll","stone_cache","repair_kit","silver_charm","potion_case","refine_10","refine_20","refine_guard","extra_socket","pity_token"].includes(itemKey(item))||["safe_refine","socket","pity","potion_capacity"].includes(item.type);
   const isRelic=item=>item.type==="relic"||item.category==="relic"||item.kind==="relic"||item.isRelic===true;
   const bagDisplayTotal=(c.bag||[]).filter(item=>String(item?.type||"").toLowerCase()!=="equipment").length;
   const bagEquipmentTotal=(c.bag||[]).length-bagDisplayTotal;
   const visibleBag=(c.bag||[]).filter(item=>{
    if(String(item?.type||"").toLowerCase()==="equipment")return false;
    const equipment=isEquipment(item),consumable=isConsumable(item),material=isMaterial(item),relic=isRelic(item);
    if(bagFilter==="consumables"&&!consumable)return false;
    if(bagFilter==="materials"&&!material)return false;
    if(bagFilter==="upgrades"&&!isUpgrade(item))return false;
    if(bagFilter==="relics"&&!relic)return false;
    if(bagFilter==="other"&&!(isUpgrade(item)||relic))return false;
    if(bagRarityFilter!=="all"&&String(item.rarity||"").toLowerCase()!==bagRarityFilter)return false;
    if(bagPurposeFilter==="use"&&!consumable)return false;
    if(bagPurposeFilter==="craft"&&!material)return false;
    return true;
   }).sort((x,y)=>bagSort==="upgrade"?(upgradeDelta(y)-upgradeDelta(x)||itemScore(y)-itemScore(x)):bagSort==="rarity"?({"богоподобная":5,"легендарная":4,"эпическая":3,"редкая":2,"обычная":1}[String(y.rarity||"").toLowerCase()]||0)-({"богоподобная":5,"легендарная":4,"эпическая":3,"редкая":2,"обычная":1}[String(x.rarity||"").toLowerCase()]||0):bagSort==="level"?(Number(y.itemLevel)||0)-(Number(x.itemLevel)||0):bagSort==="name"?itemBagTitle(x).localeCompare(itemBagTitle(y),"ru"):itemScore(y)-itemScore(x));
   const renderItem=item=>{const equipment=isEquipment(item),ix=({weapon:0,chest:1,head:2,legs:3,hands:4,accessory:5,amulet:5,offhand:6,ring:7,belt:8})[item.slot]??-1,current=ix>=0?c.gear[ix]:null,itemStats=equipment?effectiveEquipmentStats(item):{},currentStats=effectiveEquipmentStats(current),stats=equipment?'<div class="tb-item-stats">'+Object.entries(itemStats).filter(([,v])=>Number(v)!==0).map(([key,value])=>{const delta=Number(value)-(Number(currentStats?.[key])||0),cls=Number(value)<0?"is-worse":delta>0?"is-better":delta<0?"is-worse":"is-equal";return '<span class="'+cls+'">'+(labels[key]||esc(key))+' '+formatStat(key,value)+(current?" ("+formatStat(key,delta)+")":"")+'</span>';}).join("")+'</div>':'';let actions='';if(engine.inventoryChestKind(item)){if(inventoryChestReceipt?.key===JSON.stringify([c.id,item.id]))actions+='<p class="tb-item-detail-description tb-inventory-chest-receipt" role="status">'+esc(inventoryChestReceipt.text)+'</p>';actions+='<button type="button" data-open-inventory-chest="'+esc(item.id)+'" '+(item.locked?'disabled':'')+'>ОТКРЫТЬ СУНДУК</button>';}if(item.type==="healing_potion")actions+='<button data-belt-assign="'+item.id+'">В ПОЯС</button>';if(equipment)actions+='<button data-equip="'+esc(item.id)+'" '+(!engine.equipmentSlotAvailable(c,item)?'disabled':'')+'>'+(engine.equipmentSlotAvailable(c,item)?'НАДЕТЬ':'С '+engine.equipmentSlotUnlockLevel(item)+' УРОВНЯ')+'</button>'+itemProtectionControl(item)+'<button data-salvage="'+esc(item.id)+'" '+(!engine.canSalvageItem(c.id,item.id).allowed?'disabled':'')+'>РАЗОБРАТЬ</button>';if(item.type==="enhancement_stone")actions+=itemProtectionControl(item);if(item.type==="refine_stone")actions+='<small>Камень заточки</small>';if(item.type==="enhancement_stone")actions+='<small>'+esc(item.stoneType?.name||item.stoneType?.branch_id||item.stoneType?.branchId||"Камень")+' · '+esc(item.stoneType?.slot||"")+' · ур. '+(Number(item.level)||1)+'</small><small class="tb-stone-description">'+esc(stoneDescription(item)||item.description||"Неизвестный предмет")+'</small><button data-inspect-stone="'+item.id+'">ОПИСАНИЕ КАМНЯ</button>';if(item.type==="craft_material")actions+='<button data-craft-stone="1">КОВАТЬ КАМЕНЬ I · 20 МАТЕРИАЛОВ</button>';if(item.type==="enhancement_stone"&&item.level<balance.equipment.stone_max_level)actions+='<button data-merge="'+item.id+'" '+(item.locked||stoneMergeCount(c,item)<balance.equipment.stone_merge_count?"disabled":"")+' >СЛИТЬ 5 КАМНЕЙ</button>';if(item.type==="chisel")actions+='<button data-chisel-open="'+item.id+'">ПРИМЕНИТЬ ДОЛОТО</button>';if(item.type==="healing_potion")actions+='<small>Зелье применяется только во время боя</small>';if(item.type!=="healing_potion"&&item.type!=="chisel"&&(balance.economy.consumables?.[item.itemId||item.type]||item.type==="pvp_talent_reset"))actions+='<button data-use="'+item.id+'">ИСПОЛЬЗОВАТЬ</button>';const delta=equipment&&current?itemScore(item)-itemScore(current):null,deltaLabel=delta===null?"":(delta>=0?"+":"")+Math.round(delta)+" к силе";return '<article class="tb-bag-item '+(equipment?'rarity-'+rarityClass(item.rarity):'')+(item.locked?' is-protected':'')+'"><button type="button" class="tb-item-tile-open" data-item-select="'+item.id+'" aria-label="Подробнее: '+esc(itemBagTitle(item))+'"><div class="tb-bag-item-art">'+inventoryIconHtml(item,equipment)+'</div><span class="tb-bag-item-name">'+esc(itemBagTitle(item))+'</span>'+(equipment?'':'<span class="tb-bag-item-description">'+esc(itemDescriptionText(item))+'</span>')+'<small>'+(equipment?'УР. '+(item.itemLevel||1):(Number(item.quantity)>1?'КОЛ-ВО '+item.quantity:''))+'</small>'+(delta!==null?'<small class="tb-bag-delta '+(delta>=0?'is-up':'is-down')+'">'+deltaLabel+'</small>':'')+(item.locked?'<span class="tb-protected-mark">ЗАЩИЩЁН</span>':'')+'<span class="tb-open-hint">ПОДРОБНЕЕ ›</span></button>'+actions+'</article>';};
   const filterButton=(attribute,value,label,current)=>'<button type="button" data-'+attribute+'="'+value+'" class="'+(current===value?"active":"")+'">'+label+'</button>';
   const filters='<div class="tb-bag-filter-panel"><div class="tb-bag-filter-group"><small>ТИП ПРЕДМЕТА</small><div class="tb-gear-filter tb-bag-filters">'+filterButton("bag-filter","all","ВСЁ",bagFilter)+filterButton("bag-filter","consumables","РАСХОДНИКИ",bagFilter)+filterButton("bag-filter","materials","МАТЕРИАЛЫ",bagFilter)+filterButton("bag-filter","upgrades","УЛУЧШЕНИЯ",bagFilter)+filterButton("bag-filter","relics","РЕЛИКВИИ",bagFilter)+'</div></div><div class="tb-bag-filter-group"><small>РЕДКОСТЬ</small><div class="tb-gear-filter tb-bag-filters">'+filterButton("bag-rarity","all","ВСЕ",bagRarityFilter)+filterButton("bag-rarity","обычная","ОБЫЧНАЯ",bagRarityFilter)+filterButton("bag-rarity","редкая","РЕДКАЯ",bagRarityFilter)+filterButton("bag-rarity","эпическая","ЭПИЧЕСКАЯ",bagRarityFilter)+filterButton("bag-rarity","легендарная","ЛЕГЕНДАРНАЯ",bagRarityFilter)+filterButton("bag-rarity","богоподобная","БОГОПОДОБНАЯ",bagRarityFilter)+'</div></div><div class="tb-bag-filter-group"><small>НАЗНАЧЕНИЕ</small><div class="tb-gear-filter tb-bag-filters">'+filterButton("bag-purpose","all","ЛЮБОЕ",bagPurposeFilter)+filterButton("bag-purpose","use","ИСПОЛЬЗОВАТЬ",bagPurposeFilter)+filterButton("bag-purpose","craft","КРАФТ",bagPurposeFilter)+'</div></div></div>';
   const sortNames={power:"ПО СИЛЕ",upgrade:"УЛУЧШЕНИЯ ПЕРВЫМИ",rarity:"ПО РЕДКОСТИ",level:"ПО УРОВНЮ",name:"ПО НАЗВАНИЮ"},sortControl='<button type="button" class="tb-bag-sort" data-bag-sort="cycle">СОРТИРОВКА · '+sortNames[bagSort]+'</button>'
   const selected=selectedItemId?(visibleBag.find(item=>item.id===selectedItemId)||(c.gear||[]).find(item=>item?.id===selectedItemId)||null):null;
   const selectedStones=selected&&isEquipment(selected)?matchingStonesForItem(c,selected):[];
   const selectedSockets=selected&&isEquipment(selected)?installedGemsOf(selected):[];
   const hasOpenSocket=!!(selected&&isEquipment(selected)&&Math.max(0,Number(selected.socketsAvailable)||0)>selectedSockets.length);
   const selectedEquipped=!!(selected&&(c.gear||[]).some(item=>item&&item.id===selected.id));
   const chiselCount=(c.bag||[]).filter(item=>item.type==="chisel").reduce((n,item)=>n+Math.max(1,Number(item.quantity)||1),0);
   const refineCount=(c.bag||[]).filter(item=>item.type==="refine_stone").reduce((n,item)=>n+Math.max(1,Number(item.quantity)||1),0);
   const upgradeActions=selected&&isEquipment(selected)?'<div class="tb-gear-upgrade-actions"><div><b>ЗАТОЧКА +'+Number(selected.refine||0)+'</b><small>Камней заточки: '+refineCount+'</small><button type="button" data-refine-item="'+esc(selected.id)+'" '+(!refineCount||lockedRefineBlocked(c,selected)||Number(selected.refine||0)>=Number(balance.equipment.refine_max)?"disabled":"")+'>ЗАТОЧИТЬ</button></div><div><b>ГНЕЗДА · '+selectedSockets.length+'/'+Number(selected.socketsAvailable||0)+'</b><small>Долота: '+chiselCount+'</small><button type="button" data-add-socket="'+esc(selected.id)+'" '+(!chiselCount||Number(selected.socketsAvailable||0)>=Number(balance.equipment.max_sockets)?"disabled":"")+'>СДЕЛАТЬ ОТВЕРСТИЕ</button></div></div>':"";
   const stonePickerMarkup=selected&&stonePickerItemId===selected.id&&hasOpenSocket?equipmentStonePicker(c,selected,selectedStones):"";
   const detail=selected?(()=>{const markup=renderItem(selected),actionMatch=selectedEquipped?null:markup.match(/<\/button>([\s\S]*?)<\/article>/),statsMarkup=markup.match(/<div class="tb-item-stats">[\s\S]*?<\/div>/)?.[0]||"",description=itemDescriptionText(selected),ix=({weapon:0,chest:1,head:2,legs:3,hands:4,accessory:5,amulet:5,offhand:6,ring:7,belt:8})[selected.slot]??-1,current=ix>=0?c.gear[ix]:null,comparison=isEquipment(selected)&&!selectedEquipped?equipmentPreviewPanel(c,{kind:"equip",itemId:selected.id},"ЕСЛИ НАДЕТЬ"):"";const insertButton=hasOpenSocket&&selectedStones.length?'<button type="button" data-stone-picker="'+esc(selected.id)+'">'+(stonePickerItemId===selected.id?"СКРЫТЬ КАМНИ":"ВСТАВИТЬ КАМЕНЬ")+'</button>':"";const chiselTargetsMarkup=selected?.type==="chisel"?(()=>{const targets=(c.gear||[]).filter(item=>item&&item.stats&&item.rarity&&Number(item.socketsAvailable||0)<Number(balance.equipment.max_sockets));return '<div class="tb-chisel-targets"><b>ВЫБЕРИ НАДЕТЫЙ ПРЕДМЕТ</b>'+(targets.length?targets.map(item=>'<button type="button" data-chisel-target="'+esc(item.id)+'"><span>'+esc(itemBagTitle(item))+'</span><small>'+Number(item.socketsAvailable||0)+' / '+Number(balance.equipment.max_sockets)+' гнёзд</small><strong>СОЗДАТЬ ГНЕЗДО</strong></button>').join(""):'<p>На надетых предметах уже открыты все доступные гнёзда.</p>')+'</div>';})():"";const socketMarkup=selectedSockets.length?'<div class="tb-installed-gems"><b>КАМНИ В ГНЕЗДАХ</b>'+selectedSockets.map((gem,index)=>'<div class="tb-installed-gem"><span><strong>'+esc(gem.stoneType?.name||gem.stoneType?.branch_id||"Камень усиления")+'</strong><small>Уровень '+(Number(gem.level)||1)+' · '+esc(stoneDescription(gem)||"Бонус специализации")+'</small></span><button type="button" data-extract-gem="'+esc(selected.id)+'" data-gem-index="'+index+'">ИЗВЛЕЧЬ</button></div>').join("")+'</div>':"";return '<dialog class="tb-item-detail-overlay" aria-label="Предмет" data-item-modal-id="'+esc(selected.id)+'"><section class="tb-item-detail-sheet '+(isEquipment(selected)?'':'tb-item-detail-compact')+'"><button type="button" class="tb-item-detail-close" data-item-select="">×</button><div class="tb-item-detail-art">'+inventoryIconHtml(selected,isEquipment(selected))+'</div><h3>'+esc(itemBagTitle(selected))+'</h3><p class="tb-item-detail-description">'+esc(description||"Неизвестный предмет")+'</p>'+comparison+(statsMarkup||"")+socketMarkup+chiselTargetsMarkup+(Number(selected.quantity)>1?'<p>Количество: '+Number(selected.quantity)+'</p>':'')+(isEquipment(selected)?equipmentPreviewPanel(c,{kind:"refine",itemId:selected.id},"ЗАТОЧКА")+reforgePanelMarkup(c,selected):"")+upgradeActions+'<div class="tb-item-detail-actions">'+(actionMatch?.[1]||(selectedEquipped?itemProtectionControl(selected):""))+insertButton+'</div>'+stonePickerMarkup+(isEquipment(selected)?refinementHistoryMarkup(c,selected.id):"")+'</section></dialog>';})():"";
   const parts=equipmentCollectionMarkup(c,true);
   const kitSlot=["equip_weapon","equip_chest","equip_helm","equip_boots","equip_gloves","equip_amulet","equip_shield","equip_ring","equip_belt"];
   const slotCell=index=>{const item=parts.slots[index],name=parts.names[index];return '<button type="button" class="tb-inv-slot '+(item?'is-filled rarity-'+rarityClass(item.rarity):'is-empty')+(item&&item.id===selectedItemId?' is-selected':'')+'" '+(item?'data-refine-glow="'+equipmentRefineGlowTier(item.refine)+'" data-item-select="'+esc(item.id)+'"':'disabled')+' aria-label="'+esc(name+(item?": "+itemBagTitle(item):": пусто"))+'">'+(item?inventoryIconHtml(item,true):'<img class="tb-inv-slot-ghost" src="./assets/ui/kit/'+kitSlot[index]+'.png" alt="">')+(item&&Number(item.refine)?'<em>+'+Number(item.refine)+'</em>':'')+(item?.locked?'<i class="tb-inv-lock" aria-label="Предмет защищён">🔒</i>':'')+'</button>';};
   const powerValue=Number(engine.combatPower(c)||0).toLocaleString("ru-RU"),equippedCount=parts.slots.filter(Boolean).length;
   const heroPanel='<section class="tb-inv-hero"><h3 class="tb-inv-ribbon"><img src="./assets/ui/screens-rebuild/inv-ribbon-equipment.png" alt="Снаряжение"></h3><div class="tb-inv-doll"><div class="tb-inv-col">'+[2,1,4,3,0].map(slotCell).join("")+'</div><div class="tb-inv-figure"><img src="'+esc(characterArt(c))+'"'+heroArtFallbackAttrs(c)+' alt="'+esc(clsName(c))+'" loading="eager"></div><div class="tb-inv-col">'+[5,7,6,8].map(slotCell).join("")+'</div></div><div class="tb-inv-power"><span><small>Боевая сила</small><b>'+powerValue+'</b></span><em>'+equippedCount+' / 9 надето · комплект '+parts.setPieces+' / 9</em></div></section>';
   const activeFilter=["upgrades","relics"].includes(bagFilter)?"other":bagFilter;
   const tabsMarkup=[["all","Все"],["equipment","Снаряжение"],["consumables","Расходники"],["materials","Материалы"],["other","Другое"]].map(([k,l])=>k==="equipment"?'<button type="button" role="tab" data-tab="gear" aria-label="Открыть снаряжение"><img src="./assets/ui/screens-rebuild/inv-tab-equipment.png" alt=""><span>'+l+'</span></button>':'<button type="button" role="tab" data-bag-filter="'+k+'" class="'+(activeFilter===k?"is-active":"")+'" aria-selected="'+(activeFilter===k)+'"><img src="./assets/ui/screens-rebuild/inv-tab-'+k+'.png" alt=""><span>'+l+'</span></button>').join("");
   const slotIx=item=>({weapon:0,chest:1,head:2,legs:3,hands:4,accessory:5,amulet:5,offhand:6,ring:7,belt:8})[item.slot]??-1;
   const lockSvg='<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2h1v8H3V7Zm2 0h4V5a2 2 0 0 0-4 0Z" fill="currentColor"/></svg>';
   const tile=item=>{const eq=isEquipment(item),cmp=eq?upgradeDelta(item):0,qty=Number(item.quantity)>1?Number(item.quantity):0;return '<button type="button" class="tb-inv-tile '+(item.rarity?'rarity-'+rarityClass(item.rarity):'is-plain')+(item.id===selectedItemId?' is-selected':'')+(item.locked?' is-protected':'')+'" '+(eq?'data-refine-glow="'+equipmentRefineGlowTier(item.refine)+'" ':'')+'data-item-select="'+esc(item.id)+'" aria-label="'+esc(itemBagTitle(item))+'">'+inventoryIconHtml(item,eq)+(qty?'<b class="tb-inv-qty">'+qty+'</b>':eq?'<b class="tb-inv-qty is-level">'+(Number(item.itemLevel)||1)+'</b>':'')+(cmp>0?'<i class="tb-inv-cmp is-up" aria-label="лучше надетого">▲</i>':cmp<0&&cmp>-1e8?'<i class="tb-inv-cmp is-down" aria-label="хуже надетого">▼</i>':'')+(item.locked?'<i class="tb-inv-lock">'+lockSvg+'</i>':'')+'</button>';};
   const itemsPanel='<section class="tb-inv-items"><div class="tb-inv-tabs" role="tablist">'+tabsMarkup+'</div><div class="tb-inv-toolbar"><span>Предметов: <b>'+visibleBag.length+'</b> / '+bagDisplayTotal+'</span><button type="button" class="tb-bag-sort" data-bag-sort="cycle">'+sortNames[bagSort]+' ⇅</button></div>'+(bagEquipmentTotal?'<small class="tb-inv-gear-note">Снаряжение: '+bagEquipmentTotal+' · во вкладке «На персонаже»</small>':'')+'<div class="tb-inv-grid">'+(visibleBag.length?visibleBag.map(tile).join(""):'<p class="tb-inv-empty">Здесь пока пусто.</p>')+'</div><div class="tb-inv-tools"><button type="button" data-action="open-workshop">МАСТЕРСКАЯ</button></div></section>';
   let dock="",overlay="";
   if(selected){
    const eq=isEquipment(selected),mk=renderItem(selected),rawStats=(mk.match(/<div class="tb-item-stats">[\s\S]*?<\/div>/)||[""])[0],statsHtml=selectedEquipped?rawStats.replace(/ \([^)]*\)<\/span>/g,"</span>"):rawStats;
    const actionsHtml=selectedEquipped?'<button type="button" data-unequip-slot="'+(c.gear||[]).indexOf(selected)+'">СНЯТЬ</button>':(mk.match(/<\/button>([\s\S]*?)<\/article>/)?.[1]||"");
    const dl=eq&&!selectedEquipped?upgradeDelta(selected):-1e9,cmpHtml=dl>1e5?'<p class="tb-inv-dock-cmp is-up">▲ Слот пуст — можно надеть</p>':dl>0?'<p class="tb-inv-dock-cmp is-up">▲ Лучше надетого на '+Math.round(dl)+'</p>':dl<0&&dl>-1e8?'<p class="tb-inv-dock-cmp is-down">▼ Хуже надетого на '+Math.round(-dl)+'</p>':dl===0?'<p class="tb-inv-dock-cmp">= Равно надетому</p>':'';
    const moreBtn=(eq||selected.type==="enhancement_stone")?'<button type="button" data-inv-detail="1">УЛУЧШЕНИЕ</button>':"";
    if(!selectedEquipped)dock='<section class="tb-inv-dock '+(selected.rarity?'rarity-'+rarityClass(selected.rarity):'')+'"><button type="button" class="tb-inv-dock-close" data-item-select="" aria-label="Закрыть">×</button><div class="tb-inv-dock-main"><div class="tb-inv-dock-art">'+inventoryIconHtml(selected,eq)+'</div><div class="tb-inv-dock-info"><h4>'+esc(itemBagTitle(selected))+'</h4><p class="tb-inv-dock-rarity">'+esc(selected.rarity||"Предмет")+(eq?' · ур. '+(Number(selected.itemLevel)||1):(Number(selected.quantity)>1?' · '+Number(selected.quantity)+' шт.':''))+(selectedEquipped?' · надето':'')+'</p>'+cmpHtml+statsHtml+'<p class="tb-inv-dock-desc">'+esc(itemDescriptionText(selected)||"")+'</p>'+'</div></div><div class="tb-inv-dock-actions">'+actionsHtml+moreBtn+'</div></section>';
    if(selectedEquipped)overlay=parts.gearDetail;else if(invDetailOpen||selected.type==="chisel"||stonePickerItemId===selected.id){overlay=detail;dock="";}
   }
   const setBlock='<details class="tb-inv-set"><summary>Комплект специализации · '+parts.setPieces+' / 9</summary>'+parts.setPanel+'</details>';
   body='<section class="tb-inventory"><div class="tb-inv-layout">'+itemsPanel+heroPanel+'</div>'+setBlock+refinementHistoryMarkup(c)+dock+overlay+'</section>';

  }
   const upgradeModal="";
  const sheetSubnav=(items)=>'<nav class="tb-profile-hub-subnav tb-sheet-subnav" aria-label="Разделы">'+items.map(([k,l])=>'<span role="button" tabindex="0" data-tab="'+k+'"'+(profileTab===k?' class="is-active" aria-current="page"':'')+'>'+l+'</span>').join("")+'</nav>';
  if(["gear","bag","collection","presets","relics","stash","merchant"].includes(profileTab))body=sheetSubnav([["gear","На персонаже"],["bag","Рюкзак"],["collection","Коллекция"],["presets","Наборы"],["relics","Реликвии"],["stash","Общий стеш"],["merchant","Торговец картами"]])+body;
  if(profileTab==="craft")body=sheetSubnav([["speedrun","Спидран"],["paragon","Парагон"]])+body;
  return heroProfileTopBar(c)+sheetTabsMarkup(profileTab)+'<section class="tb-profile tb-sheet-tab-shell"><div class="tb-profile-content">'+body+'</div></section>';
 }
 const SHOP_PRODUCT_META=Object.freeze({
  xp_10:{name:"Настой знания",description:"+10% к получаемому опыту на 60 минут",group:"Эликсиры опыта"},
  xp_20:{name:"Эликсир знания",description:"+20% к получаемому опыту на 60 минут",group:"Эликсиры опыта"},
  xp_50:{name:"Радужный эликсир опыта · III",description:"+50% к получаемому опыту на 60 минут",group:"Эликсиры опыта"},
  xp_100:{name:"Песочные часы опыта · IV",description:"Удваивают получаемый опыт на 60 минут",group:"Эликсиры опыта"},
  heal_10:{name:"Малое зелье лечения",description:"Восстанавливает 10% максимального здоровья",group:"Зелья лечения"},
  heal_25:{name:"Зелье лечения",description:"Восстанавливает 25% максимального здоровья",group:"Зелья лечения"},
  heal_35:{name:"Большое зелье лечения",description:"Восстанавливает 35% максимального здоровья",group:"Зелья лечения"},
  heal_50:{name:"Свиток большого исцеления",description:"Восстанавливает 50% максимального здоровья",group:"Зелья лечения"},
  drop_20:{name:"Знак искателя",description:"+20% к шансу добычи экипировки и трофеев на 60 минут",group:"Благословения добычи"},
  drop_50:{name:"Звёздный компас",description:"+50% к шансу добычи экипировки и трофеев на 60 минут",group:"Благословения добычи"},
  drop_75:{name:"Чаша удачи",description:"+75% к шансу добычи экипировки и трофеев на 60 минут",group:"Благословения добычи"},
  drop_100:{name:"Сундук удачи",description:"Удваивает шанс добычи экипировки и трофеев на 60 минут",group:"Благословения добычи"},
  repair_kit:{name:"Набор полевого кузнеца",description:"Между боями восстанавливает 10% максимального здоровья",group:"Подготовка к походу"},
  silver_charm:{name:"Амулет серебряной жилы",description:"+10% серебра за победы в течение 60 минут",group:"Подготовка к походу"},
  potion_case:{name:"Пояс алхимика",description:"Навсегда увеличивает максимальный размер стопки лечебных зелий на 5",group:"Подготовка к походу"},
  refine_10:{name:"Точильный камень · I",description:"+10 процентных пунктов к шансу заточки на 60 минут",group:"Мастерская кузнеца"},
  refine_20:{name:"Кристалл мастерства",description:"+20 процентных пунктов к шансу заточки на 60 минут",group:"Мастерская кузнеца"},
  refine_guard:{name:"Печать кузнеца",description:"Сохраняет уровень предмета при одной неудачной заточке",group:"Мастерская кузнеца"},
  stone_cache:{name:"Сундук камней усиления",description:"Даёт 3 камня усиления для выбранной специализации. Сначала выбери ветку",group:"Мастерская кузнеца"},
  extra_socket:{name:"Алмазный резец",description:"Добавляет 1 гнездо первому надетому предмету, у которого есть свободное место",group:"Мастерская кузнеца"},
  pity_token:{name:"Звезда судьбы",description:"Подводит счётчик гарантии к следующему боссу: его легендарная добыча становится гарантированной",group:"Благословения добычи"},
  megaphone:{name:"Рупор",description:"Отправляет одно сообщение в мировой чат. Тратится при отправке",group:"Подготовка к походу"},
 });
 const SHOP_ACTIVE_IDS=new Set([
  "heal_10","heal_25","heal_35","heal_50",
  "xp_10","xp_20","xp_50","xp_100",
  "drop_20","drop_50","drop_75","drop_100",
  "repair_kit","silver_charm","potion_case",
  "refine_10","refine_20","refine_guard","stone_cache","extra_socket","pity_token","megaphone",
 ]);
 const SHOP_PRODUCT_ART=Object.freeze({
  "xp_10":ITEM_ART_BY_ID.xp_10,
  "xp_20":ITEM_ART_BY_ID.xp_20,
  "xp_50":ITEM_ART_BY_ID.xp_50,
  "xp_100":ITEM_ART_BY_ID.xp_100,
  "heal_10":ITEM_ART_BY_ID.heal_10,
  "heal_25":ITEM_ART_BY_ID.heal_25,
  "heal_35":ITEM_ART_BY_ID.heal_35,
  "heal_50":ITEM_ART_BY_ID.heal_50,
  "drop_20":ITEM_ART_BY_ID.drop_20,
  "drop_50":ITEM_ART_BY_ID.drop_50,
  "drop_75":ITEM_ART_BY_ID.drop_75,
  "drop_100":ITEM_ART_BY_ID.drop_100,
  "repair_kit":ITEM_ART_BY_ID.repair_kit,
  "silver_charm":ITEM_ART_BY_ID.silver_charm,
  "potion_case":ITEM_ART_BY_ID.potion_case,
  "refine_10":ITEM_ART_BY_ID.refine_10,
  "refine_20":ITEM_ART_BY_ID.refine_20,
  "refine_guard":ITEM_ART_BY_ID.refine_guard,
  "stone_cache":ITEM_ART_BY_ID.stone_cache,
  "extra_socket":ITEM_ART_BY_ID.extra_socket,
  "pity_token":ITEM_ART_BY_ID.pity_token,
  "megaphone":ITEM_ART_BY_ID.megaphone,
  "class_epic_assassin":"./assets/relics/fang.png",
  "class_epic_bishop":"./assets/relics/oracle.png",
  "class_epic_dragonkin":"./assets/relics/ember.png",
  "class_epic_destroyer":"./assets/relics/guardian.png",
  "class_epic_elemental":"./assets/relics/void.png",
  "class_epic_duelist":"./assets/relics/swift.png",
  "class_epic_shaman":"./assets/relics/wildfire.png",
  "pvp_talent_reset":"./assets/Castoms/image 16.jpeg",
  "pvp_xp_potion":"./assets/Castoms/image 2.jpeg",
  "cosmetic_chest_weapon":"./assets/relics/rune.png",
  "cosmetic_chest_frame":"./assets/relics/crown.png",
  "cosmetic_chest_death":"./assets/relics/phoenix.png",
  "ashen_blade":"./assets/relics/fang.png",
  "frostbite":"./assets/relics/frost.png",
  "starfall":"./assets/relics/starfall.png",
  "rune_frame":"./assets/relics/stormglass.png",
  "obsidian_frame":"./assets/relics/guardian.png",
  "starlight_frame":"./assets/relics/crown.png",
  "soul_embers":"./assets/relics/ember.png",
  "crystal_shatter":"./assets/relics/stormglass.png",
  "void_dissolve":"./assets/relics/void.png"
 });

 function cosmeticStoreMarkup(){
  const cfg=balance.cosmetics||{},chests=Array.isArray(cfg.chests)?cfg.chests:[],items=Array.isArray(cfg.items)?cfg.items.filter(item=>item.type!=="card_appearance"):[],owned=(engine.state.account?.cosmetics||[]).filter(id=>!cfg.items?.some(item=>item.id===id&&item.type==="card_appearance")),active=engine.state.account?.activeCosmetics||{},diamonds=Number(engine.state.account?.diamonds)||0;
  if(!chests.length)return "";
  const chestNames={weapon:"Облики оружия",frame:"Рамки профиля",death:"Эффекты гибели"};
  const chestArt={weapon:"cosmetic_chest_weapon",frame:"cosmetic_chest_frame",death:"cosmetic_chest_death"};
  const cards=chests.map(chest=>{
   const pool=items.filter(item=>chest.pool.includes(item.id)),remaining=pool.filter(item=>!owned.includes(item.id)).length,complete=remaining===0,artId=chestArt[chest.id]||"cosmetic_chest_weapon";
   return '<article class="tb-cosmetic-chest"><div class="tb-cosmetic-art">'+shopProductIconHtml({id:artId,type:artId})+'</div><div class="tb-cosmetic-copy"><b>'+esc(chestNames[chest.id]||chest.name)+'</b><small>'+esc(chest.name)+' · '+remaining+' из '+pool.length+' доступны</small><span>'+Number(chest.price).toLocaleString("ru-RU")+' алмазов</span></div><button type="button" data-cosmetic-buy="'+esc(chest.id)+'" '+(complete||diamonds<Number(chest.price)?"disabled":"")+'>'+(complete?"СОБРАНО":diamonds<Number(chest.price)?"НЕ ХВАТАЕТ":"ОТКРЫТЬ")+'</button></article>';
  }).join("");
  const collection=items.filter(item=>owned.includes(item.id)).map(item=>{
   const isActive=active[item.type]===item.id;
   return '<article class="tb-cosmetic-owned"><div class="tb-cosmetic-art">'+shopProductIconHtml({id:item.id,type:item.id})+'</div><div class="tb-cosmetic-copy"><b>'+esc(item.name)+'</b><small>'+esc(item.type==="weapon_skin"?"Облик оружия":item.type==="frame"?"Рамка профиля":"Эффект гибели")+'</small></div><button type="button" data-cosmetic-equip="'+esc(item.id)+'" '+(isActive?"disabled":"")+'>'+(isActive?"НАДЕТО":"ПРИМЕНИТЬ")+'</button></article>';
  }).join("");
  return '<section class="tb-cosmetic-store"><div class="tb-cosmetic-heading"><div><h3>ВНЕШНИЙ ВИД</h3><p>Косметические награды не влияют на силу героя</p></div><span>'+owned.length+'/'+items.length+'</span></div><div class="tb-cosmetic-grid">'+cards+'</div>'+(collection?'<div class="tb-cosmetic-collection"><h4>ТВОЯ КОЛЛЕКЦИЯ</h4><div class="tb-cosmetic-owned-grid">'+collection+'</div></div>':'<p class="tb-cosmetic-empty">Коллекция пока пуста. Открой первый сундук, чтобы получить косметический предмет.</p>')+'</section>';
 }
 function shopProductIconHtml(item){
  let potion=null;try{potion=window.TowerboundVisual210Rewards?.potionArt(item?.id);}catch(_){}
  const custom=potion||SHOP_PRODUCT_ART[item?.id];
  return custom?customItemImageHtml(custom,"tb-shop-item-art"+(potion?" tb210-potion-art":""),item):'<span class="tb-shop-art-fallback" data-tb-art-token="seal" aria-hidden="true"></span>';
 }
 function shopProductTag(id){
  if(id.startsWith("heal_"))return "ВОССТАНОВЛЕНИЕ";
  if(id.startsWith("xp_"))return "60 МИНУТ";
  if(id.startsWith("drop_"))return "60 МИНУТ";
  if(id.startsWith("refine_")&&id!=="refine_guard")return "60 МИНУТ";
  if(id==="refine_guard")return "1 ЗАТОЧКА";
  if(id==="repair_kit")return "МЕЖДУ БОЯМИ";
  if(id==="silver_charm")return "60 МИНУТ";
  if(id==="potion_case")return "НАВСЕГДА";
  if(id==="stone_cache")return "3 КАМНЯ";
  if(id==="extra_socket")return "1 ГНЕЗДО";
  if(id==="pity_token")return "ДО ГАРАНТИИ";
  if(id==="megaphone")return "1 СООБЩЕНИЕ";
  return "РАЗОВЫЙ ЭФФЕКТ";
 }
 function shopOverlayMarkup(){
  const c=live();if(!c)return "";
  const store=shopOverlayCurrency,cfg=balance.economy?.[store+"_store"]||{},money=store==="silver"?(Number(c.silver)||0):(Number(engine.state.account?.diamonds)||0);
  const entries=Object.entries(cfg).filter(([,value])=>typeof value==="number").concat((cfg.extra||[]).map(item=>[item.id,item]));
  const grouped={};
  entries.forEach(([id,entry])=>{
   const meta=SHOP_PRODUCT_META[id],price=typeof entry==="number"?entry:Number(entry?.price),art=SHOP_PRODUCT_ART[id];
   if(!SHOP_ACTIVE_IDS.has(id)||!meta||!art||!Number.isFinite(price))return;
   const healing=id.startsWith("heal_"),fraction=healing?Number(id.split("_")[1])/100:0,stack=healing?(c.bag||[]).find(item=>item.type==="healing_potion"&&Number(item.healFraction||0)===fraction):null;
   const stackFull=!!(stack&&Number(stack.quantity||1)>=Number(balance.healing.potion_stack_limit||1)+Number(c.potionCapacityBonus||0));
   (grouped[meta.group]||(grouped[meta.group]=[])).push({id,meta,price,art,stackFull});
  });
  const groupDescriptions={
   "Зелья лечения":"Запас здоровья для сложных боёв",
   "Эликсиры опыта":"Ускоряют развитие героя на ограниченное время",
   "Благословения добычи":"Повышают шанс добычи и приближают гарантированную легендарную награду",
   "Мастерская кузнеца":"Материалы и защита для улучшения экипировки",
   "Подготовка к походу":"Полезные улучшения для следующих этажей",
  };
  const groupOrder=["Зелья лечения","Эликсиры опыта","Благословения добычи","Мастерская кузнеца","Подготовка к походу"];
  const groupKeys={"Зелья лечения":"heal","Эликсиры опыта":"xp","Благословения добычи":"drop","Мастерская кузнеца":"forge","Подготовка к походу":"trip"};
  const curIcon=store==="silver"?"./assets/ui/screens-rebuild/coin.png":"./assets/ui/screens-rebuild/gem.png";
  const tabs=[["all","Все","all"],["heal","Зелья","items"],["xp","Эликсиры","premium"],["drop","Благословения","events"],["forge","Кузница","materials"],["trip","Поход","keys"]];
  const tabsMarkup='<nav class="tb-shop-tabs" role="tablist" aria-label="Разделы магазина">'+tabs.map(([k,l,ic])=>'<button type="button" role="tab" data-shop-tab="'+k+'" class="'+(shopFilter===k?"is-active":"")+'" aria-selected="'+(shopFilter===k)+'"><img src="./assets/ui/screens-rebuild/shop-tab-'+ic+'.png" alt=""><span>'+l+'</span></button>').join("")+'</nav>';
  const groups=Object.keys(grouped).sort((a,b)=>groupOrder.indexOf(a)-groupOrder.indexOf(b)).filter(group=>shopFilter==="all"||groupKeys[group]===shopFilter).map(group=>{
   const items=grouped[group];
   return '<section class="tb-shop-group"><div class="tb-shop-group-heading"><div class="tb-shop-group-title"><h3>'+esc(group)+'</h3><p>'+esc(groupDescriptions[group]||"Товары торговой лавки")+'</p></div><small>'+items.length+' '+(items.length===1?'ТОВАР':items.length<5?'ТОВАРА':'ТОВАРОВ')+'</small></div><div class="tb-shop-grid">'+items.map(item=>'<article class="tb-shop-item"><div class="tb-shop-item-art-frame">'+shopProductIconHtml({id:item.id,type:item.id})+'</div><div class="tb-shop-item-copy"><div class="tb-shop-item-title"><b>'+esc(item.meta.name)+'</b></div><p>'+esc(item.meta.description)+'</p></div><span class="tb-shop-item-tag">'+esc(shopProductTag(item.id))+'</span><div class="tb-shop-item-buy"><strong><img src="'+curIcon+'" alt="">'+item.price.toLocaleString("ru-RU")+'</strong><button type="button" data-shop-buy="'+esc(item.id)+'" data-shop-store="'+store+'" '+(money<item.price||item.stackFull?"disabled":"")+'>'+(item.stackFull?"СТОПКА ПОЛНА":money<item.price?"НЕ ХВАТАЕТ":"КУПИТЬ")+'</button></div></article>').join("")+'</div></section>';
  }).join("");
  const now=new Date(),mid=new Date(now);mid.setHours(24,0,0,0);
  const left=Math.max(0,Math.floor((mid-now)/1000)),pad=n=>String(n).padStart(2,"0"),timer=pad(Math.floor(left/3600))+":"+pad(Math.floor(left%3600/60))+":"+pad(left%60);
  const cats=[["regular","Обычный магазин",'data-shop-currency="silver"',store==="silver"?"is-active":""],["events","Магазин событий",'disabled aria-disabled="true" title="Скоро"',""],["vip","VIP магазин",'data-shop-currency="diamond"',store==="diamond"?"is-active":""],["exchange","Обмен ресурсов",'disabled aria-disabled="true" title="Скоро"',""]];
  const catsMarkup='<aside class="tb-shop-cats" aria-label="Категории магазина">'+cats.map(([k,l,attr,cls])=>'<button type="button" class="tb-shop-cat '+cls+'" '+attr+' aria-label="'+esc(l)+'"><img src="./assets/ui/screens-rebuild/shop-cat-'+k+'.png" alt=""></button>').join("")+'</aside>';
  return '<div class="tb-shop-overlay" role="dialog" aria-modal="true" aria-label="Магазин Башни"><div class="tb-shop-panel"><header class="tb-shop-hero"><img class="tb-shop-title-img" src="./assets/ui/screens-rebuild/shop-ribbon.png" alt="Магазин"><button type="button" class="tb-shop-close" data-shop-close aria-label="Закрыть магазин">×</button><div class="tb-shop-wallet"><span>ТВОЙ БАЛАНС</span><b><img src="'+curIcon+'" alt="">'+money.toLocaleString("ru-RU")+'</b></div></header>'+tabsMarkup+'<div class="tb-shop-update"><span>Обновление ассортимента через <b>'+timer+'</b></span></div><div class="tb-shop-body">'+catsMarkup+'<div class="tb-shop-content">'+(groups||'<p class="tb-shop-empty">В этой лавке пока нет доступных товаров.</p>')+(store==="diamond"?cosmeticStoreMarkup():"")+'</div></div><footer class="tb-shop-footer">Зелья и усиления попадают в рюкзак — активируй их перед боем или заточкой. Материалы кузницы открывают реальные улучшения экипировки.</footer></div></div>';
 }


 function isCurrentCardRewardButton(button){
  const dialog=button?.closest?.(".card-reward-overlay");
  const c=live();return !!dialog?.isConnected&&document.querySelector(".card-reward-overlay")===dialog&&dialog.dataset.rewardCharacter===String(c?.id)&&dialog.dataset.rewardOffer===c?.pendingCardRewardOffer?.id;
 }
 function handleOverlayClick(event){
  const t=event.target?.closest?.("[data-victory-continue],[data-action=\"expedition-back\"],[data-action=\"map-floor-event\"],[data-expedition-node],[data-expedition-node-action],[data-node-rest-heal],[data-node-rest-forge],[data-node-rest-remove],[data-node-remove],[data-node-rest-back],[data-node-upgrade],[data-card-reward-pick],[data-card-reward-skip],[data-card-reward-risk],[data-card-reward-start],[data-starter-doctrine],[data-starter-card],[data-starter-deck-confirm],[data-starter-deck-cancel],[data-relic-reward-pick],[data-relic-reward-dismiss],[data-relic-acquired-close],[data-ancient-awakening-close],[data-map-event-choice],[data-trial-reward],[data-deck-viewer-close],[data-card-inspect-close],[data-loot-continue]");
  if(!t)return;
  if(t.dataset.victoryContinue!==undefined){event.preventDefault();const ov=t.closest(".tb-victory-overlay");if(!ov?.isConnected)return;const next=ov._onContinue;ov._onContinue=null;ov.remove();if(typeof next==="function")next();window.TowerboundRewardFlow?.pump();return;}
  if(t.dataset.action==="expedition-back"){event.preventDefault();document.querySelector(".tb-expedition-overlay")?.remove();screen="map";render();return;}
  if(t.dataset.action==="map-floor-event"){event.preventDefault();showMapEventOverlay();return;}
  const overlay=t.closest(".tb-expedition-overlay,.card-reward-overlay,.tb-starter-deck-overlay,.tb-relic-reward-overlay,.tb-relic-acquired-overlay,.tb-ancient-awakening-overlay,.tb-map-event-overlay,.tb-deck-viewer-overlay,.tb-card-inspect-overlay,.tb-loot-overlay");
  if(root.contains(t)&&!overlay)return;
  event.preventDefault();
  if(t.dataset.expeditionNode!==undefined){selectExpeditionNode(t.dataset.expeditionNode);return;}
  if(t.dataset.expeditionNodeAction!==undefined){resolveExpeditionNodeAction(t.dataset.expeditionNodeAction,t);return;}
  if(t.dataset.nodeRestHeal!==undefined){const c=live();if(!c||!pendingRestNode())return;const maximum=engine.maxHp(c),before=Math.max(0,Number(c.run.playerHp)||0),after=Math.min(maximum,before+Math.max(1,Math.round(maximum*.2)));c.run.playerHp=after;finishRestNode("Привал · восстановлено "+(after-before)+" здоровья",true);return;}
  if(t.dataset.nodeRestForge!==undefined){showRestNodeOverlay("forge");return;}
  if(t.dataset.nodeRestRemove!==undefined){if(pendingRestNode())showRestNodeOverlay("remove");return;}
  if(t.dataset.nodeRemove!==undefined){const c=live(),node=pendingRestNode(),dialog=t.closest(".tb-rest-node-overlay"),entry=c&&collectDeckCards(c).find(row=>row.key===t.dataset.nodeRemove);if(!c||!node||!dialog?.isConnected||dialog!==document.querySelector(".tb-rest-node-overlay")||!removeRunCard(c,entry)){notify("Эту карту нельзя удалить");return;}finishRestNode("Колода очищена · "+String(entry.card.name||"Карта"));return;}
  if(t.dataset.nodeRestBack!==undefined){showRestNodeOverlay("home");return;}
  if(t.dataset.nodeUpgrade!==undefined){const c=live(),entry=c&&collectDeckCards(c).find(item=>item.key===t.dataset.nodeUpgrade);try{if(!c||!entry||entry.card.isUpgraded||!pendingRestNode())throw new Error("Эта карта уже улучшена или недоступна");const fx=captureRewardVisual(t),nodeId=String(pendingRestNode().id),upgrade=campCardUpgrade(entry.card);entry.card.isUpgraded=true;entry.card.effects=upgrade.effects;entry.card.upgradedEffects=upgrade.effects;entry.card.description=upgrade.description;entry.card.upgradedDescription=upgrade.description;if(upgrade.generateCards){entry.card.generateCards=upgrade.generateCards;entry.card.upgradedGenerateCards=upgrade.generateCards;}finishRestNode("Карта улучшена · "+String(entry.card.name||"Карта"));window.TowerboundCardGallery210?.upgraded(nodeId);rewardVisual("forge-card",fx);}catch(error){notify(error.message||"Не удалось улучшить карту");}return;}
  if(t.dataset.deckViewerClose!==undefined){document.querySelector(".tb-deck-viewer-overlay")?.remove();return;}
  if(t.dataset.cardInspectClose!==undefined){document.querySelector(".tb-card-inspect-overlay")?.remove();return;}
  if(t.dataset.mapEventChoice!==undefined){resolveMapEventChoice(t.dataset.mapEventChoice,t);advancePastCompletedEvent();if(!document.querySelector('.tb-map-event-overlay')&&!battle)showExpeditionMap();return;}
  if(t.dataset.trialReward!==undefined){const c=live(),dialog=t.closest(".tb-map-event-overlay");if(dialog?.isConnected&&document.querySelector(".tb-map-event-overlay")===dialog&&dialog.dataset.rewardCharacter===String(c?.id)&&dialog._reward===c?.run?.bonusReward){const before=[Number(c.silver)||0,c.deck?.length||0,c.relics?.length||0];claimTrialReward(t.dataset.trialReward);if(window.TowerboundHaptics&&((Number(c.silver)||0)>before[0]||(c.deck?.length||0)>before[1]||(c.relics?.length||0)>before[2]))tactileFeedback("receipt",window.TowerboundHaptics?.ticket(event));}return;}
  if(t.dataset.starterDoctrine!==undefined){starterDoctrineSelection=starterDoctrineSelection===t.dataset.starterDoctrine?"":t.dataset.starterDoctrine;renderStarterDeckModal();return;}
  if(t.dataset.starterCard!==undefined){const id=t.dataset.starterCard;if(starterDeckSelection.includes(id))starterDeckSelection=starterDeckSelection.filter(value=>value!==id);else if(starterDeckSelection.length<3&&unlockedCardIds().includes(id))starterDeckSelection.push(id);else notify("Можно выбрать не более трёх открытых карт");renderStarterDeckModal();return;}
  if(t.dataset.starterDeckCancel!==undefined){document.querySelector(".tb-starter-deck-overlay")?.remove();starterDeckSelection=[];starterDoctrineSelection="";return;}
  if(t.dataset.starterDeckConfirm!==undefined){confirmStarterDeck();return;}
  if(t.dataset.relicAcquiredClose!==undefined){const tier=Number(t.dataset.ancientAwakening)||0;document.querySelector(".tb-relic-acquired-overlay")?.remove();if(tier>=2&&tier<=4)showAncientSetAwakeningScreen(tier,live()?.classId);else window.TowerboundRewardFlow?.pump();return;}
  if(t.dataset.ancientAwakeningClose!==undefined){document.querySelector(".tb-ancient-awakening-overlay")?.remove();window.TowerboundRewardFlow?.pump();return;}
  if(t.dataset.relicRewardPick!==undefined||t.dataset.relicRewardDismiss!==undefined){
   const c=live(),dialog=t.closest(".tb-relic-reward-overlay");
   if(!c||trainingSession||guildRaid||dailyBossSession||towerFloorSession||!dialog?.isConnected||document.querySelector(".tb-relic-reward-overlay")!==dialog||dialog._rewardHero!==c||dialog.dataset.rewardCharacter!==String(c.id)||dialog.dataset.rewardOffer!==c.run?.pendingRelicOffer?.id)return;
   try{const id=dialog.dataset.rewardOffer;
    if(t.dataset.relicRewardDismiss!==undefined){engine.dismissUnavailableBossRelicOffer(c.id,id);dialog.remove();save();render();window.TowerboundRewardFlow?.pump();return;}
    const relic=engine.claimRelic(c.id,t.dataset.relicRewardPick,id);dialog.remove();save();if(window.TowerboundHaptics)tactileFeedback("receipt",window.TowerboundHaptics?.ticket(event));render();showRelicAcquiredScreen(relic,"НАГРАДА ЗА БОССА");
   }catch(error){notify(error.message);dialog.remove();showPendingBossRelicOffer(c);}return;
  }
  if(t.dataset.cardRewardStart!==undefined){const c=live();if(!c||!t.isConnected)return;const cards=Array.isArray(c.pendingCardReward)&&c.pendingCardReward.length?c.pendingCardReward:(postBattleSummary?.ready?generateCardReward(c):[]);if(!cards.length){notify("Карты для награды не найдены");return;}c.pendingCardReward=cards;ensurePendingCardRewardOffer(c,null,false);postBattleSummary=null;save();render();showCardRewardScreen(cards);return;}
  if(t.dataset.cardRewardRisk!==undefined||t.dataset.cardRewardSkip!==undefined||t.dataset.cardRewardPick!==undefined){
   const c=live(),offer=c?.pendingCardRewardOffer;if(!c?.pendingCardReward?.length||!offer||!isCurrentCardRewardButton(t))return;
   let gift=null,curse=null;
   if(t.dataset.cardRewardRisk!==undefined){const risk=currentRiskReward(c,offer);if(!risk)return;gift=risk.gift;curse=risk.curse;}
   else if(t.dataset.cardRewardPick!==undefined){const index=Number(t.dataset.cardRewardPick);if(!Number.isInteger(index)||index<0||String(index)!==String(t.dataset.cardRewardPick))return;const chosen=c.pendingCardReward[index];gift=CARD_DATABASE[chosen?.id];if(!eligibleRewardCard(c,gift))return;}
   if(gift){const cards=[rewardInstance(gift,offer.id+":gift")];if(curse)cards.push(rewardInstance(curse,offer.id+":curse"));ensureCardDeck(c);c.deck.push(...cards);unlockCardPermanently(gift.id);noteCardDiscovery(c,gift.id,curse?"risk_reward":"reward","obtained",offer.stage,cards[0].instanceId);}
   c.pendingCardReward=null;c.pendingCardRewardOffer=null;save();if(gift&&window.TowerboundHaptics)tactileFeedback("receipt",window.TowerboundHaptics?.ticket(event));document.querySelector(".card-reward-overlay")?.remove();render();window.TowerboundRewardFlow?.pump();if(gift)notify((curse?"Тёмная сделка · ":"Карта добавлена в колоду: ")+gift.name+(curse?" и "+curse.name:""));return;
  }
  if(t.dataset.lootContinue!==undefined){postBattleSummary=null;screen="map";save();render();return;}
 }
 document.addEventListener("click",handleOverlayClick);

 // Equipment CTA sits outside the profile hub; route it directly before global overlay handlers.
 root.addEventListener("click",event=>{const bag=event.target?.closest?.(".tb-equipment-open-bag");if(!bag||!root.contains(bag))return;event.preventDefault();event.stopPropagation();openProfileTab("bag");},true);

 // Profile destinations are switched in capture phase so nested profile cards remain
 // reliable on touch browsers and cannot be swallowed by other delegated overlays.
 root.addEventListener("click",event=>{
  const tab=event.target?.closest?.(".tb-profile-hub [data-tab]");
  if(!tab||!root.contains(tab))return;
  event.preventDefault();
  event.stopPropagation();
  const destination=tab.dataset.tab;
  queueMicrotask(()=>openProfileTab(destination));
 },true);

 let inspectPointerReceipt=null;
 document.addEventListener("pointerdown",()=>{inspectPointerReceipt=null;},true);
 document.addEventListener("click",event=>{const receipt=inspectPointerReceipt;inspectPointerReceipt=null;if(receipt&&Date.now()-receipt.time<700&&Math.abs(Number(event.clientX)-receipt.x)<32&&Math.abs(Number(event.clientY)-receipt.y)<32){event.preventDefault();event.stopImmediatePropagation();}},true);
 root.addEventListener("pointerup",event=>{const inspect=event.target?.closest?.("[data-card-inspect]");if(inspect?.dataset?.cardInspect!==undefined&&root.contains(inspect)){event.preventDefault();event.stopImmediatePropagation();inspectPointerReceipt={time:Date.now(),x:Number(event.clientX),y:Number(event.clientY)};showCardInspect(Number(inspect.dataset.cardInspect));return;}finishCardDrag(event,false);if(event.target?.closest?.(".tb-v2"))event.stopImmediatePropagation();},true);
 root.addEventListener("pointercancel",event=>finishCardDrag(event,true),true);
 root.addEventListener("lostpointercapture",event=>finishCardDrag(event,true),true);
 root.addEventListener("click",event=>{const target=event.target?.closest?.("[data-reforge-action]");if(!target||!root.contains(target))return;event.preventDefault();event.stopImmediatePropagation();if(event.isTrusted===true&&!target.disabled)handleReforgeAction(target);},true);
 root.addEventListener("click",event=>{const target=event.target?.closest?.("[data-diagnostic-action]");if(!target||!root.contains(target))return;event.preventDefault();event.stopImmediatePropagation();if(event.isTrusted===true)handleDiagnosticAction(target.dataset.diagnosticAction);},true);
 root.addEventListener("input",event=>{const field=event.target;if(field?.id!=="tbDeckSearch"||!root.contains(field)||deckSearchHero!==live()?.id)return;deckQuery=field.value.slice(0,120);updateDeckSearchResults();});
 root.addEventListener("change",event=>{const field=event.target;if(!field?.closest?.(".tb-dk-search-controls")||!root.contains(field)||deckSearchHero!==live()?.id)return;
  if(field.hasAttribute("data-deck-cost"))deckCost=field.value;else if(field.hasAttribute("data-deck-effect"))deckEffect=field.value;else if(field.hasAttribute("data-deck-branch"))deckBranch=field.value;else if(field.hasAttribute("data-deck-availability"))deckAvailability=field.value;else return;updateDeckSearchResults();
 });
 root.addEventListener("input",event=>{const field=event.target;if(field?.id!=="talentTreeSearch"||!root.contains(field))return;const c=live();if(!c)return;talentSearchQuery=field.value.slice(0,120);talentSearchExpanded=true;const host=root.querySelector(".tb-tn-search-results");if(host)host.innerHTML=talentSearchResultsMarkup(c);});
 root.addEventListener("input",event=>{const field=event.target;if(field?.id==="name"&&field.closest?.(".tb-forge-dialog")){creationName=field.value;const error=root.querySelector(".tb-forge-error");if(error)error.hidden=true;return;}if(!field?.closest?.(".tb-character-login"))return;if(field.id==="login")loginFormDraft.login=field.value;else if(field.id==="pass")loginFormDraft.password=field.value;});
  root.addEventListener("change",event=>{const field=event.target;if(field?.id==="rememberMe"&&field.closest?.(".tb-character-login"))loginFormDraft.remember=!!field.checked;});
  root.addEventListener("click",event=>{
   const card=event.target?.closest?.("[data-stat-info]");
   if(card&&root.contains(card)){
    const info={
     health:["Здоровье","Максимальный запас здоровья героя. Если здоровье падает до нуля, забег завершается. Значение учитывает уровень, экипировку, таланты, бонусы комплектов и усиления."],
     attack:["Атака","Базовая сила удара героя. Влияет на урон базовых атак; итоговый урон карт зависит также от эффектов карты, специализации и боевых модификаторов."],
     defense:["Защита","Защитный показатель героя. Учитывается в расчёте входящего урона вместе с отдельными эффектами снижения урона."],
     crit:["Критический шанс","Вероятность нанести критический удар. Складывается из базового значения, экипировки, талантов, комплектов и усилений."],
     critdamage:["Критический урон","Множитель урона критического удара. Например, 150% означает полуторный урон относительно обычного удара."],
     speed:["Скорость","Коэффициент скорости персонажа. Отражает бонусы скорости от экипировки, талантов и комплектов." ]
    }[card.dataset.statInfo]||["Характеристика","Итоговое значение с учётом действующих бонусов персонажа."];
    root.querySelector(".tb-stat-detail-overlay")?.remove();
    const overlay=document.createElement("div");overlay.className="tb-stat-detail-overlay";overlay.innerHTML='<div class="tb-stat-detail-panel" role="dialog" aria-modal="true"><button type="button" class="tb-stat-detail-close" aria-label="Закрыть">×</button><small>ДОСЬЕ ГЕРОЯ · ПОЯСНЕНИЕ</small><h3>'+esc(info[0])+'</h3><p>'+esc(info[1])+'</p><span>Значение обновляется автоматически при изменении экипировки и развития.</span></div>';
    root.querySelector(".tb-stats-screen")?.appendChild(overlay);
    overlay.addEventListener("click",e=>{if(e.target===overlay||e.target.closest(".tb-stat-detail-close"))overlay.remove();});
    return;
   }
  });
  root.addEventListener("click",event=>{
   if(screen!=="battle"||!battle?.pendingCardChoice)return;
   event.stopImmediatePropagation();event.preventDefault();
   const target=event.target?.closest?.("[data-card-choice],[data-card-choice-cancel]");
   if(!target||!root.querySelector("#tbCardChoice")?.contains(target)||target.disabled)return;
   const token=target.dataset.choiceToken;
   if(target.hasAttribute("data-card-choice-cancel"))cancelCardChoice(token);
   else acceptCardChoice(token,target.dataset.cardChoice,window.TowerboundHaptics?.ticket(event));
  },true);
  root.addEventListener("click",handleModernClick);
  root.addEventListener("click",event=>{
   const assign=event.target?.closest?.("[data-paragon-assign]");
   if(assign&&root.contains(assign)){
    try{const c=live();if(!c)throw new Error("Персонаж не найден");engine.assignParagon(c.id,assign.dataset.paragonAssign);save();render();notify("Очко Парагона распределено");}
    catch(error){notify(error.message||"Не удалось распределить очко Парагона");}
    return;
   }
   const reset=event.target?.closest?.("[data-paragon-reset]");
   if(reset&&root.contains(reset)){
    try{const c=live();if(!c)throw new Error("Персонаж не найден");engine.resetParagon(c.id);save();render();notify("Распределение Парагона сброшено");}
    catch(error){notify(error.message||"Не удалось сбросить Парагон");}
   }
  });

 root.addEventListener("pointerdown",event=>{if(event.target?.closest?.("[data-card-inspect]"))return;const card=event.target?.closest?.("[data-card-play]");if(card&&root.contains(card)){startCardDrag(event,event.pointerType==="touch");showCardDamagePreview(Number(card.dataset.cardPlay));}});
 root.addEventListener("pointermove",event=>moveCardDrag(event,event.pointerType==="touch"),{passive:false});
 root.addEventListener("pointerover",event=>{const card=event.target?.closest?.("[data-card-play]");if(cardDragState||!card||!root.contains(card)||card.contains(event.relatedTarget))return;showCardDamagePreview(Number(card.dataset.cardPlay));});
 root.addEventListener("pointerout",event=>{const card=event.target?.closest?.("[data-card-play]");if(cardDragState||!card||card.contains(event.relatedTarget))return;clearCardDamagePreview();});
 root.addEventListener("focusin",event=>{const card=event.target?.closest?.("[data-card-play]");if(card&&root.contains(card))showCardDamagePreview(Number(card.dataset.cardPlay));});
 root.addEventListener("focusout",event=>{if(event.target?.closest?.("[data-card-play]"))clearCardDamagePreview();});
 // Safety net for every in-game button: persist the resulting local snapshot and queue cloud sync.
 root.addEventListener("click",event=>{
  const button=event.target?.closest?.(".tb-v2 button");
  if(!button||!root.contains(button)||button.disabled||(button.hasAttribute("data-diagnostic-action")||button.hasAttribute("data-reforge-action")))return;
  queueMicrotask(()=>{if(engine?.state&&root.isConnected)save();});
 });
 root.addEventListener("click",event=>{
  const target=event.target?.closest?.("[data-shop-tab],[data-shop-buy],[data-pvp-buy],[data-cosmetic-buy],[data-cosmetic-equip]");
  if(!target||target.disabled||!root.contains(target))return;
  if(target.dataset.shopTab){shopFilter=target.dataset.shopTab||"all";const overlay=root.querySelector(".tb-shop-overlay");if(overlay)overlay.outerHTML=shopOverlayMarkup();return;}
  if(target.dataset.cosmeticBuy){
   if(!live()||!acceptPurchaseTap("account","cosmetic",target.dataset.cosmeticBuy))return;
   try{const fx=captureRewardVisual(target),item=engine.buyCosmeticChest(target.dataset.cosmeticBuy);save();const overlay=root.querySelector(".tb-shop-overlay");if(overlay)overlay.outerHTML=shopOverlayMarkup();if(item)rewardVisual("chest",fx,{type:"cosmetic",amount:1});notify("Получен косметический предмет: "+(item?.name||"награда"));}
   catch(error){notify(error.message);const overlay=root.querySelector(".tb-shop-overlay");if(overlay)overlay.outerHTML=shopOverlayMarkup();}
   return;
  }
  if(target.dataset.cosmeticEquip){
   try{const item=engine.equipCosmetic(target.dataset.cosmeticEquip);save();const overlay=root.querySelector(".tb-shop-overlay");if(overlay)overlay.outerHTML=shopOverlayMarkup();notify("Применено: "+(item?.name||"косметика"));}
   catch(error){notify(error.message);}
   return;
  }
  if(target.dataset.pvpBuy){
   const c=live();if(!c||!acceptPurchaseTap(c.id,"pvp",target.dataset.pvpBuy))return;
   try{const result=engine.purchasePvpItem(c.id,target.dataset.pvpBuy);save();render();notify("Покупка совершена: "+(result?.item?.name||"награда арены"));}
   catch(error){notify(error.message);}
   return;
  }
  if(target.dataset.shopBuy){
   const c=live();if(!c||!acceptPurchaseTap(c.id,target.dataset.shopStore,target.dataset.shopBuy))return;
   try{const fx=captureRewardVisual(target);engine.purchase(c.id,target.dataset.shopStore,target.dataset.shopBuy);save();const overlay=root.querySelector(".tb-shop-overlay");if(overlay)overlay.outerHTML=shopOverlayMarkup();rewardVisual("purchase",fx);notify("Покупка совершена: "+(SHOP_PRODUCT_META[target.dataset.shopBuy]?.name||target.dataset.shopBuy));}
   catch(error){notify(error.message);const overlay=root.querySelector(".tb-shop-overlay");if(overlay)overlay.outerHTML=shopOverlayMarkup();}
  }
 });
 window.addEventListener("towerbound-auth-change",()=>{
  trainingNeedsRender=false;trainingResumePortal=null;
  if(trainingSession)finishTraining("abort",{silent:true});
  if(towerFloorSession?.challengeOriginalEngine)finishChallengeTowerFloor(false,{abort:true,silent:true,skipResult:true});
  actionAuthEpoch++;pvpSearchOperation=null;recentPurchases.clear();
  const signedIn=!!window.TowerboundCloud?.signedIn;
  if(signedIn)loginFormDraft={login:"",password:"",remember:false};else captureLoginFormDraft();
  try{
   if(engine){
    const restored=window.TowerboundSaveManager.load();
    if(restored&&Array.isArray(restored.characters)){
     for(const key of Object.keys(engine.state))delete engine.state[key];
     Object.assign(engine.state,restored);if(engine.normalizeCraftMaterialStacks?.())save();
     selectedId=engine.state.activeCharacterId||engine.state.characters[0]?.id||null;
     if(!engine.state.characters.some(character=>character.id===selectedId))selectedId=engine.state.characters[0]?.id||null;
    }
   }
  }catch(error){window.TowerboundErrorJournal?.record("RESTORE_FAILED",{screen,error});console.error("[Towerbound] auth restore hydration failed · RESTORE_FAILED");}
  if(!signedIn){
   if(screen==="battle"){stopBattleStatusLoop();clearPendingTurnTimer();}
   battle=null;guildRaid=null;postBattleSummary=null;screen="characters";
  }
  render();
  if(!signedIn)restoreLoginFormDraft();
 });
 window.addEventListener("towerbound-cloud-restore",()=>{
  trainingNeedsRender=false;trainingResumePortal=null;stopAutoReplay();
  if(trainingSession)finishTraining("abort",{silent:true});
  if(towerFloorSession?.challengeOriginalEngine)finishChallengeTowerFloor(false,{abort:true,silent:true,skipResult:true});
  try{
   if(!engine)return;
   const restored=window.TowerboundSaveManager.load();
   if(!restored||!Array.isArray(restored.characters))throw new Error("Восстановленное сохранение не содержит список персонажей");
   for(const key of Object.keys(engine.state))delete engine.state[key];
   Object.assign(engine.state,restored);if(engine.normalizeCraftMaterialStacks?.())save();
   selectedId=engine.state.activeCharacterId||engine.state.characters[0]?.id||null;
   if(!engine.state.characters.some(character=>character.id===selectedId))selectedId=engine.state.characters[0]?.id||null;
   if(screen==="battle"){stopBattleStatusLoop();clearPendingTurnTimer();battle=null;screen="map";}
   guildRaid=null;
   postBattleSummary=null;
   // Reconcile only the newly selected account state. Normal gameplay save owns persistence.
   engine.reconcileDiscoveryBook?.();
   render();
   console.info("[Towerbound] cloud save applied without page reload");
  }catch(error){window.TowerboundErrorJournal?.record("RESTORE_FAILED",{screen,error});console.error("[Towerbound] RESTORE_FAILED");}
 });
 document.addEventListener("pointerdown",unlockAudioAndMusic,{capture:true,passive:true});
 document.addEventListener("visibilitychange",()=>{try{syncMusic();if(document.hidden){const r=audioContext?.suspend?.();r?.catch?.(()=>{});}}catch(_){}});

 function handleBattleKeys(event){
  if(screen==="battle"&&battle?.pendingCardChoice){
   const overlay=root.querySelector("#tbCardChoice"),inside=overlay?.contains(event.target);
   if(event.key==="Escape"){event.preventDefault();cancelCardChoice(battle.pendingCardChoice.token);return;}
   if(event.key==="Tab"&&overlay){const buttons=[...overlay.querySelectorAll("button:not(:disabled)")];if(buttons.length){event.preventDefault();const pos=buttons.indexOf(document.activeElement);buttons[pos<0?(event.shiftKey?buttons.length-1:0):(pos+(event.shiftKey?-1:1)+buttons.length)%buttons.length].focus();}return;}
   if((!inside&&["Enter"," "].includes(event.key))||/^[1-9]$/.test(event.key))event.preventDefault();return;
  }
  if(document.querySelector(".tb-status-tooltip-overlay")||event.target?.closest?.("[data-combat-status]"))return;
  if(document.getElementById("tbTactics")?.open||event.target?.dataset?.action==="open-tactics"&&event.key==="Enter")return;
  if(screen!=="battle"||!battle||battle.paused||event.repeat||event.ctrlKey||event.metaKey||event.altKey)return;
  const tag=event.target?.tagName?.toLowerCase();if(["input","textarea","select"].includes(tag)||event.target?.isContentEditable)return;
  if(["Tab","Enter"].includes(event.key)||/^[1-9]$/.test(event.key))stopAutoReplay();
  if(event.key==="Tab"){event.preventDefault();const alive=battle.enemies.filter(enemy=>enemy.alive),at=alive.findIndex(enemy=>enemy.index===battle.targetIndex),next=alive[(at+1)%alive.length];if(next)setBattleTarget(next.index);return;}
  if(event.key==="Enter"){event.preventDefault();endTurnButton();return;}if(/^[1-9]$/.test(event.key)){event.preventDefault();const handIndex=Number(event.key)-1,handCard=live()?.hand?.[handIndex];if(handCard&&battle&&battle.actor?.type==="player"&&!battle.busy&&!battle.paused)playCard(handIndex,window.TowerboundHaptics?.ticket(event));}
 }
 document.addEventListener("keydown",handleBattleKeys);
 root.addEventListener("input",event=>{const field=event.target?.closest?.('[data-setting="volume_master"]');if(!field||!root.contains(field))return;const level=Math.round(Math.max(0,Math.min(5,Number(field.value)||0)));try{engine.saveSettings({volume_master:level/5});const output=field.closest(".tb-account-volume")?.querySelector("[data-volume-output]");if(output){output.value=level+" / 5";output.textContent=level+" / 5";}syncMusic();}catch(error){notify(error.message||"Не удалось изменить громкость");}}); root.addEventListener("change",event=>{const input=event.target?.closest?.("[data-setting]");if(!input||!root.contains(input)||input.type!=="checkbox")return;try{const key=input.dataset.setting;engine.saveSettings({[key]:!!input.checked});if(key==="haptics_enabled"&&!input.checked)window.TowerboundHaptics?.cancel();if(key==="music_enabled")syncMusic();if(key==="clean_ui")document.body.classList.toggle("tb-clean-ui",!!input.checked);save();notify("Настройки сохранены");}catch(error){notify(error.message||"Не удалось сохранить настройку");}});
root.addEventListener("change",event=>{
  const loadoutField=event.target.closest("[data-loadout-slot]");
  if(loadoutField&&live()){
   const c=live(),index=Number(loadoutField.dataset.loadoutSlot),skillId=loadoutField.value;
   if(c.run.stage){notify("Панель меняется только между этапами");render();return;}
   if(!Number.isInteger(index)||index<0||index>3){notify("Недопустимый слот");return;}
   const slots=ensureLoadout(c);
   if(skillId&&(!branchSkills(c).some(skill=>skill.id===skillId&&c.level>=skill.unlock_level)||slots.some((skill,i)=>i!==index&&skill?.id===skillId))){notify("Навык недоступен или уже назначен в другой слот");render();return;}
   const next=slots.map(skill=>skill?.id||null);next[index]=skillId||null;
   c.skillLoadout=next.filter(Boolean);save();render();return;
  }
  const field=event.target.closest("[data-setting]");if(!field||!live()||field.type==="checkbox")return;
  const key=field.dataset.setting,value=key==="volume_master"?Math.round(Math.max(0,Math.min(5,Number(field.value)||0)))/5:key.startsWith("volume_")?Math.max(0,Math.min(1,Number(field.value)||0)):field.type==="number"?Math.max(1,Math.min(120,Number(field.value)||1)):field.type==="range"?Number(field.value):field.value;
  try{
   if(key==="difficulty"){engine.setDifficulty(live().id,value);notify("Сложность изменена");}
   else engine.saveSettings({[key]:value});
   if(key==="clean_ui")document.body.classList.toggle("tb-clean-ui",!!value);
   if(["music_enabled","sound_enabled","volume_music","volume_effects","volume_master"].includes(key))syncMusic();
   save();render();
  }catch(error){notify(error.message);render();}
 });
 function pauseForFocusLoss(){stopAutoReplay();clearEnemyQueueWatchdog();if(battle?.guildRaid)return;if(screen==="battle")flushPendingCardAction();if((engine.state.account.settings||{}).auto_pause_on_blur===false)return;if(screen==="battle"&&battle&&!battle.paused){battle.paused=true;battle.autoPausedForBlur=true;clearPendingTurnTimer();battle.timerRemainingMs=0;battle.timerStartedAt=0;if(battle.telegraph)battle.remainingResponseMs=Math.max(0,(battle.telegraph.until||Date.now())-Date.now());save();render();}}
 function resumeAfterFocusLoss(){if(screen!=="battle"||!battle)return;if(!battle.autoPausedForBlur){armEnemyQueueWatchdog();return;}battle.autoPausedForBlur=false;battle.paused=false;battle.isCardAnimating=false;if(battle.enemyQueueState&&battle.actor?.type==="enemy"){resumeEnemyTurnQueue(140);save();render();return;}battle.busy=false;battle.isPlayerTurn=true;battle.actor={type:"player",id:"player",name:live()?.name||"Игрок"};battle.telegraph=null;save();render();}
 document.addEventListener("visibilitychange",()=>{if(document.hidden)pauseForFocusLoss();else resumeAfterFocusLoss();});window.addEventListener("blur",pauseForFocusLoss);window.addEventListener("focus",resumeAfterFocusLoss);window.addEventListener("pageshow",()=>{if(trainingNeedsRender){trainingNeedsRender=false;const portal=trainingResumePortal;trainingResumePortal=null;renderTrainingReturn(portal);return;}resumeAfterFocusLoss();});
 window.addEventListener("pagehide",()=>{stopAutoReplay();clearEnemyQueueWatchdog();if(trainingSession){trainingResumePortal=trainingSession.portal||null;finishTraining("abort",{silent:true});trainingNeedsRender=true;return;}if(towerFloorSession?.challengeOriginalEngine){trainingResumePortal=null;finishChallengeTowerFloor(false,{abort:true,silent:true});trainingNeedsRender=true;return;}try{if(engine&&live()){if(!battle?.guildRaid)flushPendingCardAction();engine.publishGhostSnapshot(live().id,"exit");save();window.TowerboundCloud?.flushSave?.();}}catch(error){console.warn("Ghost snapshot on exit failed",error);}});
 function restoreSavedBattle(character){
  const stage=character?.run?.stage,snapshot=stage?.uiBattleSnapshot;
  if(autoReplayDead(character))return false;
  if(stage?.encounterResolution?.kind==="blockade")return false;
  if(!stage||!snapshot||!Array.isArray(snapshot.enemies)||!snapshot.enemies.length)return false;
  // A non-empty saved enemy list can still represent an already-finished expedition
  // encounter. Restoring it would create an arena with no target and a stuck end-turn UI.
  if(stage.expedition&&snapshot.enemies.length&&!snapshot.enemies.some(enemy=>enemy&&enemy.alive!==false&&enemy.dead!==true&&Number(enemy.hp)>0)){
   let recoveryVerified=false;
   try{
    const repaired=engine.sanitizeActiveStage(character.id);recoveryVerified=!!repaired.encounterComplete;
    if(!repaired.encounterComplete&&character.run.stage&&Array.isArray(character.run.stage.mobs)){
     const currentStage=character.run.stage;
     const remaining=currentStage.mobs.map((_,index)=>index).filter(index=>!(currentStage.killedIndices||[]).includes(index));
     if(remaining.length===1){const recovered=engine.finishEnemy(character.id,{targetIndex:remaining[0],speed2:!!character.run.speed2});recoveryVerified=!!(recovered?.encounterComplete||character.run.stage?.mobs?.every((_,i)=>(character.run.stage?.killedIndices||[]).includes(i)));}
    }
   }catch(recoveryError){console.warn("[Towerbound] completed expedition snapshot reconciliation failed",recoveryError);}
   const API=window.TowerboundExpeditionMap,map=character.run.expeditionMap;
   if(API&&map){if(recoveryVerified)completePortalVictoryNode(character,map);else API.completeCurrentNode(map);}
   character.run.stage=null;
   character.run.active=true;
   battle=null;postBattleSummary=null;
   save();
   notify("Завершённая схватка восстановлена · путь открыт");
   return false;
  }
  const card=snapshot.cardState||{},combat=snapshot.combatState||{};
  const map=character.run?.expeditionMap,currentNode=map?.nodes?.find(node=>node.id===map.currentNodeId);
  const legacyGuildRaid=snapshot.enemies.some(enemy=>/Древний Пожиратель/i.test(String(enemy?.name||"")))||
   (stage.mobs?.length===1&&stage.mobs[0]?.type==="boss"&&currentNode&&currentNode.type!=="boss");
  if(combat.guildRaid||combat.dailyBoss||stage.temporaryEncounterType==="guildRaid"||stage.temporaryEncounterType==="dailyBoss"||stage.temporaryEncounterType==="tower"||legacyGuildRaid){
   // Older builds could persist a temporary guild boss as the active Tower battle.
   // Discard only that temporary stage; keep the character, progress, and expedition map intact.
   character.run.stage=null;
   character.run.active=true;
   save();
   notify("Временная битва гильдии очищена · возвращаемся к карте Башни");
   return false;
  }
  const state={actorType:card.actorType==="enemy"?"enemy":"player"},actorType=state.actorType;
  if(Array.isArray(card.deck))character.deck=JSON.parse(JSON.stringify(card.deck));
  if(Array.isArray(card.hand))character.hand=JSON.parse(JSON.stringify(card.hand));
  if(Array.isArray(card.discard))character.discard=JSON.parse(JSON.stringify(card.discard));
  if(Array.isArray(card.exhaustPile))character.exhaustPile=JSON.parse(JSON.stringify(card.exhaustPile));
  if(Number.isFinite(Number(card.currentEnergy)))character.currentEnergy=Number(card.currentEnergy);
  battle={
   characterId:character.id,
   stage:Number(stage.stage)||Number(character.progress?.currentStage)||1,
   count:Number(stage.count)||stage.mobs?.length||snapshot.enemies.length,
   ancientSetPieces:Math.max(0,Math.min(4,Number(stage.relicSetPieces)||0)),
   enemies:JSON.parse(JSON.stringify(snapshot.enemies)),
   targetIndex:Number(snapshot.targetIndex)||0,
   enemy:null,enemyStats:null,enemyHp:0,enemyMax:0,shield:0,
   round:Math.max(1,Number(snapshot.round)||1),
   playerTurnCount:0,cardsPlayedThisTurn:0,
   cardBlock:Math.max(0,Number(card.cardBlock)||0),busy:actorType==="enemy",paused:false,isCardAnimating:false,
   enemyQueueToken:0,enemyQueueState:snapshot.enemyQueueState?JSON.parse(JSON.stringify(snapshot.enemyQueueState)):null,
   actionDamageLedger:{},combatLog:[],comboStacks:Number(snapshot.comboStacks)||0,
   comboProgress:snapshot.comboProgress?JSON.parse(JSON.stringify(snapshot.comboProgress)): {},
   skillCooldowns:snapshot.skillCooldowns?JSON.parse(JSON.stringify(snapshot.skillCooldowns)): {},
   ...combat
  };
  applyRelicCombatPassives(character);
  if(stage.relicFirstAttackConsumed)battle.firstAttackDouble=false;
  stage.relicOpeningApplied=true;
  battle.relicStartingDraw=0;
  if(battle.alternativeWin){const goal=blockadeForNode(character,map,window.TowerboundExpeditionMap?.getNode(map,map?.currentNodeId),true);if(!goal||battle.alternativeWin.id!==goal.id||battle.alternativeWin.nodeId!==goal.nodeId||battle.alternativeWin.mapSeed!==goal.mapSeed||!stage.expedition||stage.expeditionFinal||window.TowerboundExpeditionMap?.getNode(map,map?.currentNodeId)?.status!=="current")delete battle.alternativeWin;else battle.alternativeWin=goal;}
  battle.turnCards=Array.isArray(battle.turnCards)?battle.turnCards.filter(kind=>typeof kind==="string").slice(-40):[];
  battle.comboUsed=battle.comboUsed&&typeof battle.comboUsed==="object"&&!Array.isArray(battle.comboUsed)?battle.comboUsed:{};
  battle.elementalElements=Array.isArray(battle.elementalElements)?battle.elementalElements.filter(kind=>typeof kind==="string").slice(-40):[];
  battle.energyCapacity=Math.max(currentEnergyLimit(character),Number(character.currentEnergy)||0);
   battle.actor={type:state.actorType,id:state.actorType==="enemy"?"enemy-phase":"player",name:state.actorType==="enemy"?"Ход противников":character.name};
  if(battle.enemyStunned){const legacyStunTarget=battle.enemies.find(enemy=>enemy.index===battle.targetIndex&&enemy.alive)||battle.enemies.find(enemy=>enemy.alive);if(legacyStunTarget)legacyStunTarget.stunned=true;delete battle.enemyStunned;}
  battle.isPlayerTurn=state.actorType!=="enemy";
  battle.busy=state.actorType==="enemy";
  if(actorType==="enemy"&&!battle.enemyQueueState){battle.actor={type:"player",id:"player",name:character.name};battle.isPlayerTurn=true;battle.busy=false;}
  if(actorType!=="enemy")battle.enemyQueueState=null;
  // Repair legacy or interrupted saves that restored the arena but lost the playable hand.
  // A player turn must always have a responsive input state and at least one opening hand.
  if(battle.actor?.type==="player"){
   battle.isPlayerTurn=true;battle.busy=false;
   ensureCardDeck(character);
   if(!character.hand.length)drawCards(5);
   if(!Number.isFinite(Number(character.currentEnergy)))character.currentEnergy=Math.max(1,Number(character.energy)||3);
  }
  loadBattleEnemy(battle.targetIndex);
  if(battle.pendingCardChoice&&!validPendingCardChoice(character,battle,battle.pendingCardChoice)){delete battle.pendingCardChoice;save();}
  return true;
 }

 function boot(){
  root.innerHTML='<div style="min-height:100dvh;display:grid;place-items:center;padding:24px;text-align:center;color:#e9dfca;background:radial-gradient(ellipse at 50% 0,#263447,#080d15 72%)"><div><div style="font:800 12px system-ui;letter-spacing:.24em;color:#d8b978">TOWERBOUND</div><div style="margin-top:10px;font:700 20px Georgia">ЗАГРУЗКА БАШНИ…</div><div style="margin-top:8px;color:#aebbd0;font:12px system-ui">Подготавливаем персонажей и игровой мир</div></div></div>';
  const showFailure=error=>{
   diagnosticBootFailed=true;window.TowerboundErrorJournal?.record("BOOT_FAILED",{screen:"boot",error});console.error("Towerbound rework UI failed · BOOT_FAILED");
   root.innerHTML='<section style="min-height:100dvh;display:grid;place-items:center;padding:24px;text-align:center;color:#eee;background:#080d15"><div style="max-width:440px"><h1 style="font:700 24px Georgia;color:#f2d59a">Не удалось запустить игру</h1><p data-startup-error style="color:#bdc6d5;font:13px/1.5 system-ui"></p><button type="button" data-startup-retry data-diagnostic-action="reload" style="margin-top:14px;padding:13px 22px;border:1px solid #d8b978;border-radius:10px;background:#3a2d20;color:#ffe5b0;font-weight:800">ПОВТОРИТЬ ЗАГРУЗКУ</button>'+diagnosticPanelMarkup(true)+'</div></section>';
   const message=root.querySelector('[data-startup-error]');if(message)message.textContent="BOOT_FAILED · Данные не сбрасываются. Повтор возможен только после проверки сохранения.";
  };
  if(!window.TowerboundReworkReady){showFailure(new Error("Игровое ядро не загрузилось. Обнови страницу."));return;}
  window.TowerboundReworkReady.then(value=>{
   if(!value)throw window.TowerboundReworkLoadError||new Error("Игровое ядро не смогло загрузить конфигурации.");
   // Start from local data immediately. Cloud auth and remote-save hydration continue in parallel;
   // towerbound-auth-change / towerbound-cloud-restore rehydrate this state when the cloud is ready.
   engine=value;balance=engine.balance;registerLoadoutCardRules(engine);
   try{const restored=window.TowerboundSaveManager.load();if(restored&&Array.isArray(restored.characters)){for(const key of Object.keys(engine.state))delete engine.state[key];Object.assign(engine.state,restored);if(engine.normalizeCraftMaterialStacks?.())save();}}catch(error){window.TowerboundErrorJournal?.record('LOCAL_READ_FAILED',{screen:'boot',error});console.error('[Towerbound] LOCAL_READ_FAILED');}
   const unlockedBefore=Array.isArray(engine.state.account?.unlockedCards)?engine.state.account.unlockedCards.length:0;unlockedCardIds();const discoveryChanged=engine.reconcileDiscoveryBook?.();if(discoveryChanged||engine.state.account.unlockedCards.length!==unlockedBefore)save();window.TowerboundLevelUpModal=(level,points,hero,before)=>{if(!window.__TB_BALANCE_TEST_MODE){queueLevelUpNotice(level,points,hero||live(),before);queueMicrotask(()=>pumpRewardFlow());}};window.TowerboundRewardFlow={pump:pumpRewardFlow};
   skills=[]; // Card-first combat: legacy skill catalogue is not loaded into the active UI.
   let active=null,resumedBattle=false;
   if(engine.state.characters.length){
    selectedId=engine.state.activeCharacterId||engine.state.characters[0].id;
    active=engine.state.characters.find(character=>character.id===selectedId);
    if(active?.run?.stage){
     const repaired=engine.sanitizeActiveStage(active.id);
     if(repaired.processed?.length||repaired.completed||repaired.encounterComplete){save();console.info("[Towerbound] repaired saved combat state",repaired);}
     if(repaired.dead){battle=null;postBattleSummary=null;save();}
     else if(repaired.escaped){battle=null;postBattleSummary=null;save();}
     else if(repaired.encounterComplete){
      const API=window.TowerboundExpeditionMap,map=active.run.expeditionMap;
      if(API&&map)completePortalVictoryNode(active,map);
      // A completed expedition encounter is not a completed tower floor.
      // Clear the stale combat stage entirely so Continue cannot reopen an empty arena.
      active.run.stage=null;
      active.run.active=true;
      battle=null;postBattleSummary=null;
      save();notify("Сохранённая схватка завершена · путь открыт");
     }else if(repaired.completed)notify("Сохранённый бой завершён · награды начислены, возвращаемся на карту");
     else resumedBattle=restoreSavedBattle(active);
     // A corrupted/legacy expedition snapshot can contain zero enemies while
     // the stage still exists. restoreSavedBattle() correctly refuses to open
     // that empty arena; also discard its stale stage so Continue cannot reopen it.
     const savedSnapshot=active.run.stage?.uiBattleSnapshot;
     if(!repaired.encounterComplete&&!repaired.completed&&!resumedBattle&&active.run.stage?.expedition&&savedSnapshot&&Array.isArray(savedSnapshot.enemies)&&savedSnapshot.enemies.length===0){
      active.run.stage=null;
      active.run.active=true;
      battle=null;postBattleSummary=null;
      save();notify("Повреждённое сохранение схватки очищено · можно повторить событие");
     }
    }
    // Always land on character selection after opening the link. Keep a restored battle in memory,
    // but do not expose the arena or advance an enemy turn until the player selects Play.
    screen="characters";
   }
   document.body.classList.toggle("tb-clean-ui",!!engine.state.account.settings?.clean_ui);
   render();
   // A saved enemy turn is resumed only after the player selects the character and continues the run.
   // Echo is restored only after Play, together with the other persisted rewards.
   // Pending card offers are restored after explicit Play, not on character selection.
  }).catch(showFailure);
 }
 boot();
 window.TowerboundReworkUI={discoveryIconHtml,isTraining:()=>!!(trainingSession||towerFloorSession?.challengeOriginalEngine),alerts:()=>{const out={profile:false,talents:false,map:false,progress:false};if(trainingSession||towerFloorSession?.challengeOriginalEngine)return out;try{const c=live();if(!c)return out;const spent=Object.values(c.talents||{}).reduce((t,v)=>t+(Number(v)||0),0);out.talents=!!c.branch&&(Number(c.talentPoints)||0)-spent>0;out.profile=out.talents;let chest=false;try{chest=!!engine.dailyChestSnapshot(c.id).available}catch(e){}let quest=false;try{quest=engine.dailySnapshot(c.id).quests.some(q=>q.complete&&!q.claimed)}catch(e){}out.map=chest||quest;const reached=Math.max(Number(c.progress?.highestEver)||0,Number(c.progress?.currentStage)||0),read=new Set(c.loreRead||[]);out.progress=((engine.balance?.lore?.entries)||[]).some(x=>reached>=(Number(x.unlock_stage)||0)&&!read.has(x.id))}catch(e){}return out},liraNameGet:()=>((trainingSession?.originalEngine||engine)?.state?.account?.liraName||null),liraNameSet:v=>{if(trainingSession||towerFloorSession?.challengeOriginalEngine||!engine?.state?.account)return false;engine.state.account.liraName={n:Math.max(0,Math.min(6,Number(v.n)||0)),gold:!!v.gold,paid:Math.max(0,Number(v.paid)||0)};try{save()}catch(e){}return true},grantDiamonds:n=>{if(trainingSession||towerFloorSession?.challengeOriginalEngine)return 0;const v=Math.max(0,Math.floor(Number(n)||0));if(!v||!engine?.state?.account)return 0;engine.state.account.diamonds=(Number(engine.state.account.diamonds)||0)+v;try{save();render()}catch(e){}return v},progress:()=>{const c=trainingSession?trainingSession.originalEngine.state.characters.find(hero=>hero.id===trainingSession.selectedId):towerFloorSession?.challengeOriginalEngine?towerFloorSession.challengeOriginalEngine.state.characters.find(hero=>hero.id===selectedId):live();return c?{level:Number(c.level)||1,highest:Math.max(Number(c.progress?.highestEver)||0,Math.max(0,(Number(c.progress?.currentStage)||1)-1)),current:Number(c.progress?.currentStage)||1}:{level:1,highest:0,current:1}},showMap:()=>{if(trainingSession)return finishTraining("abort");if(towerFloorSession&&!towerFloorSession.finishing)finishTowerFloor(false,{abort:true});stopBattleStatusLoop();clearPendingTurnTimer();if(battle)battle.enemyQueueToken=(battle.enemyQueueToken||0)+1;battle=null;guildRaid=null;dailyBossSession=null;screen="map";render();save();},openProfileTab,canStartGuildRaid,startGuildRaid,startTowerFloor,inspect:()=>{if(trainingSession||towerFloorSession?.challengeOriginalEngine)return null;const c=live();return{screen,character:c?{id:c.id,name:c.name,classId:c.classId,branch:c.branch,level:Number(c.level)||1,currentStage:Number(c.progress?.currentStage)||1,hp:Number(c.run?.playerHp)||Number(c.hp)||0,maxHp:engine.maxHp(c),kills:Number(c.stats?.kills)||0,bossKills:Number(c.stats?.boss_kills)||0,liraRescueOutcome:c.run?.liraRescueOutcome?{...c.run.liraRescueOutcome}:null,liraRouteReceipts:(Array.isArray(c.liraRouteReceipts)?c.liraRouteReceipts:[]).slice(-40).map(r=>({...r}))}:null,battle:battle?{cardsPlayedThisTurn:Number(battle.cardsPlayedThisTurn)||0,guildRaid:!!guildRaid,stage:Number(battle.stage)||0,prisonerRescue:!!battle.prisonerRescue}:null};}};
 if(window.__TB_BALANCE_TEST_MODE){
  const balanceSnapshot=()=>{const c=live();return JSON.parse(JSON.stringify({screen,selectedStage,character:c||null,battle:battle||null,postBattleSummary:postBattleSummary||null}));};
  const allocateBalanceTalents=()=>{
   const c=live();if(!c||!c.branch)return 0;
   const branch=(classData(c).branches||[]).find(item=>item.id===c.branch);if(!branch)return 0;
   let available=Math.max(0,(Number(c.talentPoints)||0)-Object.values(c.talents||{}).reduce((sum,value)=>sum+(Number(value)||0),0)),spent=0;
   const priorities=["attack","health","defense","card_draw","critical"];
   for(const effect of priorities)for(const talent of branch.talents||[]){
    if(talent.effect_template!==effect)continue;
    while(available>0&&(Number(c.talents?.[talent.id])||0)<Math.min(3,Number(talent.max_rank)||3)){
     engine.useTalentPoint(c.id,talent.id,3);available--;spent++;
    }
   }
   return spent;
  };
  window.TowerboundBalanceQA={
   createCharacter:(name,classId,gender="male")=>{
    if(!engine)throw new Error("Игровой модуль ещё не готов");
    if(engine.state.characters.length)throw new Error("Проверка баланса должна выполняться в новом изолированном сеансе браузера");
    selectedClass=classId;const created=engine.createCharacter(name,classId,gender);selectedId=created.id;engine.state.activeCharacterId=created.id;
    screen="map";selectedStage=1;ensureCardDeck(live());syncEquipmentCards(live());const character=live();character.run.mapEvents=character.run.mapEvents&&typeof character.run.mapEvents==="object"?character.run.mapEvents:{};for(let stage=1;stage<=balance.map.total_stages;stage++){if(stage%balance.map.boss_every===0||Object.prototype.hasOwnProperty.call(character.run.mapEvents,stage))continue;character.run.mapEvents[stage]=gameRandom()<.2?["altar","chest","wanderer"][Math.floor(gameRandom()*3)]:null;}save();return created.id;
   },
   chooseBranch:(branchId)=>{
    const c=live();if(!c)throw new Error("Персонаж не найден");
    engine.chooseBranch(c.id,branchId,0);const cardsAdded=grantSpecializationCards(c,branchId);save();return{branch:c.branch,cardsAdded};
   },
   chooseBestRunModifier:()=>{const c=live();if(!c)return null;const options=engine.runModifierOptions(c.id)||[];const score=m=>(Number(m.player_damage_multiplier||1)-1)*2-(Number(m.enemy_damage_multiplier||1)-1)*2-(Number(m.all_enemies_shield_fraction)||0)*1.5+(Number(m.low_hp_damage_multiplier||1)-1)*1.5+(Number(m.reward_xp_multiplier||1)-1)*.2+(Number(m.elite_loot_multiplier||1)-1)*.1+(Number(m.skill_cooldown_multiplier||1)<1?.15:0);const best=options.slice().sort((x,y)=>score(y)-score(x))[0];if(!best)return null;engine.setRunModifier(c.id,best.id);return best.id;},
   chooseBestRunModifier:()=>{const c=live();if(!c)return null;const options=engine.runModifierOptions(c.id)||[];const score=m=>(Number(m.player_damage_multiplier||1)-1)*2-(Number(m.enemy_damage_multiplier||1)-1)*2-(Number(m.all_enemies_shield_fraction)||0)*1.5+(Number(m.low_hp_damage_multiplier||1)-1)*1.5+(Number(m.reward_xp_multiplier||1)-1)*.2+(Number(m.elite_loot_multiplier||1)-1)*.1+(Number(m.skill_cooldown_multiplier||1)<1?.15:0);const best=options.slice().sort((x,y)=>score(y)-score(x))[0];if(!best)return null;engine.setRunModifier(c.id,best.id);return best.id;},
   allocateTalents:allocateBalanceTalents,
   startStage:(stage)=>{
    if(battle)throw new Error("Предыдущий бой ещё не завершён");
    const c=live();if(!c)throw new Error("Персонаж не найден");
    selectedStage=Number(stage)||Number(c.progress.currentStage)||1;routeChoice="standard";beginStage();
    return balanceSnapshot();
   },
   setTarget:(index)=>{setBattleTarget(Number(index));return battle?.targetIndex??null;},
   playCard:(index)=>{if(!battle||battle.actor?.type!=="player")return false;resolveCardPlay(Number(index));return !!battle;},
   endTurn:()=>{if(!battle||battle.actor?.type!=="player")return false;endPlayerTurn();return !!battle;},
   prepareSpecialization:(branchId,targetLevel=10)=>{
    const c=live();if(!c)throw new Error("Персонаж не найден");
    const level=Math.max(10,Math.min(100,Number(targetLevel)||10));
    const required=Array.from({length:level-1},(_,index)=>engine.requiredXp(index+1)).reduce((sum,value)=>sum+value,0);
    c.xp=Math.max(Number(c.xp)||0,required);engine.recalcLevel(c);
    if(c.level<10)throw new Error("Не удалось подготовить проверку специализации для 10 уровня");
    if(c.branch&&c.branch!==branchId)throw new Error("У персонажа уже выбрана другая ветвь развития");
    if(!c.branch){engine.chooseBranch(c.id,branchId,0);grantSpecializationCards(c,branchId);}
    ensureCardDeck(c);syncEquipmentCards(c);allocateBalanceTalents();
    c.progress.currentStage=1;c.progress.highestEver=0;c.progress.checkpoints=[];
    c.run.active=false;c.run.stage=null;c.run.snapshot=null;c.run.experience=0;c.run.foundItemIds=[];c.run.playerHp=engine.maxHp(c);
    save();render();return{level:c.level,branch:c.branch,talentPoints:c.talentPoints,spent:Object.values(c.talents||{}).reduce((sum,value)=>sum+value,0),deckSize:c.deck.length,hp:c.run.playerHp,maxHp:engine.maxHp(c)};
   },
   canBasicAttack:()=>!!battle&&battle.actor?.type==="player"&&!battle.playerSkillUsed&&!battle.busy&&!battle.paused,
   basicAttack:()=>{if(!battle||battle.actor?.type!=="player"||battle.playerSkillUsed)return false;basicAttack();return !!battle?.playerSkillUsed;},
   useCounter:()=>{if(!battle||battle.actor?.type!=="player")return false;const before=!!battle.counterPrimed;useCounterSkill();return !before&&!!battle?.counterPrimed;},
   canCounter:()=>{const c=live();if(!c||!battle)return false;const counter=counterAbility(c),cost=c.classId==="duelist"?(balance.resources.class_costs?.duelist?.counter??18):(counter.resource_cost??balance.resources.action_costs.counter);return !battle.playerSkillUsed&&!battle.counterPrimed&&(battle.counterCooldownTurns||0)<=0&&Number(c.resource)>=cost;},
   useUltimate:()=>{if(!battle||battle.actor?.type!=="player")return false;const before=!!battle.playerSkillUsed;useUltimate();return !before&&!!battle?.playerSkillUsed;},
   canUltimate:()=>{const c=live();if(!c||!battle)return false;const ultimate=ultimateAbility(c),cost=c.classId==="duelist"?(balance.resources.class_costs?.duelist?.ultimate??42):(ultimate.resource_cost??balance.resources.action_costs.ultimate);return !battle.playerSkillUsed&&(battle.ultimateCooldownTurns||0)<=0&&Number(c.resource)>=cost;},
   usePotion:()=>{
    const c=live();if(!c||!battle||battle.actor?.type!=="player"||battle.potionUsedThisTurn)return false;
    const potion=(c.bag||[]).find(item=>item.type==="healing_potion"&&Number(item.quantity)>0);if(!potion)return false;
    const before=Number(c.run.playerHp)||0;try{engine.useHealingPotion(c.id,potion.id);applyTreePotionHealing(c,before);battle.potionUsedThisTurn=true;return true;}catch(error){return false;}
   },
   claimBestRelic:()=>{
    const c=live();if(!c)return{claimed:false,reason:"character-missing"};
    // The engine-owned pending IDs are authoritative: summary/UI data can be stale
    // or contain presentation objects that are not accepted by claimRelic().
    const pending=Array.isArray(c.run?.pendingRelicChoices)?c.run.pendingRelicChoices:[];
    const summaryChoices=Array.isArray(postBattleSummary?.relicChoices)?postBattleSummary.relicChoices:[];
    const summaryIds=summaryChoices.map(choice=>typeof choice==="string"?choice:choice?.id).filter(Boolean);
    const relicChoiceIds=pending.map(choice=>typeof choice==="string"?choice:choice?.id).filter(Boolean);
    if(!relicChoiceIds.length)return{claimed:false,reason:"no-pending-relic-choices",summaryChoices:summaryIds};
    const rank=id=>({steel_heart:9,phoenix_feather:8,scholar_lens:8,lucky_coin:7,bloodstone:7,assassin_blade:7,war_drums:6,mirror_shard:6,arcane_prism:6,frost_sigil:6,greed:2,hunter_mark:2}[id]||4);
    const ordered=relicChoiceIds.slice().sort((a,b)=>rank(b)-rank(a));
    const errors=[];
    for(const choiceId of ordered){
     try{
      const relic=engine.claimRelic(c.id,choiceId);
      document.querySelector(".tb-relic-reward-overlay")?.remove();save();render();
      return{claimed:true,id:relic.id,name:relic.name,pendingChoices:ordered};
     }catch(error){errors.push({id:choiceId,message:String(error?.message||error)});}
    }
    return{claimed:false,reason:errors.map(error=>error.id+": "+error.message).join("; "),pendingChoices:ordered,errors};
   },
   useCampRest:(stage)=>{const c=live();if(!c)return null;try{return engine.useCampRest(c.id,Number(stage));}catch(error){return null;}},
   buyAntidote:(stage)=>{selectedStage=Number(stage);const c=live();if(!c||!c.run.active||selectedStage%13!==0)return false;try{engine.purchase(c.id,"silver","antidote");return true;}catch(error){return false;}},
   useCheckpointHeal:()=>{const c=live();if(!c||c.run.stage)return null;try{return engine.checkpointHeal(c.id);}catch(error){return null;}},
   resolveMapEvent:(stage)=>{selectedStage=Number(stage);const c=live(),type=eventTypeForStage(c,Number(stage));if(!c||!type||c.run.completedMapEvents?.includes(Number(stage)))return null;const overlay=document.createElement("div");overlay.className="tb-map-event-overlay";overlay.dataset.eventType=type;overlay.dataset.eventStage=String(stage);document.body.appendChild(overlay);const hpRatio=Number(c.run.playerHp)/Math.max(1,engine.maxHp(c)),choice=type==="chest"?"open":type==="altar"?(hpRatio>.08?"pray":"leave"):Number(c.silver)>=50&&hpRatio<.85?"pay":"attack";let antidotePurchased=false;if(type==="wanderer"&&choice==="attack"&&Number(stage)%13===0&&c.run.active&&!(c.bag||[]).some(item=>item.type==="antidote"&&Number(item.quantity||1)>0)){try{engine.purchase(c.id,"silver","antidote");antidotePurchased=true;}catch(error){}}resolveMapEventChoice(choice);advancePastCompletedEvent();return{type,choice,antidotePurchased,cleared:Number(c.progress.currentStage)>Number(stage),battle:!!battle};},
   confirmDeath:()=>{const c=live();if(!c)return null;const result=engine.confirmDeath(c.id);ensureCardDeck(c);battle=null;postBattleSummary=null;screen="map";selectedStage=c.progress.currentStage;save();return result;},
   confirmDeath:()=>{const c=live();if(!c)return null;const result=engine.confirmDeath(c.id);battle=null;postBattleSummary=null;screen="map";selectedStage=c.progress.currentStage;save();return result;},
   clearPostBattle:()=>{postBattleSummary=null;document.querySelector(".card-reward-overlay")?.remove();const c=live();if(c?.pendingCardReward){c.pendingCardReward=null;c.pendingCardRewardOffer=null;}save();return true;},
   inspect:()=>{
    const c=live(),cardView=card=>({id:card.id,name:card.name,type:card.type,cost:Number(card.cost)||0,effects:cardEffects(card),isUpgraded:!!card.isUpgraded,exhaust:!!card.exhaust,retain:!!card.retain});
    return{
     screen,selectedStage,
     character:c?{id:c.id,name:c.name,classId:c.classId,level:c.level,xp:c.xp,talentPoints:c.talentPoints,branch:c.branch,talents:{...(c.talents||{})},hp:Number(c.run?.playerHp)||0,maxHp:engine.maxHp(c),currentStage:c.progress?.currentStage||1,highestEver:c.progress?.highestEver||0,runActive:!!c.run?.active,runStage:c.run?.stage?.stage||null,lives:c.run?.lives||0,silver:c.silver||0,deckSize:(c.deck||[]).length,hand:(c.hand||[]).map(cardView),discardSize:(c.discard||[]).length,potions:(c.bag||[]).filter(item=>item.type==="healing_potion").reduce((sum,item)=>sum+(Number(item.quantity)||0),0),pendingRelicChoices:(c.run?.pendingRelicChoices||[]).slice(),gear:(c.gear||[]).filter(Boolean).map(item=>({name:item.name,rarity:item.rarity,slot:item.slot,itemLevel:item.itemLevel,stats:item.stats})),relics:(c.relics||[]).slice(),itemsFound:c.stats?.items_found||0,kills:c.stats?.kills||0,bossKills:c.stats?.boss_kills||0,liraRescueOutcome:c.run?.liraRescueOutcome?{...c.run.liraRescueOutcome}:null,liraRouteReceipts:(Array.isArray(c.liraRouteReceipts)?c.liraRouteReceipts:[]).slice(-40).map(r=>({...r})),stageSnapshot:c.run?.stage?.uiBattleSnapshot||null}:null,
     battle:battle?{stage:battle.stage,actorType:battle.actor?.type||null,guildRaid:!!battle.guildRaid,round:battle.round||1,busy:!!battle.busy,paused:!!battle.paused,poisonStacks:Number(battle.poisonStacks)||0,playerBleed:Number(battle.playerBleed)||0,energy:c?.currentEnergy||0,cardBlock:battle.cardBlock||0,cardsPlayedThisTurn:battle.cardsPlayedThisTurn||0,objective:battle.objective?{id:battle.objective.id,label:battle.objective.label,limit:battle.objective.limit}:null,prisonerRescue:!!battle.prisonerRescue,targetIndex:battle.targetIndex,enemies:(battle.enemies||[]).map(enemy=>({index:enemy.index,name:enemy.name||enemy.mobId||enemy.role,type:enemy.type,role:enemy.role,hp:enemy.hp,maxHp:enemy.maxHp,alive:enemy.alive,poison:enemy.poison||0,bleed:enemy.bleed||0,weak:enemy.weak||0,vulnerable:enemy.vulnerable||0,intent:enemy.intent||null,phase:enemy.phase||1})),combatLog:(battle.combatLog||[]).slice(-20)}:null,
     summary:postBattleSummary?{ready:!!postBattleSummary.ready,stage:postBattleSummary.stage,xp:postBattleSummary.xp,silver:postBattleSummary.silver,loot:(postBattleSummary.loot||[]).map(item=>({name:item.name,type:item.type,rarity:item.rarity,disposition:item.disposition})),relicChoices:(postBattleSummary.relicChoices||[]).map(item=>({id:item.id,name:item.name}))}:null
    };
   },
   snapshot:balanceSnapshot,
   cardDatabase:()=>CARD_DATABASE,
   engine:()=>engine
  };
 }
 window.skipCardReward=skipCardReward;
 window.TowerboundPreview={characters:()=>{screen="characters";render();},death:()=>{screen="death";render();},relicReward:(ids)=>showRelicRewardScreen(ids),relicAcquired:(relic,source)=>showRelicAcquiredScreen(relic,source),awakening:(tier,classId)=>showAncientSetAwakeningScreen(tier,classId),echo:(stage)=>showEchoOfPastScreen(live(),stage),bonusReward:()=>showBonusRewardOverlay(),mapEvent:()=>showMapEventOverlay()};
window.TowerboundCards={database:CARD_DATABASE,generateReward:generateCardReward,showReward:showCardRewardScreen,showVictory:showVictoryScreen,addToDeck:(id)=>addCardToDeck(live(),id),upgrade:(instanceId)=>{const ok=upgradeCardInDeck(live(),instanceId);if(ok){save();render();}return ok;},guildSnapshot:()=>{const c=live();if(!c)return null;ensureCardDeck(c);return {character:{id:c.id,name:c.name,classId:c.classId,level:c.level,branch:c.branch, specialization:c.specialization,deck:JSON.parse(JSON.stringify(c.deck||[])),hand:JSON.parse(JSON.stringify(c.hand||[])),discard:JSON.parse(JSON.stringify(c.discard||[])),gear:JSON.parse(JSON.stringify(c.gear||[])),relics:JSON.parse(JSON.stringify(c.relics||[])),talents:JSON.parse(JSON.stringify(c.talents||{})),silver:c.silver},stats:JSON.parse(JSON.stringify(engine.getCombatStats(c)||{}))};}};
})();