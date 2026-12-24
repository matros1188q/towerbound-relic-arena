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
function direct(angles,k,b,m,t,female=false){
 const index=groups[k]?.indexOf(b);if(index===undefined||index<0||m!=='attack'||!Number.isFinite(t))return angles;
 const u=Math.max(0,Math.min(1,t/(k==='assassin'&&!female?.76:.82)));
 const classIndex=Object.keys(groups).indexOf(k), amplitude=.72+classIndex*.04;
 const envelope=Math.sin(Math.PI*u)**2;
 const result={...angles};
 for(let i=0;i<names.length;i++){const id=names[i];if(Object.hasOwn(angles,id))result[id]=angles[id]+curves[index][i]*envelope*amplitude*(female?.52:1);}
 // Cloth follows its own joint, not the actor. Preserve weapon/hand transform coupling.
 const cloth=female?'cloth':({assassin:'cloak',bishop:'mantle',dragonkin:'tail',elemental:'robe',duelist:'coat',shaman:'spiritCloak'}[k]);
 if(cloth&&Object.hasOwn(angles,cloth))result[cloth]+=Math.sin(Math.PI*2*u)*envelope*(index-1)*.025;
 return result;
}
const api=Object.freeze({groups,direct});if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundVisual210RigDirection=api;
})(typeof window==='undefined'?globalThis:window);
