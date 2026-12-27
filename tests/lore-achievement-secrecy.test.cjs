'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const source=fs.readFileSync(require.resolve('../progression-24.js'),'utf8');
let bond={},letters=3;
const C={window:{TowerboundLira:{getBond:()=>bond},TowerboundLocale:{getLanguage:()=>'ru'}},esc:v=>String(v??'').replace(/[<>&"']/g,''),loreText:v=>letters===6?String(v):String(v).replace(/мирел[ьяиюем]+|mirel(?:le)?/giu,'…')};
vm.createContext(C);
vm.runInContext('let loreAchievementIndex=0;\n'+source.slice(source.indexOf(' function liraStoryAchievements(){'),source.indexOf('function liraRelationshipMarkup'))+'\nglobalThis.draw=(index)=>{loreAchievementIndex=index;return liraStoryAchievements()};',C);
const spoilers=/Договор с Башней|Потерянное имя|Сад воспоминаний|Тайна сестры|Почему она заключила сделку|Семь печатей|Элиан|Сблизиться с Лирой|Сдержать обещания|Голоса Башни|Не оставить в беде|Тихие разговоры|Стать ближе в разговорах|Узнать спутника своего пути|Решить судьбу|Нить нового рассвета|По ту сторону одиночества|Свобода, оплаченная правдой|Последняя хранительница|сестры|сделк[ауеи]|договор|пленник|хранительниц|освободить обеих/i;
for(let i=0;i<20;i++){
 const html=C.draw(i);
 assert.equal((html.match(/data-lore-achievement="/g)||[]).length,20,'20 compact inspectable stars');
 assert.equal((html.match(/class="tbp-lira-achievement is-locked"/g)||[]).length,1,'only selected locked detail, not a long list');
 assert.doesNotMatch(html,spoilers,'locked canonical title and story description absent from DOM including accessibility attributes');
 assert.doesNotMatch(html,/Мирель|Mirel/i);
}
bond={seenIds:['deal_offer','deal_truth']};
let html=C.draw(1);assert.match(html,/Договор с Башней/);assert.match(html,/чем Лира заплатила/);assert.match(html,/1 \/ 20/);
bond={ending:'together'};html=C.draw(15);assert.match(html,/Решить судьбу …/);assert.doesNotMatch(html,/Мирель/);
letters=6;assert.match(C.draw(15),/Решить судьбу Мирель/);
html=C.draw(17);assert.match(html,/По ту сторону одиночества/);assert.doesNotMatch(html,/Нить нового рассвета|Свобода, оплаченная правдой|Последняя хранительница/);
assert.match(C.draw(16),/Неизвестный исход/);
console.log('PASS 20 inspectable nodes, only selected detail, locked titles and descriptions absent, earned gates and independent endings retained; true name gate preserved');
