const assert=require('node:assert/strict');
const Q=require('../aaa-quality.js');
for(const [id,max] of Object.entries({assassin:3,destroyer:10,duelist:5,bishop:5,dragonkin:0,elemental:10,shaman:3})){
 const c={classId:id},state={actor:{type:'player'},assassinAttacksThisTurn:2,round:3};
 const d={label:id,value:max?Math.min(max,3):'fire',max,text:max?'3 / '+max:'Огонь'};
 const m=Q.resourceView(c,d,state);assert(m.icon.endsWith('.webp'));assert(m.subtitle.length>0);assert(m.segments.length<=10);
 if(id==='assassin')assert.equal(m.subtitle,'Серия 2/3');
 if(id==='dragonkin')assert.equal(m.segments.length,0);
 if(id==='shaman')assert.equal(m.ready,true);
}
const q=Q.createNoticeQueue();assert.equal(q.push('Противники атакуют...',0).text,'Противники атакуют...');
assert.equal(q.push('Не удалось сохранить прогресс · LOCAL_WRITE_FAILED',100).priority,3);
assert.equal(q.push('Яд · 1 урон',200).text,'Не удалось сохранить прогресс · LOCAL_WRITE_FAILED');
assert.equal(q.push('Уровень 12 · +1 очк. талантов',300).text,'Не удалось сохранить прогресс · LOCAL_WRITE_FAILED');
assert.equal(q.advance(5400).text,'Уровень 12 · +1 очк. талантов');
assert.equal(q.advance(10000),null);
const r=Q.createNoticeQueue();r.push('Яд · 1 урон',0);r.push('Яд · 1 урон',50);assert.equal(r.active().repeats,2);
assert.equal(Q.accessPrefs({aaa_contrast:true,aaa_text_size:'large',disable_particles:true}).size,'large');
assert.equal(Q.accessPrefs({aaa_text_size:'evil'}).size,'standard');
console.log('PASS single resource presentation, urgent notice priority and display preferences');
