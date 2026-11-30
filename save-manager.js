/* Towerbound SaveManager — the single local source of truth for character progress. */
(()=>{'use strict';
 if(window.SaveManager)return;
 const KEY='tb-rpg-v2';
 const LEGACY_FIXED=['towerbound-save-v1','tb-rpg-v1'];
 const LEGACY_PREFIX='towerbound-profile-save-';
 const parse=raw=>{if(typeof raw!=='string'||!raw)return null;try{return JSON.parse(raw)}catch(error){console.warn('[Towerbound SaveManager] invalid JSON in legacy save',error);return null}};
 const isGameState=value=>!!value&&typeof value==='object'&&!Array.isArray(value)&&Array.isArray(value.characters);
 function extractGameState(value){
  if(isGameState(value))return value;
  if(!value||typeof value!=='object'||Array.isArray(value))return null;
  for(const key of ['state','gameState','game','save','profile','data']){
   const nested=value[key];
   if(isGameState(nested))return nested;
   if(nested&&typeof nested==='object'){
    const result=extractGameState(nested);
    if(result)return result;
   }
  }
  return null;
 }
 function storageKeys(){
  const active=(()=>{try{return localStorage.getItem('towerbound-active-profile-v1')||'default'}catch(_){return'default'}})();
  const keys=[LEGACY_PREFIX+active,...LEGACY_FIXED];
  try{
   for(let index=0;index<localStorage.length;index++){
    const key=localStorage.key(index);
    if(key&&key.startsWith(LEGACY_PREFIX)&&!keys.includes(key))keys.push(key);
   }
  }catch(_){}
  return keys;
 }
 function migrateLegacy(){
  let primary=null;
  try{primary=localStorage.getItem(KEY)}catch(error){console.warn('[Towerbound SaveManager] cannot read primary save',error);return{migrated:false,state:null};}
  if(primary!==null)return{migrated:false,state:extractGameState(parse(primary))};
  for(const key of storageKeys()){
   let raw=null;
   try{raw=localStorage.getItem(key)}catch(_){}
   if(raw===null)continue;
   const candidate=extractGameState(parse(raw));
   // A blank legacy shell is not allowed to replace a real or new game state.
   if(!candidate||!candidate.characters.length)continue;
   try{
    localStorage.setItem(KEY,JSON.stringify(candidate));
    try{localStorage.removeItem(key)}catch(_){}
    window.dispatchEvent(new CustomEvent('towerbound-save-updated',{detail:{key:KEY,migratedFrom:key}}));
    console.info('[Towerbound SaveManager] migrated compatible legacy save from',key);
    return{migrated:true,source:key,state:candidate};
   }catch(error){
    console.error('[Towerbound SaveManager] legacy migration failed; source was preserved',error);
    return{migrated:false,source:key,state:null,error};
   }
  }
  return{migrated:false,state:null};
 }
 function read(){
  try{
   const raw=localStorage.getItem(KEY);
   if(raw!==null){
    const state=parse(raw);
    return isGameState(state)?state:null;
   }
  }catch(error){console.warn('[Towerbound SaveManager] primary save read failed',error);return null;}
  return migrateLegacy().state||null;
 }
 function write(state,options={}){
  if(!isGameState(state))throw new TypeError('SaveManager.write expects a Towerbound game state with a characters array');
  const serialized=JSON.stringify(state);
  if(typeof serialized!=='string')throw new Error('Towerbound save could not be serialized');
  localStorage.setItem(KEY,serialized);
  window.dispatchEvent(new CustomEvent('towerbound-save-updated',{detail:{key:KEY}}));
  if(options.queueCloud!==false)window.TowerboundCloud?.queueSave?.();
  if(options.publish!==false)window.TowerboundOnline?.queuePublish?.();
  return true;
 }
 function clear(options={}){
  localStorage.removeItem(KEY);
  if(options.includeLegacy){
   for(const key of storageKeys())try{localStorage.removeItem(key)}catch(_){}
   try{localStorage.removeItem('towerbound-active-profile-v1');localStorage.removeItem('towerbound-profiles-v1')}catch(_){}
  }
  window.dispatchEvent(new CustomEvent('towerbound-save-cleared',{detail:{key:KEY}}));
  return true;
 }
 window.SaveManager=Object.freeze({key:KEY,read,write,clear,migrateLegacy,isGameState});
})();