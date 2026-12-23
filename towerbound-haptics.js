/* Optional short vibration feedback. No native iOS workarounds, sound coupling,
   generic tap pulses, or gameplay-state changes. */
(function(root,factory){
 "use strict";
 if(typeof module==="object"&&module.exports)module.exports=factory;
 else if(root?.document&&!root.TowerboundHaptics){
  root.TowerboundHaptics=factory({navigator:root.navigator,document:root.document,now:()=>root.performance?.now?.()??Date.now(),
   preferences:()=>root.TowerboundRework?.state?.account?.settings||{},testMode:()=>!!root.__TB_BALANCE_TEST_MODE});
 }
})(typeof window!=="undefined"?window:globalThis,function createHaptics({navigator:nav,document:doc,now=()=>Date.now(),preferences=()=>({}),testMode=()=>false}={}){
 const pulses=Object.freeze({card:[12],receipt:[18,24,24],hit:[22],loot:[25,30,45]}),maxRecent=15000,interval=180;
 let seq=0,lastInput=-Infinity,lastPulse=-Infinity,activeUntil=-Infinity;
 const tickets=new WeakSet(),used=new WeakSet();
 function supported(){return typeof nav?.vibrate==="function";}
 function visible(){return !doc?.hidden&&doc?.visibilityState!=="hidden";}
 function activated(){return nav?.userActivation?.hasBeenActive!==false;}
 function remember(event){if(event?.isTrusted!==true||event.repeat||!visible())return false;lastInput=now();return true;}
 // Track legitimate user gestures, but never vibrate merely for a tap.
 for(const type of ["pointerup","click","keydown"])doc?.addEventListener?.(type,remember,true);
 function ticket(event){if(!remember(event))return null;const t=Object.freeze({id:++seq,at:now()});tickets.add(t);return t;}
 function emit(kind,{ticket:t=null,automatic=false,prefs=preferences()}={}){
  if(!Object.hasOwn(pulses,kind)||automatic||testMode()||!supported()||!visible()||!activated()||prefs?.haptics_enabled!==true)return false;
  const time=now();if(!Number.isFinite(time))return false;
  if(kind==="card"||kind==="receipt"){if(!t||!tickets.has(t)||used.has(t)||time-t.at>1600||time<t.at)return false;used.add(t);}
  else if(time-lastInput>maxRecent||time<lastInput)return false;
  if(time-lastPulse<interval)return false;
  lastPulse=time;try{const pattern=pulses[kind],accepted=nav.vibrate([...pattern]);if(accepted===false)return false;activeUntil=time+pattern.reduce((a,b)=>a+b,0);return true;}catch(_){return false;}
 }
 function cancel(){if(!supported()||now()>=activeUntil)return false;activeUntil=-Infinity;try{return nav.vibrate(0)!==false;}catch(_){return false;}}
 doc?.addEventListener?.("visibilitychange",()=>{if(!visible())cancel();});
 return Object.freeze({supported,ticket,emit,cancel});
});
