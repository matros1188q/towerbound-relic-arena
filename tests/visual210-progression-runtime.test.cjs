'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..');
const js=fs.readFileSync(path.join(root,'visual210-progression.js'),'utf8'),css=fs.readFileSync(path.join(root,'visual210-progression.css'),'utf8');
function setup(){
 let raf=[],listeners={},observers=[];const classes=(...list)=>({contains:x=>list.includes(x)});
 const el=(cls='')=>({className:cls,dataset:{},children:[],disabled:false,classList:classes(...cls.split(' ')),attrs:{},setAttribute(k,v){this.attrs[k]=v},append(...n){this.children.push(...n)},querySelector(){return null},querySelectorAll(){return []}});
 const app=el(),modal=el(),rank={textContent:'0/1'},node=el('tb-tn'),talentBtn=el(),deckBtn=el(),deck=el('tb-dk-deck is-active is-equipped'),loadout=el('tb-dk-loadout is-equipped'),entry=el('tbp-lira-diary-entry is-next'),title={textContent:'Голос за спиной'},diaryBtn=el();
 node.dataset.treeSelect='assassin.heart';node.querySelector=s=>s==='.tb-tn-rank'?rank:null;
 talentBtn.dataset.treeNode=node.dataset.treeSelect;deckBtn.dataset.deckEquip='deck-a';deck.dataset.deckPick='deck-a';diaryBtn.dataset.tbp='read-lira-diary:first_whisper';
 diaryBtn.closest=()=>entry;entry.querySelector=s=>s==='.tbp-lira-diary-title>b'?title:null;
 loadout.querySelector=s=>s==='.tb210-deck-fan'?loadout.children.find(n=>n.className==='tb210-deck-fan')||null:null;
 let equipped=false;app.querySelector=s=>s==='.tb-dk-loadout.is-equipped'&&equipped?loadout:s==='.tb-dk-deck.is-active.is-equipped[data-deck-pick]'&&equipped?deck:null;
 app.querySelectorAll=s=>s==='.tb-tn[data-tree-select]'?[node]:[];modal.querySelectorAll=s=>s==='.tbp-lira-diary-entry'?[entry]:[];
 const game=Object.freeze({state:Object.freeze({activeCharacterId:'hero-1'}),save(){throw Error('forbidden write')}});
 const document={body:el(),querySelector:s=>s==='#tbRpg'?app:s==='#tbProgressionOverlay'?modal:null,addEventListener:(k,fn)=>{listeners[k]=fn},createElement:()=>el()};
 const window={TowerboundRework:game};
 class Observer{constructor(cb){this.cb=cb;observers.push(this)}observe(){}disconnect(){}}
 vm.runInNewContext(js,{window,document,MutationObserver:Observer,requestAnimationFrame:f=>raf.push(f),Date,Set,String,Number});
 const flush=()=>{let lim=5;while(raf.length&&lim--)raf.splice(0).forEach(f=>f());};
 const click=b=>listeners.click({target:{closest:()=>b}});
 flush();
 return {node,rank,entry,loadout,talentBtn,deckBtn,diaryBtn,click,flush,equip:()=>{equipped=true},read:()=>{entry.classList=classes('tbp-lira-diary-entry','is-read')},game,observers};
}
test('receipt visual only after native rank increases; declined activation no flash',()=>{
 const f=setup();f.click(f.talentBtn);f.flush();assert.equal(f.node.dataset.tb210TalentReceipt,undefined);
 f.click(f.talentBtn);f.rank.textContent='1/1';f.flush();assert.equal(f.node.dataset.tb210TalentReceipt,'1');
});
test('fan exists only after actual renderer confirms equipped selected deck, no fake receipt, no duplicate',()=>{
 const f=setup();f.click(f.deckBtn);f.flush();assert.equal(f.loadout.children.length,0);
 f.click(f.deckBtn);f.equip();f.flush();assert.equal(f.loadout.children.length,1);const fan=f.loadout.children[0];assert.equal(fan.dataset.tb210DeckReceipt,'');assert.equal(fan.dataset.tb210DeckId,'deck-a');assert.equal(fan.children.length,4);assert.equal(fan.attrs['aria-hidden'],'true');
 f.click(f.deckBtn);f.flush();assert.equal(f.loadout.children.length,1);
});
test('archive marks actual unread entry and only accepted read, visual state does not touch game',()=>{
 const f=setup();assert.equal(f.entry.attrs['data-tb210-new-archive'],'unread');const before=JSON.stringify(f.game.state);f.click(f.diaryBtn);f.flush();assert.equal(f.entry.attrs['data-tb210-new-archive'],'unread');f.click(f.diaryBtn);f.read();f.flush();assert.equal(f.entry.attrs['data-tb210-new-archive'],'read');assert.equal(JSON.stringify(f.game.state),before);
});
test('all real branch/achievement IDs have unique atlas coordinates and original referenced assets exist',()=>{
 const source=process.env.TB_BASE||root,classes=JSON.parse(fs.readFileSync(path.join(source,'configs/balance/classes.json'))).classes,ach=JSON.parse(fs.readFileSync(path.join(source,'configs/balance/achievements.json'))).achievements;
 const branchPos=Object.values(classes).flatMap(c=>c.branches).map(b=>{const escaped=b.id.replace(/[.*+?^$()|[\]\\]/g,'\\$&');const m=css.match(new RegExp('data-tree-branch="'+escaped+'"\\]\\{--tb210-sigil-x:([^;]+);--tb210-sigil-y:([^;]+);'));assert.ok(m,b.id);return m[1]+m[2];});
 const medalPos=ach.map(a=>{const m=css.match(new RegExp('data-achievement-id="'+a.id+'"\\]\\{--tb210-medal-x:([^;]+);--tb210-medal-y:([^;]+);'));assert.ok(m,a.id);return m[1]+m[2];});
 assert.equal(branchPos.length,21);assert.equal(new Set(branchPos).size,21);assert.equal(medalPos.length,33);assert.equal(new Set(medalPos).size,33);
 const urls=[...css.matchAll(/url\('\.\/([^']+)'\)/g)].map(m=>m[1]);for(const url of urls)assert.ok(fs.statSync(path.join(root,url)).size>0,url);
});
