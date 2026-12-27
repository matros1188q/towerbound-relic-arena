'use strict';
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(require.resolve('../service-worker.js'),'utf8'),code=src.slice(src.indexOf("self.addEventListener('notificationclick'"));
const base='https://example.github.io/towerbound/',foreign='https://example.github.io/strange/';
async function click(url,rows){
 const calls=[];let handler,completion,closed=false;
 const windows=rows.map(({name,url,fail})=>({url,navigate:async to=>{calls.push(['navigate',name,to]);if(fail)throw Error('window gone');},focus:async()=>calls.push(['focus',name])}));
 const self={registration:{scope:base},location:{origin:new URL(base).origin},addEventListener:(type,fn)=>{assert.equal(type,'notificationclick');handler=fn;},clients:{matchAll:async()=>windows,openWindow:async url=>calls.push(['open',url])}};
 vm.runInNewContext(code,{URL,self});handler({notification:{close:()=>{closed=true},data:{url}},waitUntil:p=>{completion=p}});await completion;assert(closed);return calls;
}
(async()=>{
 assert.deepEqual(await click('../strange/',[{name:'other',url:foreign}]),[['open',base]],'foreign same-origin tab is not hijacked and cross-scope URL falls back to TowerBound');
 assert.deepEqual(await click('./?v=1834#account',[{name:'other',url:foreign},{name:'game',url:base}]),[['navigate','game',base+'?v=1834#account'],['focus','game']]);
 assert.deepEqual(await click('https://outside.invalid/',[]),[['open',base]]);
 assert.deepEqual(await click('./?v=1',[{name:'gone',url:base,fail:true},{name:'game',url:base+'?old=1'}]),[['navigate','gone',base+'?v=1'],['navigate','game',base+'?v=1'],['focus','game']]);
 console.log('PASS notifications focus only TowerBound scope; invalid URL falls back; unavailable game tab does not block delivery');
})().catch(err=>{console.error(err);process.exitCode=1;});
