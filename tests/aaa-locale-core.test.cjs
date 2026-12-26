'use strict';
const assert=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'),path=require('node:path');
const store=new Map(),document={documentElement:{}};
function load(){const window={document,localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)},TowerboundCardLocaleEN:{strike:{name:'Strike',description:'Deal 6 damage'}}};vm.runInNewContext(fs.readFileSync(path.resolve(__dirname,'../locale-core.js'),'utf8'),{window});return window.TowerboundLocale;}
let L=load();L.register({'welcome':'Welcome {hero}'},{'Удар':'Strike','В БОЙ':'BATTLE'});L.registerPatterns([[/^ЭТАЖ (\d+)$/,'FLOOR $1']]);
const source=Object.freeze({id:'strike',name:'Удар',description:'Наносит 6 урона',effects:Object.freeze({damage:6}),instanceId:'exact-id',cost:1});
assert.equal(L.getLanguage(),'ru');assert.equal(L.t('welcome','Привет {hero}',{hero:'Лира'}),'Привет Лира');assert.equal(L.card(source),source);assert.equal(L.text('Удар'),'Удар');
assert.equal(L.setLanguage('bogus'),false);assert.equal(L.setLanguage('en'),true);assert.equal(document.documentElement.lang,'en');assert.equal(L.t('welcome','Привет {hero}',{hero:'Lira'}),'Welcome Lira');assert.equal(L.text('  В БОЙ  '),'  BATTLE  ');assert.equal(L.text('ЭТАЖ 5'),'FLOOR 5');assert.equal(L.text('Имя неизвестного героя'),'Имя неизвестного героя');
const presentation=L.card(source);assert.notEqual(presentation,source);assert.equal(presentation.name,'Strike');assert.equal(presentation.effects,source.effects);assert.equal(presentation.instanceId,source.instanceId);assert.equal(source.name,'Удар');
L=load();assert.equal(L.getLanguage(),'en');assert.equal(L.setLanguage('ru'),true);assert.equal(load().getLanguage(),'ru');assert.deepEqual([...store.keys()],['tb-language-v1']);console.log('PASS locale default, fallback, opt-in, persistence, interpolation, canonical card identity and no save mutation');
