'use strict';
// Actual renderer and delegated click handler in VM; real engine and disposable heroes.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const root=process.env.TB_ROOT||path.resolve(__dirname,'..'),source=fs.readFileSync(path.join(root,'rpg-rework-ui.js'),'utf8'),{createEngine}=require(path.join(root,'rpg-rework-v2.js')),config=require(path.join(root,'configs/balance/bundle.json')).configs;
const clone=x=>JSON.parse(JSON.stringify(x));
function section(a,b){const start=source.indexOf('function '+a+'('),end=source.indexOf('function '+b+'(',start+9);assert.ok(start>=0&&end>start,a);return source.slice(start,end);}
const sections=[section('showPendingBossRelicOffer','unlockedCardIds'),source.slice(source.indexOf('function handleOverlayClick('),source.indexOf(' document.addEventListener("click",handleOverlayClick)'))];
function fixture(state){
 const E=createEngine(clone(config),{state,now:()=>1730000000000,random:()=>.999999}),nodes=[],notifications=[],awards=[],saves=[];
 const make=(name)=>{const created=E.createCharacter(name,'assassin'),c=E.state.characters.find(x=>x.id===created.id);c.xp=Array.from({length:9},(_,i)=>E.requiredXp(i+1)).reduce((a,b)=>a+b,0);E.recalcLevel(c);E.chooseBranch(c.id,'poison',0);return c;};
 if(!state){make('Артур');make('Друг');}
 let active=0;
 const document={createElement:()=>({className:'',dataset:{},innerHTML:'',setAttribute(){},get isConnected(){return nodes.includes(this)},remove(){const i=nodes.indexOf(this);if(i>=0)nodes.splice(i,1)}}),querySelector:selector=>nodes.find(n=>selector==='.'+n.className)||null,body:{appendChild(n){nodes.push(n)}}};
 const live=()=>E.state.characters[active],context=vm.createContext({document,window:{},engine:E,root:{contains:()=>false},live,trainingSession:null,guildRaid:null,dailyBossSession:null,towerFloorSession:null,battle:null,screen:'map',esc:s=>String(s??''),relicIconHtml:()=>'',render(){},save(){saves.push(clone(E.state))},notify:x=>notifications.push(x),showRelicAcquiredScreen:r=>awards.push(r.id)});
 vm.runInContext(sections.join('\n'),context);
 const gate=(floor=10)=>{const c=live();c.run.stage=null;c.run.active=true;c.run.playerHp=E.maxHp(c);c.progress.highestEver=Math.max(c.progress.highestEver,floor-1);c.progress.currentStage=floor;E.beginStage(c.id,floor);E.setExpeditionEncounter(c.id,'boss',true,true);E.finishEnemy(c.id,{targetIndex:0});return E.getBossRelicOffer(c.id);};
 const modal=()=>document.querySelector('.tb-relic-reward-overlay'),open=()=>context.showPendingBossRelicOffer(live()),button=(key,val)=>{const m=modal();assert(m);return{dataset:{[key]:val},closest:()=>m};},click=b=>context.handleOverlayClick({preventDefault(){},target:{closest:()=>b}});
 return{E,context,live,gate,modal,open,button,click,saves,notifications,awards,switchHero:i=>{active=i}};
}
{
 const f=fixture(),o=f.gate();assert(f.open());const m=f.modal();assert.equal(m.dataset.rewardOffer,o.id);assert.match(m.innerHTML,/ГАРАНТИРОВАННЫЙ ВЫБОР · ЭТАЖ 10/);
 const saved=clone(f.E.state),fresh=fixture(saved);assert(fresh.open());assert.equal(fresh.modal().dataset.rewardOffer,o.id);assert.equal(fresh.modal().innerHTML,m.innerHTML);
 const before=fresh.live().relics.slice(),b=fresh.button('relicRewardPick',o.available[0]);fresh.click(b);fresh.click(b);assert.deepEqual(fresh.live().relics,[...before,o.available[0]]);assert.deepEqual(fresh.awards,[o.available[0]]);assert.equal(fresh.modal(),null);assert.equal(fresh.E.getBossRelicOffer(fresh.live().id),null);
 console.log('PASS actual UI persistent modal selection, repeat click, save');
}
{
 const f=fixture(),a=f.gate();f.open();const stale=f.button('relicRewardPick',a.available[0]);f.switchHero(1);const b=f.gate();const before=f.live().relics.slice();f.click(stale);assert.deepEqual(f.live().relics,before);f.open();assert.equal(f.modal().dataset.rewardOffer,b.id);f.click(stale);assert.deepEqual(f.live().relics,before);f.click(f.button('relicRewardPick',b.available[0]));assert.equal(f.live().relics.length,before.length+1);f.switchHero(0);assert.deepEqual(f.E.getBossRelicOffer(f.live().id),a);
 console.log('PASS stale connected/old detached UI cannot consume another hero offer');
}
{
 const f=fixture(),c=f.live();c.run.pendingRelicChoices=['assassin_bleed_relic'];assert(f.open());assert(f.saves.length===1);assert.match(f.modal().innerHTML,/не подходят текущей специализации/);f.click(f.button('relicRewardDismiss',''));assert.equal(c.run.pendingRelicChoices,null);assert.equal(f.modal(),null);assert.equal(c.relics.length,0);
 console.log('PASS legacy unavailable reward explicit dismiss without item or coin');
}
