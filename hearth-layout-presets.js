(function(){
"use strict";
const FIELD="layoutPresets",VERSION=1,COUNT=3,MAX_ITEMS=45;
const isInt=(v,min,max)=>Number.isInteger(v)&&v>=min&&v<=max;
const label=value=>typeof value==="string"?value.trim().normalize("NFC"):"";
const validLabel=value=>value.length>0&&value.length<=24&&!/[\x00-\x1f\x7f]/.test(value);
const rowsEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function rows(value){
 if(!Array.isArray(value)||value.length>MAX_ITEMS)return null;
 const seen=new Set(),out=[];
 for(const a of value){
  if(!Array.isArray(a)||(a.length!==4&&a.length!==5)||!isInt(a[0],0,159)||seen.has(a[0])||
    !isInt(a[1],0,4)||!isInt(a[2],0,100)||!isInt(a[3],0,100)||(a.length===5&&a[4]!==1))return null;
  seen.add(a[0]);out.push(a.slice());
 }
 return out;
}
function rawSlots(state){
 const raw=state?.account?.hearth1?.[FIELD];
 if(raw===undefined)return {ok:true,slots:Array(COUNT).fill(null)};
 if(!raw||raw.version!==VERSION||!Array.isArray(raw.slots)||raw.slots.length>COUNT)return {ok:false,slots:Array(COUNT).fill(null)};
 return {ok:true,slots:Array.from({length:COUNT},(_,i)=>raw.slots[i]??null)};
}
function readSlot(raw,i){
 if(raw===null)return {index:i,kind:"empty",token:"empty"};
 const name=label(raw?.name),items=rows(raw?.items);
 if(!raw||!validLabel(name)||!items)return {index:i,kind:"invalid",token:"invalid"};
 return {index:i,kind:"saved",name,items,token:JSON.stringify([name,items])};
}
function read(state){
 const data=rawSlots(state);
 return {writable:data.ok,slots:data.slots.map(readSlot)};
}
function fail(reason,ids){return {ok:false,reason,...(ids?.length?{ids}:{} )}}
function capture(state,index,name,modelFn,expected,replace=false){
 const data=rawSlots(state),clean=label(name);
 if(!data.ok)return fail("UNSUPPORTED");
 if(!isInt(index,0,COUNT-1)||!validLabel(clean))return fail("INVALID_NAME");
 const prior=readSlot(data.slots[index],index);
 if(prior.token!==expected)return fail("STALE");
 if(prior.kind!=="empty"&&!replace)return fail("CONFIRM_REPLACE");
 let items;
 try{items=rows(modelFn(state).items)}catch{return fail("INVALID_LAYOUT")}
 if(!items)return fail("INVALID_LAYOUT");
 const slots=data.slots.slice();slots[index]={name:clean,items};
 return {ok:true,value:{version:VERSION,slots},index};
}
function remove(state,index,expected,confirmed=false){
 const data=rawSlots(state);
 if(!data.ok)return fail("UNSUPPORTED");
 if(!isInt(index,0,COUNT-1)||!confirmed)return fail("CONFIRM_DELETE");
 const prior=readSlot(data.slots[index],index);
 if(prior.token!==expected||prior.kind==="empty")return fail("STALE");
 const slots=data.slots.slice();slots[index]=null;
 return {ok:true,value:{version:VERSION,slots},index};
}
function preview(state,index,modelFn){
 const data=rawSlots(state);
 if(!data.ok)return fail("UNSUPPORTED");
 if(!isInt(index,0,COUNT-1))return fail("INVALID_SLOT");
 const selected=readSlot(data.slots[index],index);
 if(selected.kind!=="saved")return fail(selected.kind==="empty"?"EMPTY":"INVALID_LAYOUT");
 let current,proposed;
 try{
  current=modelFn(state);
  if(!current||!isInt(current.rank,0,4)||!Array.isArray(current.items)||typeof current.unlocked!=="function")return fail("INVALID_LAYOUT");
  const permitted=rows(current.items);
  if(!permitted)return fail("INVALID_LAYOUT");
  const oldById=new Map(permitted.map(a=>[a[0],a])),newById=new Map(selected.items.map(a=>[a[0],a]));
  // A floor reset may leave historical ordinary furniture legitimately placed.
  // Never silently remove, move or re-grant an item that is not unlocked now.
  const protectedIds=permitted.filter(a=>!current.unlocked(a[0])&&!rowsEqual(newById.get(a[0]),a)).map(a=>a[0]);
  if(protectedIds.length)return fail("LEGACY_PROTECTED",protectedIds);
  const locked=selected.items.filter(a=>!current.unlocked(a[0])&&!rowsEqual(oldById.get(a[0]),a)).map(a=>a[0]);
  if(locked.length)return fail("LOCKED_ITEMS",locked);
  const old=state.account.hearth1,record=old&&typeof old==="object"&&!Array.isArray(old)?old:{};
  const trial={...state,account:{...state.account,hearth1:{...record,rank:current.rank,items:selected.items.map(a=>a.slice())}}};
  proposed=modelFn(trial);
  if(!rowsEqual(proposed.items,selected.items)||proposed.rank<current.rank)return fail("CAPACITY");
  const changes=permitted.filter(a=>!rowsEqual(newById.get(a[0]),a)).length+
    selected.items.filter(a=>!oldById.has(a[0])).length;
  return {ok:true,index,name:selected.name,items:selected.items.map(a=>a.slice()),
    same:rowsEqual(permitted,selected.items),changes,
    current:{rank:current.rank,score:current.score,count:permitted.length,rooms:Array.from({length:current.rank+1},(_,r)=>permitted.filter(a=>a[1]===r).length)},
    proposed:{rank:proposed.rank,score:proposed.score,count:selected.items.length,rooms:Array.from({length:proposed.rank+1},(_,r)=>selected.items.filter(a=>a[1]===r).length)},
    token:JSON.stringify([selected.token,current.rank,current.floor,permitted])};
 }catch{return fail("INVALID_LAYOUT")}
}
function apply(state,index,modelFn,expected){
 const result=preview(state,index,modelFn);
 if(!result.ok)return result;
 if(result.token!==expected)return fail("STALE");
 if(result.same)return fail("UNCHANGED");
 return result;
}
globalThis.TBHearthLayouts=Object.freeze({COUNT,FIELD,read,capture,remove,preview,apply});
})();
