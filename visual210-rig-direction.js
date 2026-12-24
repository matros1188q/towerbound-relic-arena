/* #201/#206 additive joint direction, in radians; no sprite translation or new rig. */
(function(w){
'use strict';
const groups={
assassin:['bleed','poison','execution'],bishop:['exorcism','healing','buffs'],dragonkin:['fire_dragon','ice_dragon','black_dragon'],destroyer:['fists','greatsword','wand_shield'],elemental:['darkness','water','earth'],duelist:['dual_swords','sword_shield','rapier'],shaman:['spirits','dark_gods','nature']};
const names=['leftUpperArm','leftForearm','rightUpperArm','rightForearm','torso','head','leftHand','rightHand'];
const curves=[
[.09,-.08,-.06,.08,.019,-.012,.025,-.025],
[.025,.045,.105,-.095,-.016,.009,-.018,.032],
[-.09,.075,.05,-.045,.027,-.02,.04,-.015]];
// Distinct contact arcs layered over authored meshes; hips/feet remain anchored.
// Values are conservative deltas over the existing poses, not sprite offsets.
const arcs={
 // wind-up, contact, follow-through (torso, left shoulder/elbow, right shoulder/elbow, hands)
 assassin:[[-.055,-.09,-.09,.12,-.05,-.05,.05],[.075,.23,-.13,-.25,.25,.13,-.12],[-.015,-.17,.08,.23,-.16,-.09,.11]],
 bishop:[[-.045,.04,-.11,-.16,-.14,.02,-.08],[.035,.10,.08,.33,-.18,.03,.13],[.01,-.02,.04,-.13,.14,0,-.045]],
 dragonkin:[[-.08,-.13,-.08,.12,.17,-.05,.08],[.095,.27,-.20,-.16,-.23,.09,-.1],[.035,.15,-.06,.07,.07,.06,-.06]],
 destroyer:[[-.11,-.18,-.14,.11,.14,-.07,.08],[.14,.26,-.26,-.26,.26,.12,-.10],[.055,.16,.12,-.10,-.1,.05,-.05]],
 elemental:[[-.015,-.14,.16,.14,-.16,-.12,.12],[.045,.22,.21,-.19,-.22,.16,-.16],[-.03,-.08,.12,.13,-.08,-.1,.10]],
 duelist:[[-.035,-.08,-.13,.12,-.07,-.04,.07],[.095,.31,-.27,-.06,.17,.19,-.07],[.015,.12,-.1,.23,-.15,-.12,.13]],
 shaman:[[-.045,-.12,.12,.16,-.16,-.07,.07],[.08,.20,-.18,-.12,.18,.11,-.14],[-.025,-.12,-.05,.22,-.1,-.05,.08]]};
const joints=['torso','leftUpperArm','leftForearm','rightUpperArm','rightForearm','leftHand','rightHand'];
const lerp=(a,b,t)=>a+(b-a)*t;
const smooth=t=>t*t*(3-2*t);
function direct(angles,k,b,m,t,female=false,technique='normal'){
 const index=groups[k]?.indexOf(b),arc=arcs[k];if(!arc||!Number.isFinite(t))return angles;
 const result={...angles};const add=(id,v)=>{result[id]=(result[id]||0)+v*(female?.45:1);};
 if(m==='hit'&&technique==='block'){
  const u=Math.max(0,Math.min(1,t/(k==='assassin'&&!female?.42:.44)));if(!u||u===1)return u===1?angles:result;
  const envelope=Math.sin(Math.PI*u)**1.25;
  // Brace elbows before the chest; prevent an ordinary damage recoil from
  // making a fully absorbed blow look like an injury.
  for(const id of Object.keys(result))result[id]*=.35;
  add('torso',-.04*envelope);add('head',.035*envelope);add('leftUpperArm',-.15*envelope);add('rightUpperArm',.14*envelope);
  add('leftForearm',-.31*envelope);add('rightForearm',.28*envelope);return result;
 }
 // Breathing and grip adjustments have separate phases. Ramp after a pose
 // transition so a new stance starts at rest and the feet stay planted.
 if(m==='idle'){
  const load=({assassin:2.55,duelist:2.35,destroyer:1.65,bishop:1.55,dragonkin:1.95,elemental:1.7,shaman:1.88})[k];
  const ramp=smooth(Math.min(1,Math.max(0,t*2.6))),phase=t*load;
  const wave=(shift=0)=>ramp*Math.sin(phase-shift);
  const ready=ramp*Math.max(0,Math.sin(t*.93))**6;
  add('torso',.014*wave()+.015*ready);add('head',-.013*wave(.42)-.026*ready);
  add('leftUpperArm',-.029*wave(.28)-.036*ready);add('rightUpperArm',.024*wave(.42)+.045*ready);
  add('leftForearm',.04*wave(.64)+.05*ready);add('rightForearm',-.042*wave(.72)-.062*ready);
  add('cloak',.034*wave(1.05));add('cloth',.031*wave(1.1));
  add('leftDagger',.045*wave(.97));add('rightDagger',-.05*wave(1.18));
  return result;
 }
 if(m!=='attack')return angles;
 const u=Math.max(0,Math.min(1,t/(k==='assassin'&&!female?.76:.82)));if(!u||u===1)return angles;
 const contact=({assassin:.49,bishop:.57,dragonkin:.55,destroyer:.61,elemental:.52,duelist:.43,shaman:.56})[k];
 const times=[0,.24,contact,.79,1],rest=Array(joints.length).fill(0),frames=[rest,...arc,rest];
 let segment=times.findIndex((v,i)=>i>0&&u<=v)-1;segment=Math.max(0,Math.min(3,segment));
 const phase=smooth((u-times[segment])/(times[segment+1]-times[segment]));
 const flourish=technique==='ultimate'?1.5:technique==='finisher'?1.27:1;
 // A branch changes the actual grip and tempo, while a genuine finishing
 // technique strengthens follow-through. Female authored grip constraints
 // continue to apply in the existing renderer.
 for(let i=0;i<joints.length;i++)add(joints[i],lerp(frames[segment][i],frames[segment+1][i],phase)*flourish);
 const envelope=Math.sin(Math.PI*u)**2;
 if(index>=0)for(let i=0;i<names.length;i++){const id=names[i];if(Object.hasOwn(angles,id))add(id,curves[index][i]*envelope*.7);}
 const cloth=female?'cloth':({assassin:'cloak',bishop:'mantle',dragonkin:'tail',elemental:'robe',duelist:'coat',shaman:'spiritCloak'}[k]);
 if(cloth&&Object.hasOwn(angles,cloth))add(cloth,Math.sin(Math.PI*2*u)*envelope*(index-1)*.025);
 return result;
}
// Bound the first two *existing* mesh draws of an actual attack clip.
// A backgrounded/throttled renderer can have elapsed > full clip before its
// first callback. Advance via real wind-up/impact samples, then use normal
// elapsed-time recovery; this never schedules frames or changes combat state.
function attackSample(elapsed,painted){
 if(!Number.isFinite(elapsed)||elapsed<0)return null;
 if(painted===0)return {time:Math.max(.06,Math.min(.14,elapsed)),painted:1};
 if(painted===1&&elapsed>=.32)return {time:Math.min(.46,elapsed),painted:2};
 return {time:elapsed,painted};
}
const api=Object.freeze({groups,direct,attackSample});if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundVisual210RigDirection=api;
})(typeof window==='undefined'?globalThis:window);
