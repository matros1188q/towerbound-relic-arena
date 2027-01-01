/* Distinct original artwork for 29 actual cards. Art-only mapping; no gameplay changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TowerboundAaaCardArt=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';const path='./assets/cards/';
const ART=Object.freeze({
 sig_bleed:path+'original-v1940/sig_bleed.webp',
 sig_poison:path+'original-v1940/sig_poison.webp',
 sig_execution:path+'original-v1940/sig_execution.webp',
 sig_exorcism:path+'original-v1940/sig_exorcism.webp',
 sig_healing:path+'original-v1940/sig_healing.webp',
 sig_buffs:path+'original-v1940/sig_buffs.webp',
 sig_fire:path+'original-v1940/sig_fire.webp',
 sig_ice:path+'original-v1940/sig_ice.webp',
 sig_black:path+'original-v1940/sig_black.webp',
 sig_fists:path+'original-v1940/sig_fists.webp',
 sig_greatsword:path+'original-v1940/sig_greatsword.webp',
 sig_wand_shield:path+'original-v1940/sig_wand_shield.webp',
 sig_darkness:path+'original-v1940/sig_darkness.webp',
 sig_water:path+'original-v1940/sig_water.webp',
 sig_earth:path+'original-v1940/sig_earth.webp',
 sig_dual_swords:path+'original-v1940/sig_dual_swords.webp',
 sig_sword_shield:path+'original-v1940/sig_sword_shield.webp',
 sig_rapier:path+'original-v1940/sig_rapier.webp',
 sig_spirits:path+'original-v1940/sig_spirits.webp',
 sig_dark_gods:path+'original-v1940/sig_dark_gods.webp',
 sig_nature:path+'original-v1940/sig_nature.webp',
 armory:path+'original-v1940/armory.webp',
 apotheosis_lite:path+'original-v1940/apotheosis_lite.webp',
 snowball:path+'original-v1940/snowball.webp',
 growing_wall:path+'original-v1940/growing_wall.webp',
 chain_strike:path+'original-v1940/chain_strike.webp',
 crescendo:path+'original-v1940/crescendo.webp',
 whetstone:path+'original-v1940/whetstone.webp',
 forge_edge:path+'original-v1940/forge_edge.webp'
});
return Object.freeze({ART,imageFor:id=>Object.hasOwn(ART,String(id))?ART[String(id)]:null});
});
