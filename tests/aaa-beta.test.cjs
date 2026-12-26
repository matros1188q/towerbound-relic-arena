const assert=require('node:assert/strict');
const B=require('../aaa-beta.js');const mem=new Map(),storage={getItem:k=>mem.get(k)||null,setItem:(k,v)=>mem.set(k,v),removeItem:k=>mem.delete(k)};
let q=B.createCollector(storage);assert.equal(q.enabled(),false);assert.equal(q.record('battle',{floor:1,classId:'assassin'}),false);assert.equal(mem.size,0);
q.enable(true);assert(q.record('battle',{floor:178,classId:'assassin',name:'privateHero',token:'secret'}));assert(q.record('victory',{floor:178,classId:'assassin'}));assert.equal(q.record('arbitrary',{floor:999}),false);
assert(q.feedback({fun:'5',clarity:'3',speed:'4'}));let report=q.report();assert.equal(report.events.battle['4|assassin'],1);assert.equal(report.events.victory['4|assassin'],1);assert.equal(report.feedback.fun,5);assert(!JSON.stringify(report).includes('secret'));assert(!JSON.stringify(report).includes('privateHero'));
q=B.createCollector(storage);assert.equal(q.report().events.battle['4|assassin'],1);q.enable(false);assert(!q.enabled());assert.equal(mem.size,0);
console.log('PASS beta consent, coarse anonymous events, feedback, local deletion');
