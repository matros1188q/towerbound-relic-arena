'use strict';
// Test the actual scoped production listener body with a reduced DOM adapter.
// The companion native mobile fixture exercises real touchscreen hit targets.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const src=fs.readFileSync(path.join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const start=src.indexOf(' let shopTouch=null,shopTouchReceipt=null;'),end=src.indexOf(' window.addEventListener("towerbound-auth-change"',start);
assert(start>=0&&end>start,'shop touch receipt implementation present');
assert(src.includes('root.addEventListener("click",handleShopAction);'),'ordinary clicks share existing shop handler');
let hit,now=1000,modern=0,purchases=0,bridge=null,nav=0,selected='purchase',sounds=[];
const listeners={};
const doc={addEventListener:(type,fn)=>{(listeners[type]||=[]).push(fn)},elementFromPoint:()=>hit};
const overlay={contains:e=>e===button&&button.connected};
const button={tagName:'BUTTON',disabled:false,connected:true,get isConnected(){return this.connected},getAttribute:()=>null,closest(s){return s==='.tb-shop-overlay'?overlay:this},contains(t){return t===this},matches(s){return selected==='nav'?s.includes('data-shop-currency'):selected==='purchase'?s.includes('data-shop-buy'):false}};
const other={...button};
const ctx={document:doc,root:{contains:e=>e.connected,querySelector:()=>overlay},Math,Date:{now:()=>now},shopDiag:null,playSfx:cue=>sounds.push(cue),window:{TowerboundShopInputBridge:{bind:f=>bridge=f}},handleModernClick:()=>modern++,handleShopAction:()=>purchases++,handleShopNavigation:()=>nav++,openFamiliarChestFromUI:()=>{throw new Error('unexpected familiar action')}};
vm.createContext(ctx);vm.runInContext(src.slice(start,end),ctx);
const fire=(type,opts={})=>{const e={target:button,isTrusted:true,pointerType:'touch',pointerId:1,isPrimary:true,clientX:50,clientY:100,cancelable:true,preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){this.stopped=true},...opts};hit=opts.hit??e.target;for(const f of listeners[type]||[])f(e);return e;};
const reset=()=>{modern=0;purchases=0;sounds=[];now+=1000;button.disabled=false;button.connected=true;};
const startTap=()=>fire('pointerdown');
const assertNo=()=>{assert.deepEqual([modern,purchases],[0,0]);assert.deepEqual(sounds,[]);};
reset();startTap();fire('pointerup');assert.deepEqual([modern,purchases],[1,1],'trusted release routes both existing handlers');assert.deepEqual(sounds,['click'],'one click sound per trusted release');
const duplicate=fire('click');assert(duplicate.defaultPrevented&&duplicate.stopped,'touch compatibility click suppressed');assert.deepEqual([modern,purchases],[1,1]);assert.deepEqual(sounds,['click'],'duplicate compatibility click is silent');
reset();startTap();fire('pointermove',{clientX:64});fire('pointerup');assertNo();
reset();startTap();fire('pointercancel');fire('pointerup');assertNo();
reset();fire('pointerdown',{isTrusted:false});fire('pointerup');assertNo();
reset();startTap();fire('pointerup',{isTrusted:false});assertNo();
reset();startTap();fire('pointerup',{hit:other});assertNo();
reset();startTap();button.connected=false;fire('pointerup');assertNo();
reset();button.disabled=true;startTap();fire('pointerup');assertNo();
reset();fire('pointerdown',{pointerType:'mouse'});fire('pointerup',{pointerType:'mouse'});assertNo();assert(!fire('click').stopped,'mouse click still reaches ordinary listener');
reset();startTap();fire('pointerup');fire('pointerdown',{pointerType:'mouse'});assert(!fire('click').stopped,'a later physical input clears old receipt');
reset();startTap();fire('pointerup');now+=701;assert(!fire('click').stopped,'late clicks not intercepted');
if(bridge){
 const action=(opts={},recent=true,invalid=false)=>{const e={target:button,isTrusted:true,detail:1,clientX:50,clientY:100,preventDefault(){this.defaultPrevented=true},stopImmediatePropagation(){this.stopped=true},...opts};hit=opts.hit??e.target;bridge(e,recent,invalid);return e;};
 reset();selected='purchase';let e=action();assert(e.stopped&&e.defaultPrevented);assert.equal(purchases,1,'trusted early click invokes purchase path once');assert.deepEqual(sounds,['click']);
 reset();startTap();fire('pointerup');e=action();assert(e.stopped&&e.defaultPrevented);assert.equal(purchases,1,'duplicate pointer compatibility click cannot enter purchase again');assert.deepEqual(sounds,['click']);
 reset();action({isTrusted:false});assertNo();
 reset();action({},true,true);assertNo();
 reset();button.disabled=true;action();assertNo();button.disabled=false;
 reset();button.connected=false;action();assertNo();button.connected=true;
 reset();action({hit:other});assertNo();
 reset();action({detail:0},false);assertNo();
 reset();selected='nav';action();assert.equal(nav,1);assert.deepEqual([modern,purchases],[0,0]);assert.deepEqual(sounds,['click']);
 console.log('PASS early bridge trusted click, duplicate, canceled gesture, disabled, stale, synthetic, hit-test and keyboard isolation');
}
console.log('PASS trusted shop release routes existing actions exactly once; compatibility click, scroll, cancel, synthetic/stale/disabled/mouse input guarded');

// A rendering error after a currency switch must leave the visible shop and internal selection in sync.
{
 const a=src.indexOf(' function shopRenderErrorCode('),b=src.indexOf(' async function handleModernClick',a);assert(a>=0&&b>a);
 const el={outerHTML:'silver'},notes=[];let fail=true;
 const state={shopOverlayCurrency:'silver',shopFilter:'xp',root:{querySelector:()=>el},live:()=>true,shopDiag:null,notify:s=>notes.push(s),shopOverlayMarkup:()=>{if(fail)throw new TypeError('Invalid familiar collection owned');return 'diamond';}};
 vm.createContext(state);vm.runInContext(src.slice(a,b),state);
 const card={dataset:{shopCurrency:'diamond'}};
 assert.equal(state.handleShopNavigation(card,false),true);assert.equal(state.shopOverlayCurrency,'silver');assert.equal(state.shopFilter,'xp');assert.equal(el.outerHTML,'silver');assert.equal(notes.length,1);
 fail=false;assert.equal(state.handleShopNavigation(card,false),true);assert.equal(state.shopOverlayCurrency,'diamond');assert.equal(state.shopFilter,'all');assert.equal(el.outerHTML,'diamond');
 console.log('PASS failed VIP render restores previous currency/filter; next valid selection succeeds');
}
