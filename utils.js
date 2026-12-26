(()=>{'use strict';
if(window.TowerboundUtils)return;
const HTML_ESCAPES=Object.freeze({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'});
const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,char=>HTML_ESCAPES[char]);
const clamp=(value,min,max)=>Math.max(min,Math.min(max,Number(value)||0));
window.TowerboundUtils=Object.freeze({escapeHTML,clamp});
const SAVE_KEY='tb-rpg-v2';
function loadSave(){
 try{const raw=localStorage.getItem(SAVE_KEY);if(!raw)return null;const state=JSON.parse(raw);return state&&Array.isArray(state.characters)?state:null;}
 catch(error){window.TowerboundErrorJournal?.record('LOCAL_READ_FAILED',{error});console.warn('[Towerbound] LOCAL_READ_FAILED');return null;}
}
let lastVerifiedSnapshot=null;
function saveState(state){
 try{if(!state||typeof state!=='object'||!Array.isArray(state.characters))throw new TypeError('Некорректное состояние RPG для сохранения');
 const raw=JSON.stringify(state);
 // Fast repeated UI renders should not churn durable storage. The actual
 // canonical value is still checked: cloud restore or another tab may change it.
 if(lastVerifiedSnapshot===raw&&localStorage.getItem(SAVE_KEY)===raw)return true;
 localStorage.setItem(SAVE_KEY,raw);
 if(localStorage.getItem(SAVE_KEY)!==raw)throw Error('Не удалось проверить сохранение после записи');
 lastVerifiedSnapshot=raw;return true;}catch(error){lastVerifiedSnapshot=null;window.TowerboundErrorJournal?.record('LOCAL_WRITE_FAILED',{error});throw error;}
}
function migrateLegacySaves(){
 try{
  if(localStorage.getItem(SAVE_KEY)!==null)return{migrated:false,reason:'canonical-exists'};
  const keys=['tb-rpg-v1','towerbound-save-v1','towerbound-profiles-v1',...Array.from({length:localStorage.length},(_,i)=>localStorage.key(i)).filter(key=>String(key).startsWith('towerbound-profile-save-'))];
  for(const key of keys){
   if(!key)continue;
   const raw=localStorage.getItem(key);if(!raw)continue;
   let candidate;try{candidate=JSON.parse(raw)}catch(_){continue}
   if(!candidate||!Array.isArray(candidate.characters))continue;
   localStorage.setItem(SAVE_KEY,JSON.stringify(candidate));
   return{migrated:true,source:key};
  }
 }catch(error){console.warn('[Towerbound] legacy save migration skipped; source data was preserved',error);}
 return{migrated:false,reason:'no-compatible-legacy-save'};
}
window.TowerboundSaveManager=Object.freeze({key:SAVE_KEY,load:loadSave,save:saveState,migrateLegacy:migrateLegacySaves});
migrateLegacySaves();

})();