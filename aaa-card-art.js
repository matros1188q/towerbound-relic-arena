/* Replace generic Strike fallback for 29 actual cards using existing, approved,
   semantically relevant TowerBound illustrations. New distinct original art can
   replace these mappings after the owner approves. Four originals approved 2027-01-02.
   No gameplay changes. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.TowerboundAaaCardArt=api;})(typeof window!=='undefined'?window:globalThis,function(){
'use strict';const path='./assets/cards/';
const files={
 sig_poison:'assassin_poison_mastery',sig_execution:'assassin_execution_mastery',
 
 sig_fire:'dragonkin_fire_dragon_mastery',sig_ice:'dragonkin_ice_dragon_mastery',sig_black:'dragonkin_black_dragon_mastery',
 sig_fists:'fists_x_multi',sig_greatsword:'destroyer_greatsword_mastery',sig_wand_shield:'destroyer_wand_shield_mastery',
 sig_darkness:'darkness_x_bigaoe',sig_water:'elemental_water_mastery',sig_earth:'elemental_earth_mastery',
 sig_dual_swords:'duelist_dual_swords_mastery',sig_sword_shield:'duelist_sword_shield_mastery',sig_rapier:'rapier_x_finish',
 sig_spirits:'spirits_x_bigaoe',sig_dark_gods:'shaman_dark_gods_mastery',sig_nature:'shaman_nature_mastery',
 armory:'gear_iron_wall',apotheosis_lite:'buffs_x_bigaoe',snowball:'ice_dragon_x_scaler',
 growing_wall:'earth_x_block1',chain_strike:'dual_swords_x_multi',crescendo:'greatsword_x_finish'
};
const ART=Object.freeze({...Object.fromEntries(Object.entries(files).map(([id,f])=>[id,path+f+'.png'])),
 sig_bleed:path+'original-v1940/sig_bleed.webp',
 sig_exorcism:path+'original-v1940/sig_exorcism.webp',
 sig_healing:path+'original-v1940/sig_healing.webp',
 sig_buffs:path+'original-v1940/sig_buffs.webp',
 whetstone:'./assets/item-art/10-materials/05-tools/C20_14_whetstone.png',
 forge_edge:'./assets/ui/sections/forge-glowing-ingot.jpg'
});
return Object.freeze({ART,imageFor:id=>Object.hasOwn(ART,String(id))?ART[String(id)]:null});
});
