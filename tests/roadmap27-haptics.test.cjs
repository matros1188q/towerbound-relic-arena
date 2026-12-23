'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),path=require('node:path');
const repo=process.env.TOWERBOUND_REPO||process.cwd(),create=require(path.join(repo,'towerbound-haptics.js'));
const trusted={isTrusted:true},synthetic={isTrusted:false};
function fixture({support=true,result=true,optIn=true,activation=true,qa=false}={}){
 let time=0,calls=[],prefs={haptics_enabled:optIn,sound_enabled:false,volume_master:0},listeners={};
 const doc={hidden:false,visibilityState:'visible',addEventListener(k,f){(listeners[k]??=[]).push(f);}};
 const nav={userActivation:{hasBeenActive:activation}};if(support)nav.vibrate=(p)=>{calls.push(p);if(result==='throw')throw Error('not supported');return result};
 const h=create({navigator:nav,document:doc,now:()=>time,preferences:()=>prefs,testMode:()=>qa});
 return{h,doc,prefs,nav,calls,fire:(type,event)=>listeners[type]?.forEach(f=>f(event)),tick:dt=>time+=dt};
}
test('unsupported/iPhone-style, default opt-out, muted sound independent; no synthetic pulses',()=>{
 let f=fixture({support:false});assert.equal(f.h.supported(),false);assert.equal(f.h.emit('receipt',{ticket:f.h.ticket(trusted)}),false);assert.deepEqual(f.calls,[]);
 f=fixture({optIn:false});f.fire('click',trusted);assert.equal(f.h.emit('hit'),false);assert.deepEqual(f.calls,[]);
 f.prefs.haptics_enabled=true;assert.equal(f.h.ticket(synthetic),null);assert.equal(f.h.emit('card',{ticket:f.h.ticket(synthetic)}),false);assert.equal(f.h.emit('receipt',{ticket:f.h.ticket(trusted)}),true);assert.deepEqual(f.calls,[[18,24,24]]);
});
test('accepted card requests single bounded pulse; duplicate, rapid burst, expired and automatic do not pulse',()=>{
 const f=fixture();f.fire('pointerup',trusted);assert.deepEqual(f.calls,[],'generic tap is silent');
 const t=f.h.ticket(trusted);assert.equal(f.h.emit('card',{ticket:t}),true);assert.equal(f.h.emit('card',{ticket:t}),false);assert.equal(f.h.emit('card',{ticket:f.h.ticket(trusted)}),false);f.tick(181);assert.equal(f.h.emit('card',{ticket:f.h.ticket(trusted),automatic:true}),false);const late=f.h.ticket(trusted);f.tick(1601);assert.equal(f.h.emit('card',{ticket:late}),false);assert.deepEqual(f.calls,[[12]]);
});
test('actual damage/loot require recent genuine interaction, globally limited and no hidden/QA/activation bypass',()=>{
 let f=fixture();f.fire('click',synthetic);assert.equal(f.h.emit('hit'),false);f.fire('keydown',trusted);assert.equal(f.h.emit('hit'),true);assert.equal(f.h.emit('loot'),false);f.tick(181);assert.equal(f.h.emit('loot'),true);assert.deepEqual(f.calls,[[22],[25,30,45]]);f.tick(15100);assert.equal(f.h.emit('hit'),false);f.fire('pointerup',trusted);f.doc.hidden=true;assert.equal(f.h.emit('hit'),false);
 f=fixture({qa:true});assert.equal(f.h.emit('card',{ticket:f.h.ticket(trusted)}),false);
 f=fixture({activation:false});assert.equal(f.h.emit('receipt',{ticket:f.h.ticket(trusted)}),false);
});
test('disable/visibility cancels only active own vibration; false or throwing implementation is safe and not retried',()=>{
 let f=fixture();f.h.emit('receipt',{ticket:f.h.ticket(trusted)});f.doc.hidden=true;f.fire('visibilitychange',{});assert.deepEqual(f.calls,[[18,24,24],0]);assert.equal(f.h.cancel(),false);
 for(const result of [false,'throw']){f=fixture({result});assert.equal(f.h.emit('receipt',{ticket:f.h.ticket(trusted)}),false);assert.equal(f.h.emit('receipt',{ticket:f.h.ticket(trusted)}),false);assert.equal(f.calls.length,1);}
});
test('integrated source only accepted receipt/HP/card/actual loot; all direct old vibrates removed',()=>{
 const ui=fs.readFileSync(path.join(repo,'rpg-rework-ui.js'),'utf8');
 for(const f of ['rpg-rework-ui.js','index.html','lira-companion.js','towerbound-polish.js'])assert.doesNotMatch(fs.readFileSync(path.join(repo,f),'utf8'),/navigator\.vibrate/);
 const play=ui.slice(ui.indexOf('function playCard(cardIndex){'),ui.indexOf('function resolveCardPlay(cardIndex){'));assert.ok(play.indexOf('resolveCardPlay(cardIndex);')<play.indexOf('tactileFeedback("card"'));assert.match(play,/cardsPlayedThisTurn\)\|\|0\)>hapticBefore/);
 assert.match(ui,/before>after&&battle\?\.actor\?\.type==="enemy"&&window\.TowerboundHaptics\)tactileFeedback\("hit"\)/);
 assert.match(ui,/last=engine\.finishEnemy[\s\S]*?last\?\.loot\?\.some[\s\S]*?tactileFeedback\("loot"\)/);
 assert.match(ui,/if\(gift&&window\.TowerboundHaptics\)tactileFeedback\("receipt"/);
 assert.match(ui,/prefs\.haptics_enabled===true&&supported/);
 assert.match(ui,/Не поддерживается этим браузером \(в том числе Safari на iPhone\)/);
});
