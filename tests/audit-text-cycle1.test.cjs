'use strict';
// Text-only audit: canonical data, RU grammar, complete EN trait cues,
// latest visual-route translations and raw player nicknames.
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),src=read('rpg-rework-ui.js');
const marker='const CARD_DATABASE_BASE=Object.freeze(',from=src.indexOf(marker)+marker.length,to=src.indexOf(' const CARD_DATABASE=Object.freeze(',from);
const base=vm.runInNewContext('('+src.slice(from,to).trim().replace(/\);?\s*$/,'')+')');
const cards={...base,...require(path.join(root,'cards-expansion.js')).cards,...require(path.join(root,'cards-battle-mods.js')).cards,...require(path.join(root,'deck-synergy.js')).SIGNATURE_CARDS,...require(path.join(root,'elite-tactics.js')).cards};const en=require(path.join(root,'aaa-card-locale-en.js'));
const failures=[],must=(v,msg)=>{if(!v)failures.push(msg)};
must(Object.keys(cards).length===623,'catalog remains 623 canonical cards');
for(const [id,c] of Object.entries(cards)){
 for(const [text,fx,upgraded] of [[c.description,c.effects,false],[c.upgradedDescription||c.description,c.upgradedEffects||c.effects,true]]){
  must(!/\bdamageType\b/.test(text),id+' leaks machine field in Russian card copy: '+text);
  if(c.expansion&&!c.eliteTrophy)for(const [k,word] of Object.entries({poison:'яда',bleed:'кровотечения',burn:'горения',weak:'слабости',vulnerable:'уязвимости'}))if(fx[k])must(text.includes(fx[k]+' ед. '+word),id+' malformed status count '+fx[k]+' '+word+' in '+text);
  for(const [flag,ru,eng] of [['exhaust','Истощение','Exhaust'],['retain','Сохранение','Retain'],['ethereal','Эфемерная','Ethereal'],['innate','Врождённая','Innate']])if(c[flag]||(flag==='exhaust'&&upgraded&&c.upgradedExhaust)){
   must(text.toLowerCase().includes(ru.toLowerCase()),id+' RU hides '+ru);
   must(new RegExp('\\b'+eng+'\\b','i').test(upgraded?en[id].upgradedDescription:en[id].description),id+' EN hides '+eng);
  }
 }
}
must(base.bishop_healing_utility.description.includes('20%'),'fraction displayed as percent of missing HP');
must(base.duelist_dual_swords_utility.description.includes('Кровотечение 2'),'finisher shows existing bleed effect');
must(base.elemental_chain.upgradedDescription.includes('магического урона'),'upgraded arcane damage type not lost');
assert.equal(base.bishop_healing_utility.effects.damageMissingHp,.2);
assert.equal(base.duelist_dual_swords_utility.effects.bleed,2);
assert.equal(base.duelist_dual_swords_utility.effects.finisher,true);
assert.equal(base.elemental_chain.upgradedEffects.damageType,'arcane');
const store=new Map(),window={document:{documentElement:{}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};for(const f of ['locale-core.js','locale-flow.js','locale-canon.js','locale-social.js'])vm.runInNewContext(read(f),{window});const L=window.TowerboundLocale,S=window.TowerboundLocaleSocial;
const phrases={
 'Забрать всё':'Claim all','ПОЛУЧАЕМ…':'CLAIMING…','Премиум открыт':'Premium unlocked','Премиум · 500':'Premium · 500',
 'Ещё 30 дн.':'30 days left','Ещё 1 дн.':'1 day left','Уровень 15':'Level 15','Уровень 15 / 50':'Level 15 / 50','Прогресс сезона':'Season progress','Задания недели':'Weekly quests','Таверна':'Tavern','Подарок':'Gift','Состав':'Roster',
 'Дневной босс':'Daily boss','Первые врата':'The First Gate','Опыт':'XP','Войти в Башню':'Enter the Tower','РЕКОРД':'RECORD','ПРАКТИКА':'PRACTICE','Колода':'Deck','Сбор колоды':'Build a deck','Эфемерная':'Ethereal','Врождённая':'Innate','Завершить ход':'End turn','Ход противника…':'Enemy turn…','Алмазы':'Diamonds',
 'ЖИВАЯ БАШНЯ · ГЛАВА 2 / 5':'LIVING TOWER · CHAPTER 2 / 5','Текущий этаж 12 из 250':'Current floor 12 of 250','ПРОГРЕСС: 12 / 250':'PROGRESS: 12 / 250','ТЕКУЩИЙ ЗАБЕГ · ЭТАЖ 12':'CURRENT RUN · FLOOR 12','· Ты':'· You','Премиум · уровень 5 · До уровня 5':'Premium · level 5 · Unlocks at level 5'
};
for(const [ru,expected] of Object.entries(phrases)){must(S.text(ru)===ru,'Russian default changed '+ru);L.setLanguage('en');must(S.text(ru)===expected,'English '+ru+' => '+S.text(ru)+' (expected '+expected+')');L.setLanguage('ru');}
const social=read('social-endgame.js');const region=(name,end)=>social.slice(social.indexOf('function '+name),social.indexOf('function '+end,social.indexOf('function '+name)));
must(/data-locale-raw/.test(region('ratingPodium','ratingList')),'podium nickname not protected from dictionary');
must(/data-locale-raw/.test(region('ratingList','ratingMine')),'row nickname not protected from dictionary');
must(/data-locale-raw/.test(region('ratingMine','ratingState')),'my nickname not protected from dictionary');
const hook=src.slice(src.indexOf('function cardDescriptionWithTraits('),src.indexOf('function cardDefinition(',src.indexOf('function cardDescriptionWithTraits(')));
const fixture={window:{TowerboundRunDeck:{temporaryKind:()=>null},TowerboundLocale:{getLanguage:()=>'ru'}},isResourceRecycleProducer:()=>false};vm.createContext(fixture);vm.runInContext(hook+'\nglobalThis.desc=cardDescriptionWithTraits;',fixture);
must(!/\bdamageType\b/.test(fixture.desc({id:'dragonkin_ice_dragon_edge',description:'Урон 8 · damageType ice · Слабость 2'})),'old saved deck still leaks machine fields');
must(fixture.desc({id:'bleed_x_heavy',description:'8 тёмного урона · 6 кровотечения'}).includes('6 ед. кровотечения'),'old saved deck still shows ungrammatical statuses');
if(failures.length){console.error(failures.length+' defects; first examples:\n'+failures.slice(0,40).join('\n'));process.exitCode=1}else console.log('PASS 623 cards, both descriptions/traits, canonical effects, 34 UI phrases and raw nicknames, existing deck compatibility');
