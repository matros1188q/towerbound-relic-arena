'use strict';
const assert=require('node:assert/strict');
const I=require('../player-insights.js');
const hero={classId:'assassin',branch:'poison',gear:[{id:'instance1',itemId:'dagger_a'}],bag:[],unlockedCards:['poison_card']};
const db={poison_card:{id:'poison_card',name:'Яд',classId:'assassin',effects:{poison:5}},strike:{id:'strike',name:'Удар'},wrong:{id:'wrong',name:'Не наш класс',classId:'bishop'}};
const b={},a={};
assert.equal(I.observe(b,hero,{id:1,side:'hero',cardId:'poison_card',damage:7},db,false),false,'not accepted');
assert.equal(I.observe(b,hero,{id:1,side:'enemy',cardId:'poison_card',damage:8},db,true),false);
assert.equal(I.observe(b,hero,{id:1,side:'hero',cardId:'wrong',damage:9},db,true),false);
assert.equal(I.observe(b,hero,{id:1,side:'hero',cardId:'poison_card',damage:7},db,true),true);
assert.equal(I.observe(b,hero,{id:1,side:'hero',cardId:'poison_card',damage:999},db,true),false,'same receipt cannot duplicate');
assert.equal(I.observe(b,hero,{id:2,side:'hero',cardId:'poison_card',damage:6},db,true),true);
const reloaded=JSON.parse(JSON.stringify(b));
assert.equal(I.observe(reloaded,hero,{id:2,side:'hero',cardId:'poison_card',damage:99},db,true),false);
assert.equal(I.observe(reloaded,hero,{id:3,side:'hero',cardId:'strike',damage:4},db,true),true);
assert.equal(I.settle(a,reloaded,hero,'win',db),true);assert.equal(I.settle(a,reloaded,hero,'win',db),false);
const b2={};I.observe(b2,hero,{id:1,side:'hero',cardId:'poison_card',damage:1},db,true);I.settle(a,b2,hero,'loss',db);
const view=I.stats(a,'assassin.poison');
assert.equal(view.battles,2);assert.equal(view.wins,1);
assert.deepEqual(view.rows.find(x=>x.id==='poison_card'),{id:'poison_card',played:3,damage:14,fights:2,wins:1});
assert.deepEqual(view.rows.find(x=>x.id==='strike'),{id:'strike',played:1,damage:4,fights:1,wins:1});
assert.equal(I.stats(a,'bishop.heal').rows.length,0);
const b3={};I.observe(b3,{...hero,branch:'bleed'},{id:1,side:'hero',cardId:'strike',damage:5},db,true); I.settle(a,b3,{...hero,branch:'bleed'},'win',db);
assert.equal(I.stats(a,'all').rows.find(x=>x.id==='strike').damage,9);
assert.equal(I.stats(a,'assassin.poison').rows.find(x=>x.id==='strike').damage,4);
const malicious={};I.observe(malicious,hero,{id:1,side:'hero',cardId:'__proto__',damage:1},db,true);assert.equal(Object.prototype.played,undefined);
assert.equal(I.settle(a,{},hero,'abort',db),false);
const entries=[
{id:'global',release:1,title:'global',body:'global',scope:{all:true}},
{id:'right',release:2,title:'right',body:'right',scope:{classes:['assassin'],branches:['poison']}},
{id:'wrong',release:2,title:'wrong',body:'wrong',scope:{classes:['bishop']}},
{id:'branch',release:2,title:'branch',body:'branch',scope:{classes:['assassin'],branches:['bleed']}},
{id:'card',release:3,title:'card',body:'card',scope:{cards:['poison_card']}},
{id:'effect',release:3,title:'effect',body:'effect',scope:{cardEffects:['poison']}},
{id:'gear',release:4,title:'gear',body:'gear',scope:{gear:['dagger_a']}},
{id:'other-gear',release:4,title:'other',body:'other',scope:{gear:['not_owned']}}
];
const ctx={hero,account:a,database:db,cardIds:['poison_card','wrong']};
assert.deepEqual(I.notes(ctx,entries).map(x=>x.id).sort(),['card','effect','gear','global','right']);
assert.equal(I.markSeen(a,['right','invented'],entries),true);
assert.equal(I.notes(ctx,entries).find(x=>x.id==='right').seen,true);
assert.equal(I.notes({...ctx,hero:{classId:'bishop'}},entries).find(x=>x.id==='wrong').seen,false);
assert.ok(I.registry.length>=3&&I.registry.every(x=>Number.isSafeInteger(x.release)&&x.id&&x.scope));
const tech=I.diagnostic({release:'1869',screen:'battle',width:440,height:956,userAgent:'Chrome/159',online:true,events:[{code:'CARD_RECOVERY',count:3,screen:'battle',errorClass:'TypeError',cloudCode:'OTHER',message:'SECRET',token:'SECRET'},{code:'bad token secret',count:1}],session:'SECRET',save:{secret:'SECRET'}});
assert.deepEqual(Object.keys(tech).sort(),['browser','events','height','online','release','schema','screen','width']);
assert.equal(tech.events.length,1);assert.ok(!JSON.stringify(tech).includes('SECRET'));
const report=I.redact('password=Hunter2 bearer abc123.sk.secret email test@example.com https://example.com?token=abcd eyJhbGciOiJIUzI1NiJ9.eyJxIjoxfQ.signature');
assert.ok(!/Hunter2|abc123|test@example.com|example.com|eyJhbGci/.test(report));
assert.equal(I.redact('обычная ошибка в бою'),'обычная ошибка в бою');
console.log('Player insights receipt aggregation, scoped patch notes and diagnostic privacy passed');
