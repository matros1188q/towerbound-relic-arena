/* Lira’s event repertoire: original, exact recorded lines, presentation only. */
(function(w,f){const a=f(w);if(typeof module==="object"&&module.exports)module.exports=a;else w.TowerboundLiraGameplayVoice=a;})(typeof window!=="undefined"?window:globalThis,function(w){
"use strict";
const slots=["weapon","chest","head","boots","hands","amulet","offhand","ring","belt"];
const branchClass={bleed:"assassin",poison:"assassin",execution:"assassin",exorcism:"bishop",healing:"bishop",buffs:"bishop",fire_dragon:"dragonkin",ice_dragon:"dragonkin",black_dragon:"dragonkin",fists:"destroyer",greatsword:"destroyer",wand_shield:"destroyer",darkness:"elemental",water:"elemental",earth:"elemental",dual_swords:"duelist",sword_shield:"duelist",rapier:"duelist",spirits:"shaman",dark_gods:"shaman",nature:"shaman"};
const clean=x=>String(x||"").toLowerCase().trim();
const legendary=item=>!!item&&(item.type==="equipment"||!!item.stats)&&["легендарная","легендарный","legendary"].includes(clean(item.rarity||item.rarityKey));
function equipmentKind(item,hero){
 if(!legendary(item))return null;
 const slot=Number.isInteger(item.slot)?slots[item.slot]:clean(item.slot);
 const text=clean([item.name,item.title,item.itemId,item.uniqueId].filter(Boolean).join(" "));
 const branch=clean(item.branchId??item.branch??(item.classId?"":hero?.branch)),rawClass=clean(item.classId||branchClass[branch]||hero?.classId),classId=({mage:"elemental",draconid:"dragonkin"})[rawClass]||rawClass,weapon=clean(item.weaponType),offhand=clean(item.offhandType);
 if(["chest","armor"].includes(slot))return (/мантия|mantle|robe/.test(text)||(["bishop","elemental"].includes(classId)&&clean(item.armorType)==="mantle"))?"mantle":"armor";
 if(["head","helmet","helm"].includes(slot))return "helmet";
 if(["boots","boot","legs"].includes(slot))return "boots";
 if(["hands","gloves"].includes(slot))return "gloves";
 if(["amulet","accessory"].includes(slot))return "amulet";
 if(slot==="ring"||slot==="belt")return slot;
 if(slot!=="weapon"&&slot!=="offhand")return null;
 if(slot==="offhand"){
  if(offhand==="shield"||/щит|shield/.test(text))return "shield";
  if(offhand==="focus")return classId==="elemental"?"grimoire":"focus";
 }
 // Explicit named weapon overrides generic class metadata.
 for(const [re,k] of [[/кинжал|dagger/,"dagger"],[/кастет|fist|gauntlet/,"fists"],[/двуруч|greatsword/,"greatsword"],[/шпаг|rapier|рапир/,"rapier"],[/молот|hammer|maul/,"hammer"],[/булав|mace/,"mace"],[/фолиант|гримуар|grimoire|tome/,"grimoire"],[/жезл|wand/,"wand"],[/посох|staff/,"staff"],[/меч|sword/,"sword"]])if(re.test(text))return k;
 if(classId==="assassin")return "dagger";
 if(classId==="destroyer"){if(branch==="fists")return "fists";if(branch==="greatsword")return "greatsword";if(branch==="wand_shield")return slot==="offhand"?"shield":"wand";if(weapon==="fists")return "fists";if(weapon==="greatsword")return "greatsword";if(weapon==="wand")return "wand";if(weapon==="mace"||weapon==="hammer")return weapon;return "sword";}
 if(classId==="duelist")return branch==="dual_swords"||branch==="sword_shield"||slot==="offhand"?"sword":"rapier";
 if(["bishop","dragonkin","elemental","shaman"].includes(classId)){if(weapon==="wand")return "wand";if(weapon==="grimoire"||weapon==="tome")return "grimoire";if(slot==="offhand"&&offhand!=="weapon")return "focus";return "staff";}
 return ["dagger","staff","sword","greatsword","rapier","fists","mace","hammer","wand","grimoire"].includes(weapon)?weapon:null;
}
function create({win=w,random=Math.random,now=()=>Date.now(),manifest=()=>win.TowerboundCharacterVoiceManifest,language=()=>win.TowerboundLocale?.getLanguage?.()||"ru",play=(...a)=>win.TowerboundCharacterVoice?.playEvent?.(...a),busy=()=>win.TowerboundCharacterVoice?.isPlaying?.()===true,dialogue=()=>win.TowerboundSpeech?.isPlaying?.()===true,cancel=()=>win.TowerboundCharacterVoice?.cancel?.(),timer=(f,t)=>win.setTimeout(f,t),clear=t=>win.clearTimeout(t)}={}){
 let queue=[],tick=null,serial=0;const bags=new Map(),last=new Map(),seen=new WeakMap();
 const enabled=()=>{try{const shared=win.TowerboundSpeech?.isLiraVoiceEnabled?.();return !win.document?.hidden&&(typeof shared==="boolean"?shared:win.localStorage?.getItem("tb_lira_voice_enabled")!=="0");}catch(_){return !win.document?.hidden;}};
 function choices(group,type){const prefix="lira:event:"+group+":";return Object.keys(manifest()?.lines||{}).filter(id=>(id.startsWith(prefix)||type==null&&id===prefix.slice(0,-1))&&(type==null||id===prefix+type)&&manifest().lines[id]?.language===language());}
 function pick(group,type){
  const ids=choices(group,type);if(!ids.length)return null;
  const key=group+":"+(type||"");let bag=bags.get(key);
  if(!bag?.length||bag.some(id=>!ids.includes(id))){bag=ids.slice();for(let i=bag.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]];}if(bag.length>1&&bag.at(-1)===last.get(key))[bag[0],bag[bag.length-1]]=[bag[bag.length-1],bag[0]];bags.set(key,bag);}
  const id=bag.pop();last.set(key,id);return id;
 }
 function safeScope(scope){try{return scope()===true;}catch(_){return false;}}
 function arm(){if(tick===null&&queue.length)tick=timer(()=>{tick=null;pump();},160);}
 function pump(){
  queue=queue.filter(q=>enabled()&&now()<q.until&&safeScope(q.scope));
  if(!queue.length)return;
  if(dialogue()){arm();return;}
  if(busy()){arm();return;}
  const q=queue.shift();if(q.callback){try{q.callback();}catch(_){}}else{const id=pick(q.group,q.type);if(id)play(id,q.key,()=>enabled()&&safeScope(q.scope));}arm();
 }
 function emit(group,{hero,token,scope,item,interrupt=false}={}){
  if(typeof scope!=="function"||!safeScope(scope)||!enabled()||!hero)return false;
  const type=group==="legendary"?equipmentKind(item,hero):null;if(group==="legendary"&&!type)return false;
  if(!choices(group,type).length)return false;
  const tag=group+":"+(type||"");
  if(token&&typeof token==="object"){let set=seen.get(token);if(!set){set=new Set();seen.set(token,set);}if(set.has(tag))return false;set.add(tag);}
  // New battle/forge action takes precedence over stale earlier commentary.
  // Never interrupt the separate Lira conversation; only optional character stingers.
  if(interrupt){queue=[];if(!dialogue()&&busy())cancel();}
  if(queue.length>=7)queue.shift();
  queue.push({group,type,key:"lira-gameplay|"+(++serial)+"|"+tag,scope,until:now()+12000});pump();return true;
 }
 function after(callback,scope){if(typeof callback!=="function"||typeof scope!=="function"||!safeScope(scope)||!enabled()||queue.length>=7)return false;queue.push({callback,scope,until:now()+16000});pump();return true;}
 function stop(){queue=[];if(tick!==null){clear(tick);tick=null;}}
 return Object.freeze({emit,after,stop,pick,pending:()=>queue.length});
}
const player=create();
if(w.document){w.document.addEventListener("visibilitychange",()=>{if(w.document.hidden)player.stop();});w.addEventListener?.("pagehide",player.stop);}
return Object.freeze({legendary,equipmentKind,create,emit:(...a)=>player.emit(...a),after:(...a)=>player.after(...a),stop:()=>player.stop()});
});
