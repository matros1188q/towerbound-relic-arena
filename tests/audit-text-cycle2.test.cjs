'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),read=n=>fs.readFileSync(path.join(root,n),'utf8'),ui=read('rpg-rework-ui.js'),flow=read('locale-flow.js'),friends=read('towerbound-friends.js');
const failures=[];
const must=(v,m)=>{if(!v)failures.push(m)};
const fixture={window:{document:{documentElement:{}},localStorage:{getItem:()=>null,setItem(){}}}};
for(const file of ['locale-core.js','locale-flow.js','locale-canon.js','locale-social.js'])vm.runInNewContext(read(file),fixture);
const L=fixture.window.TowerboundLocale,S=fixture.window.TowerboundLocaleSocial;L.setLanguage('en');
// Both actual DOM walkers must respect explicit raw markup even on independently mounted overlays.
const parent={closest:selector=>selector.includes('[data-locale-raw]')?parent:null};
const node={nodeValue:'Герой',parentElement:parent};
const d={createTreeWalker(){let once=true;return{nextNode(){if(!once)return null;once=false;return node;}}}};
const scope={ownerDocument:d,querySelectorAll:()=>[],getAttribute:()=>null,closest:()=>false};
fixture.window.TowerboundLocaleFlow.translate(scope);
must(node.nodeValue==='Герой','Flow translates explicitly marked hero name to '+node.nodeValue);
must(/<b data-locale-raw>\x27\+esc\(item\.name\)/.test(ui.slice(ui.indexOf('function deleteHeroPanel'),ui.indexOf('function createDialog'))),'Delete hero list must preserve actual name');
must(/<option data-locale-raw value=/.test(friends.slice(friends.indexOf('function ghostCard'),friends.indexOf('async function ghostAction'))),'Ghost share selector rewrites nickname');
must(/<b data-locale-raw>\x27\+esc\(name\(s\.user_id\)\)/.test(friends),'Ghost history rewrites nickname');
must(S.text('Ассасин · 12,340 BP')==='Assassin · 12,340 BP','Actual friend details leak Russian class');
must(L.text('УДАЛЕНИЕ ГЕРОЯ')==='DELETE HERO','Actual delete dialog heading is not English');
must(L.text('Убийца · ур. 55')==='Assassin · lv. 55','Actual delete dialog class and level are not localized');
must(S.text('До конца сезона: 1 дн.')==='Season ends in 1 day','English singular day');
const cardRegion=ui.slice(ui.indexOf('function handPrimaryText'),ui.indexOf('function renderHand'));
const inspect=ui.slice(ui.indexOf('function showCardInspect'),ui.indexOf('function showCardDamagePreview'));
must(cardRegion.includes('battleCardDescription(card)'), 'Temporary upgraded cards use obsolete compact hand description');
must(inspect.includes('battleCardDescription(card)'), 'Temporary upgraded cards use obsolete long press description');
if(ui.includes('function battleCardDescription(')){
 const start=ui.indexOf('function cardDescriptionWithTraits('),end=ui.indexOf('function cardDefinition(',start);
 const context={window:{TowerboundLocale:{getLanguage:()=> 'ru',card:c=>c},TowerboundRunDeck:{temporaryKind:()=>null}},isResourceRecycleProducer:()=>false};
 vm.createContext(context);vm.runInContext(ui.slice(start,end)+'\nglobalThis.desc=battleCardDescription;',context);
 const summon={id:'summon_daggers',description:'Создаёт 2 Кинжала в руке',upgradedDescription:'Создаёт 3 Кинжала в руке'};
 must(context.desc({...summon,battleUpgraded:true}).includes('3 Кинжала'),'temporary summon tooltip must say three');
 must(context.desc(summon).includes('2 Кинжала'),'unupgraded summon tooltip must say two');
 context.window.TowerboundLocale={getLanguage:()=> 'en',card:c=>({...c,description:'Create 2 Daggers in hand',upgradedDescription:'Create 3 Daggers in hand'})};
 must(context.desc({...summon,battleUpgraded:true})==='Create 3 Daggers in hand','EN temporary summon tooltip');
 must(context.desc({...summon,isUpgraded:true,mutation:{choice:'guard'}})==='Create 2 Daggers in hand · Gain 5 additional Block','EN alternate guard mutation must not promise third dagger');
}
if(failures.length){console.error(failures.join('\n'));process.exitCode=1}else console.log('PASS raw names, English friend metrics, actual temporary upgrade descriptions RU/EN');
