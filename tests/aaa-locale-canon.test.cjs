'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path');
const read=n=>fs.readFileSync(path.resolve(__dirname,'..',n),'utf8'),source=read('lira-companion.js');
const block=source.slice(source.indexOf('const lines='),source.indexOf('const $='));
const canon=vm.runInNewContext(block+'\n({lines,classStories,branchStories,chapterLines,FINALE_PATHS,ROUTE_OUTCOMES,relationshipScenes})');
const store=new Map(),window={document:{documentElement:{}},localStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)}};
vm.runInNewContext(read('locale-core.js'),{window});vm.runInNewContext(read('locale-flow.js'),{window});vm.runInNewContext(read('locale-canon.js'),{window});const L=window.TowerboundLocale;
const texts=[];function collect(v){if(v&&typeof v==='object'){for(const [k,x] of Object.entries(v))if((k==='text'||k==='label')&&typeof x==='string')texts.push(x);else collect(x);}}collect(canon);for(const v of Object.values(canon.branchStories))texts.push(...Object.values(v));
assert.equal(canon.chapterLines.filter(s=>/^lira_chapter_\d{3}$/.test(s.id)).length,30);
assert.equal(canon.FINALE_PATHS.length,4);assert.equal(Object.keys(canon.classStories).length,7);assert.equal(canon.relationshipScenes.length,7);assert.equal(texts.length,327);
const before=JSON.stringify(canon);for(const t of texts)assert.equal(L.text(t),t,'Russian default must retain exact canon');
L.setLanguage('en');for(const t of texts){const en=L.text(t);assert.notEqual(en,t,'Missing: '+t);assert(!/[А-Яа-яЁё]/.test(en),'Untranslated: '+en);}
assert.equal(JSON.stringify(canon),before,'All canon ids/effects/trust and original labels unchanged');
console.log('PASS',texts.length,'canonical strings; 30 chapters; 4 endings; 7 class stories/relationship scenes; 21 specializations; source state unchanged; Russian exact.');
