'use strict';
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict'),test=require('node:test');
const root=process.env.TB_TEST_ROOT||path.resolve(__dirname,'..'),D=require(path.join(root,'run-deck-systems.js')),source=fs.readFileSync(process.env.TB_TEST_UI||path.join(root,'rpg-rework-ui.js'),'utf8');
const start=source.indexOf('overlay.addEventListener("click",event=>{const b=event.target.closest("[data-run-mutation]")'),end=source.indexOf('   });',start);
assert(start>=0&&end>start,'actual mutation control handler');
const code=source.slice(start,end)+'});';
function fixture({settle=true}={}){
 const c={id:'isolated'},restNode={id:'rest-fixture',status:'current'},entry={card:{id:'strike',name:'Удар',type:'attack',cost:1,effects:{damage:6},description:'Удар'}},calls=[];
 let callback,owner=c;const overlay={isConnected:true,addEventListener:(type,fn)=>{assert.equal(type,'click');callback=fn}};
 const ctx={c,entry,restNode,overlay,D,live:()=>owner,pendingRestNode:()=>restNode.status==='current'?restNode:null,collectDeckCards:()=>[entry],campCardUpgrade:()=>({effects:{damage:9},description:'Удар +'}),finishRestNode:()=>{calls.push('settle');if(settle)restNode.status='cleared';},captureRewardVisual:()=>({x:100,y:100}),window:{TowerboundCardGallery210:{upgraded:id=>calls.push('gallery:'+id)}},playSfx:name=>calls.push('sfx:'+name),rewardVisual:(name,receipt)=>calls.push(name+':'+receipt.x)};
 vm.runInNewContext(code,ctx);
 const click=choice=>callback({target:{closest:()=>({dataset:{runMutation:choice}})}});
 return {click,c,entry,restNode,calls,changeOwner:()=>{owner={id:'other'}}};
}
test('real accepted mutation clears one rest and restores existing gallery/sound/forge receipt exactly once',()=>{const f=fixture();f.click('bad');assert.deepEqual(f.calls,[]);assert.equal(f.entry.card.isUpgraded,undefined);f.click('power');assert.equal(f.entry.card.mutation.choice,'power');assert.equal(f.entry.card.effects.damage,9);assert.equal(f.restNode.status,'cleared');assert.deepEqual(f.calls,['settle','gallery:rest-fixture','sfx:enhance','forge-card:100']);f.click('guard');assert.deepEqual(f.calls,['settle','gallery:rest-fixture','sfx:enhance','forge-card:100']);});
test('stale hero and uncommitted room never emit successful forge receipt',()=>{const stale=fixture();stale.changeOwner();stale.click('power');assert.deepEqual(stale.calls,[]);assert.equal(stale.entry.card.isUpgraded,undefined);const missing=fixture({settle:false});missing.click('power');assert.deepEqual(missing.calls,['settle']);});
