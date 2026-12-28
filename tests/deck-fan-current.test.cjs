'use strict';
const assert=require('node:assert/strict'),test=require('node:test'),fs=require('node:fs'),vm=require('node:vm');
const source=fs.readFileSync(process.env.TB_DECK_VISUAL||require('node:path').join(__dirname,'..','visual210-progression.js'),'utf8');
function fixture(){let frame=[],timers=[],handlers={},active=false;
 const element=()=>({dataset:{},children:[],classes:new Set(),classList:{add(x){this.owner.classes.add(x)},remove(x){this.owner.classes.delete(x)},contains(x){return this.owner.classes.has(x)}},append(x){x.parent=this;this.children.push(x)},remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)},setAttribute(){},querySelector(s){return this.children.find(x=>s==='.tb210-deck-fan'&&x.className==='tb210-deck-fan')||null},querySelectorAll:()=>[]});
 const make=()=>{const x=element();x.classList.owner=x;return x};const head=make(),button=make(),app=make(),body=make();button.dataset={deckEquip:'B',deckOwner:'hero-a'};button.closest=()=>head;button.disabled=false;
 const hero={id:'hero-a',cardDecks:{equippedSnapshot:{id:'A'}}},game={state:{activeCharacterId:'hero-a',characters:[hero]}};app.querySelector=s=>s==='.tb-dkx-equipped.is-equipped[data-deck-equip]'&&active?button:null;
 const document={body,querySelector:s=>s==='#tbRpg'?app:null,createElement:()=>make(),addEventListener:(k,fn)=>handlers[k]=fn};const window={TowerboundRework:game};class Observer{observe(){}disconnect(){}};
 vm.runInNewContext(source,{window,document,MutationObserver:Observer,requestAnimationFrame:fn=>frame.push(fn),setTimeout:fn=>timers.push(fn),Date});
 const flush=()=>{let n=6;while(frame.length&&n--)frame.splice(0).forEach(fn=>fn())},click=()=>{handlers.click({target:{closest:()=>button}});flush()};flush();
 return{head,hero,game,click,flush,timers,setActive:()=>{active=true},receipt(){return head.querySelector('.tb210-deck-fan')}};
}
test('current header fan requires actual equipped owner receipt and expires without changing layout state',()=>{const f=fixture();f.click();assert.equal(f.receipt(),null);f.setActive();f.click();assert.equal(f.receipt(),null,'selected but not actually applied');f.hero.cardDecks.equippedSnapshot.id='B';f.click();const fan=f.receipt();assert.ok(fan);assert.equal(fan.dataset.tb210DeckId,'B');assert.equal(fan.dataset.tb210DeckReceipt,'');assert.equal(fan.children.length,4);f.click();assert.equal(f.head.children.length,1);f.timers.forEach(fn=>fn());assert.equal(f.receipt(),null);assert.equal(f.head.classes.has('tb210-has-deck-receipt'),false);});
test('declined or stale hero event never paints a fan on another owner',()=>{const f=fixture();f.click();f.setActive();f.hero.cardDecks.equippedSnapshot.id='B';f.game.state.activeCharacterId='hero-b';f.click();assert.equal(f.receipt(),null);});
