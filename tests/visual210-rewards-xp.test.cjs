const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const source=fs.readFileSync(process.env.TB_XP_SOURCE||require('node:path').join(__dirname,'..','animations-v1.js'),'utf8');
const functionText=source.slice(source.indexOf('function victory(){'),source.indexOf('/* ---- 2. Refine feedback'));
function exercise(reduce){
 const xp={textContent:'+335',closest:s=>s==='[data-v210-xp="true"]'?{}:null},silver={textContent:'+47',closest:()=>null},ov={dataset:{},classList:{add(){},contains:()=>false}},timers=[];
 const context={reduce,$:s=>s==='.tb-victory-overlay'?ov:null,$$:s=>s==='.tb-victory-stats b'?[xp,silver]:[],num:Number,setTimeout:(fn,ms)=>timers.push({fn,ms}),countUp:(b,f,t)=>{b.textContent='+'+t}};
 vm.runInNewContext(functionText+'\nvictory();',context);
 return {xp,silver,timers};
}
test('actual legacy victory hook leaves settled new XP untouched and preserves non-XP normal counters',()=>{
 const {xp,silver,timers}=exercise(false);assert.equal(xp.textContent,'+335');assert.equal(silver.textContent,'+0');
 assert.equal(timers.filter(t=>t.ms<700).length,1);timers.filter(t=>t.ms<700).forEach(t=>t.fn());assert.equal(silver.textContent,'+47');assert.equal(xp.textContent,'+335');
});
test('actual legacy victory hook never changes settled reward text in reduced motion',()=>{
 const {xp,silver,timers}=exercise(true);assert.equal(xp.textContent,'+335');assert.equal(silver.textContent,'+47');assert.equal(timers.filter(t=>t.ms<700).length,0);
});
