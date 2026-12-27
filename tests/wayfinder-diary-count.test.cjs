'use strict';
// Guide runs even with the Progress overlay closed; its unread helper must
// have module scope and calculate from the very same authored diary ledger.
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync('progression-24.js','utf8');
const a=src.indexOf('const LIRA_DIARY='),b=src.indexOf('function render(){',a);
const exportAt=src.indexOf('guideUnread:()=>'),exportEnd=src.indexOf(',\n guidePage:',exportAt);
assert.ok(a>=0&&b>a&&exportAt>b&&exportEnd>exportAt);
const c={engine:{},hero:{id:'qa-a',progress:{currentStage:1,highestEver:0},progression:{}},active(){return c.hero}};
vm.createContext(c);vm.runInContext(src.slice(a,b)+'\nglobalThis.guide={'+src.slice(exportAt,exportEnd)+'};',c);
assert.equal(c.guide.guideUnread(),1,'day-one diary available from the map');
c.hero.progression.liraDiaryRead=['first_whisper'];assert.equal(c.guide.guideUnread(),0);
c.hero.progress.highestEver=40;const before=JSON.stringify(c.hero);assert.equal(c.guide.guideUnread(),3);assert.equal(JSON.stringify(c.hero),before);
c.hero={id:'qa-b',progress:{currentStage:1,highestEver:0},progression:{}};assert.equal(c.guide.guideUnread(),1,'no previous hero read state leaks');
c.hero=null;assert.equal(c.guide.guideUnread(),0);
console.log('PASS wayfinder unread badge reads actual diary ledger outside render, no mutations or hero-state leak');
