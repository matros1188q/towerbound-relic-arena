'use strict';
// Native actual page + delayed render restoration. The scroll is intentionally
// made in the same event task before the browser delivers RAF callbacks.
const fs=require('node:fs'),assert=require('node:assert/strict'),{runNative}=require('./visual210-p2-native.cjs');
const intercept=({url,file})=>{if(url.pathname!=='/rpg-rework-ui.js')return null;const original=fs.readFileSync(process.env.TB_SCROLL_UI||file,'utf8'),marker='\n boot();\n';assert.equal(original.split(marker).length,2);return original.replace(marker,'\n window.__scrollQA={render};\n boot();\n');};
runNative({domain:'scroll-authority',intercept,cases:[{viewport:{width:440,height:770},motion:'reduce'}],fixture:async({page,hero,dismiss,phase})=>{
 await hero({classId:'assassin',branch:'bleed',level:52});await dismiss();
 phase('new actual viewport position before delayed render frames');
 const requested=await page.evaluate(()=>{
  const before=document.querySelector('#tbRpg .tb-v2');before.scrollTop=0;__scrollQA.render();
  const next=document.querySelector('#tbRpg .tb-v2'),max=next.scrollHeight-next.clientHeight;
  const target=Math.min(max,120);if(target<24)throw Error('map does not provide a scrollable viewport: '+max);
  next.scrollTop=target;
  const receipt={requested:target,actual:next.scrollTop,sameHost:next===before,max};window.__scrollReceipt=null;
  requestAnimationFrame(()=>requestAnimationFrame(()=>requestAnimationFrame(()=>{window.__scrollReceipt={actual:document.querySelector('#tbRpg .tb-v2').scrollTop};})));
  return receipt;
 });
 assert.ok(requested.actual>=24,JSON.stringify(requested));await page.waitForFunction(()=>window.__scrollReceipt!==null,null,{timeout:25000,polling:100});
 const settled=await page.evaluate(()=>window.__scrollReceipt);assert.ok(Math.abs(settled.actual-requested.actual)<=2,JSON.stringify({requested,settled}));
 console.log('NATIVE_SCROLL_AUTHORITY_PASS',JSON.stringify({requested,settled}));
}});
