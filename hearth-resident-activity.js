(function(root){
"use strict";
const preference={
  0:{assassin:[5],destroyer:[5],dragonkin:[5],duelist:[5],shaman:[5,1],elemental:[1,5],bishop:[1,5]},
  1:{"*":[6,5]},
  2:{bishop:[1,5],elemental:[1,5]},
  3:{assassin:[5],destroyer:[5],dragonkin:[5]},
  4:{duelist:[1,5],shaman:[1,5]}
};
function hash(value){let n=2166136261;for(const c of String(value)){n=Math.imul(n^c.charCodeAt(0),16777619);}return n>>>0;}
function assign({heroes=[],people=[],items=[],room,slot=0,activeId,activities=[]}={}){
 const result=Object.create(null),used=new Set();
 const fixtures=items.filter(a=>Array.isArray(a)&&Number.isInteger(a[0])&&a[0]>=0&&a[0]<100&&a[1]===room);
 const order=heroes.filter(h=>h&&typeof h.id==='string').slice().sort((a,b)=>a.id.localeCompare(b.id));
 const taskOf=h=>people.find(p=>p?.id===h.id)?.task??-1;
 const match=(task,free)=>fixtures.filter(a=>activities[task]?.includes(a[0]%20)&&(!free||!used.has(a[0])));
 for(const h of order){
  const task=taskOf(h);
  if(!Number.isInteger(task)||task<0)continue;
  const found=match(task,true)[0]||match(task,false)[0];
  if(found){used.add(found[0]);result[h.id]={task,fixtureId:found[0],source:'manual'};}
 }
 order.sort((a,b)=>hash(a.id+'|'+slot)-hash(b.id+'|'+slot)||a.id.localeCompare(b.id));
 for(const h of order){
  if(h.id===activeId||h.gender==='female'||taskOf(h)!==-1)continue;
  const tasks=preference[room]?.[h.classId]||preference[room]?.['*']||[];
  // A real matching fixture is required; only genuine shipped reading/sitting/sleeping sheets are used.
  for(const task of tasks){
   const choices=match(task,true).sort((a,b)=>hash(h.id+'|'+slot+'|'+a[0])-hash(h.id+'|'+slot+'|'+b[0]));
   if(!choices.length)continue;
   const fixture=choices[0];used.add(fixture[0]);result[h.id]={task,fixtureId:fixture[0],source:'auto'};break;
  }
 }
 return result;
}
const api=Object.freeze({assign});
if(typeof module==='object'&&module.exports)module.exports=api;else root.TBHearthResidentActivity=api;
})(globalThis);
