const assert=require("node:assert/strict");
require("../world-events.js");
const t=global.TowerEvents,a={},weeks=["2026-12-21","2026-12-28","2027-01-04"];
assert.equal(new Set(weeks.map(w=>t.vault(w).key)).size,3);
let saves=0;
for(const week of weeks)for(let i=0;i<2;i++)t.unlock(a,t.vault(week).key,()=>saves++);
assert.equal(saves,3);
assert.match(t.markup(a,weeks[1]),/world-vault/);
const d={showModal(){this.open=true},close(){this.open=false}};
global.document={createElement:()=>d,body:{appendChild(){}}};
global.TowerboundRework={state:{account:a,activeCharacterId:"hero"}};
global.TowerboundUtils={escapeHTML:x=>x};
let hp=3000;
global.TowerboundCloud={session:{user:{id:"test"}},savesReady:true,client:{rpc:async(name,p)=>{
 assert.equal(name,"tb_world_siege");assert.equal(p.p_hero,"hero");
 return {data:{hp,week:weeks[0],ready:0,leaders:[],mine:3000-hp,prize:hp<2800}};
}}};
(async()=>{
 for(const [n,title] of [[3000,"ФАЗА 1"],[2000,"ФАЗА 2"],[1000,"ФАЗА 3"],[0,"ПОВЕРЖЕН"]]){
  hp=n;await t.siege("hero",a,()=>saves++);assert(d.innerHTML.includes(title));
 }
 assert(a.eventLooks.eclipse);assert.equal(saves,4);
 console.log("PASS weekly rotation, skins, boss phases");
})();
