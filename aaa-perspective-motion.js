/* TowerBound AAA: bounded actor-local cutout bones for the approved rear-view art.
   Bounded approved base-Assassin pre-rendered 3D atlas; no game-state mutations.
   Legs are grounded; torso and head move independently around authored pivots.
   Unknown creature silhouettes keep their native presentation. */
(function(w,factory){const api=factory(w);if(typeof module==='object'&&module.exports)module.exports=api;else w.TowerboundAAASpriteMotion=api;})(typeof window==='undefined'?globalThis:window,function(w){
'use strict';
const d=w.document;
const BOUNDS=Object.freeze({"female-assassin":[13.47,1.49,84.49,97.59],"female-bishop":[18.98,2.41,82.86,98.39],"female-destroyer":[10.82,3.33,88.78,97.94],"female-dragonkin":[3.27,2.52,91.02,98.28],"female-duelist":[9.18,4.01,85.1,96.33],"female-elemental":[6.73,2.52,87.35,97.82],"female-shaman":[24.69,3.44,90.61,95.99],"male-assassin":[5.88,5.28,78.38,96.79],"male-bishop":[15.15,3.1,77.21,97.13],"male-destroyer":[17.94,6.42,82.65,97.48],"male-dragonkin":[6.76,2.18,76.91,97.36],"male-duelist":[12.65,5.39,89.41,96.56],"male-elemental":[18.09,7.0,81.18,96.33],"male-shaman":[11.91,4.7,76.32,96.33],"female-assassin-bleed":[1.22,0.73,98.78,99.27],"female-assassin-execution":[1.03,0.73,98.97,99.27],"female-assassin-poison":[1.33,0.73,98.5,99.27],"female-bishop-buffs":[1.9,0.73,98.1,99.27],"female-bishop-exorcism":[1.9,0.73,98.1,99.27],"female-bishop-healing":[1.62,0.73,98.38,99.27],"female-destroyer-fists":[1.64,0.73,98.36,99.27],"female-destroyer-greatsword":[1.56,0.73,98.44,99.18],"female-destroyer-wand_shield":[1.15,0.73,98.85,99.27],"female-dragonkin-black_dragon":[1.4,0.73,98.6,99.27],"female-dragonkin-fire_dragon":[1.39,0.73,98.61,99.27],"female-dragonkin-ice_dragon":[1.57,0.73,98.61,99.27],"female-duelist-dual_swords":[1.13,0.73,98.87,99.27],"female-duelist-rapier":[1.53,0.73,98.47,99.27],"female-duelist-sword_shield":[1.32,0.73,98.68,99.27],"female-elemental-darkness":[1.5,0.73,98.5,99.27],"female-elemental-earth":[1.51,0.73,98.49,99.27],"female-elemental-water":[1.51,0.73,98.49,99.27],"female-shaman-dark_gods":[1.74,0.73,98.26,99.27],"female-shaman-nature":[1.67,0.73,98.33,99.27],"female-shaman-spirits":[2.05,0.73,98.17,99.27],"male-assassin-bleed":[1.02,0.79,98.98,99.21],"male-assassin-execution":[1.02,0.79,98.98,99.21],"male-assassin-poison":[1.02,0.78,98.98,99.22],"male-bishop-buffs":[1.4,0.73,98.6,99.27],"male-bishop-exorcism":[1.39,0.73,98.61,99.27],"male-bishop-healing":[1.23,0.73,98.77,99.27],"male-destroyer-fists":[1.12,0.73,98.88,99.27],"male-destroyer-greatsword":[1.02,0.81,98.98,99.19],"male-destroyer-wand_shield":[1.02,0.78,98.98,99.22],"male-dragonkin-black_dragon":[1.2,0.73,98.8,99.27],"male-dragonkin-fire_dragon":[1.19,0.73,98.81,99.27],"male-dragonkin-ice_dragon":[1.19,0.73,98.81,99.27],"male-duelist-dual_swords":[1.03,0.73,98.97,99.27],"male-duelist-rapier":[1.13,0.73,98.87,99.27],"male-duelist-sword_shield":[1.02,0.73,98.98,99.27],"male-elemental-darkness":[1.3,0.73,98.7,99.27],"male-elemental-earth":[1.28,0.73,98.72,99.27],"male-elemental-water":[1.31,0.73,98.69,99.27],"male-shaman-dark_gods":[1.31,0.73,98.69,99.27],"male-shaman-nature":[1.24,0.73,98.76,99.27],"male-shaman-spirits":[1.31,0.73,98.69,99.27]});
// Manually traced on the original approved illustrations (% of source image).
// Each polygon encloses the visible right arm AND its held weapon. Arm profiles
// are deliberately absent for cloaks, hidden limbs, staffs crossing the body,
// and other silhouettes where separation would invent missing anatomy.
const ARMS=Object.freeze({
 'male-assassin':{pivot:[65,25],points:[[57,20],[67,18],[74,24],[74,36],[78,40],[80,55],[79,60],[72,60],[72,54],[70,48],[67,44],[64,39],[62.5,35],[61.5,31],[59,27]]},
 'male-assassin-bleed':{pivot:[65,25],points:[[54,21],[59,15],[67,14],[73,22],[72,34],[76,37],[80,55],[100,64],[100,71],[87,72],[78,60],[74,60],[70,57],[68.5,52.4],[70,50],[72,49],[69,45],[65,40],[63,35],[61,30],[58,26]]},
 'male-assassin-poison':{pivot:[67,26],points:[[60,19],[80,18],[89,30],[100,55],[100,86],[89,81],[74,59],[70,55],[68,47],[66,42],[63,35],[60,28]]},
 'male-assassin-execution':{pivot:[67,26],points:[[60,18],[81,17],[91,35],[100,57],[100,91],[90,83],[74,60],[71,54],[69,48],[65,40],[62,33],[60,26]]},
 'male-duelist':{pivot:[67,24],points:[[60,17],[79,16],[88,28],[100,64],[94,73],[82,65],[74,55],[71,48],[68,40],[63,31],[60,24]]},
 'male-duelist-dual_swords':{pivot:[64,22],points:[[58,14],[78,15],[87,30],[100,66],[100,91],[91,85],[74,61],[68,55],[66,48],[64,39],[61,31],[58,22]]},
 'female-duelist-dual_swords':{pivot:[64,23],points:[[58,14],[78,15],[86,30],[100,64],[100,87],[91,82],[73,61],[68,54],[66,48],[64,39],[60,31],[58,22]]},
 'male-elemental':{pivot:[64,25],points:[[58,17],[78,16],[88,31],[94,51],[90,59],[81,60],[75,55],[71,48],[68,40],[63,32],[58,25]]},
 'male-destroyer':{pivot:[66,23],points:[[58,14],[83,13],[89,28],[96,53],[88,64],[74,65],[73.5,55],[70,51],[68.5,46],[69,39],[65,32],[58,23]]},
 'female-destroyer-fists':{pivot:[65,20],points:[[55,12],[80,10],[88,26],[88,30],[100,34],[100,57],[81,58],[80,52],[76,45],[70,39],[65,34],[63,28],[58,23],[55,20]]},
 // Additional separated limb silhouettes traced over the actual rear assets.
 'female-assassin-execution':{pivot:[66,20],points:[[59,15],[69,13],[75,19],[73,31],[74,36],[76,40],[78,50],[85,54],[85,61],[100,84],[100,91],[89,83],[75,61],[72,58],[69,54],[70,50],[67,45],[64,37],[62,29],[59,22]]},
 'male-destroyer-greatsword':{pivot:[54,18],points:[[44,12],[53,9],[65,15],[68,28],[64,34],[68,42],[70,52],[78,54],[76,62],[100,91],[100,99],[85,94],[66,67],[62,65],[60,59],[59,54],[57,46],[55,38],[52,30],[48,24]]},
 'male-destroyer-fists':{pivot:[70,20],points:[[61,11],[76,9],[88,15],[86,27],[80,31],[84,35],[96,31],[100,45],[93,50],[100,60],[88,65],[77,60],[73,50],[70,45],[68,35],[65,27],[61,22]]},
 'male-elemental-darkness':{pivot:[71,20],points:[[58,14],[80,14],[88,23],[80,28],[81,33],[87,38],[98,45],[99,55],[92,57],[81,51],[76,41],[70,33],[64,26],[60,20]]},
 'male-elemental-earth':{pivot:[70,20],points:[[58,14],[80,14],[86,21],[80,30],[81,34],[88,39],[96,45],[100,47],[100,55],[92,57],[86,53],[80,45],[73,37],[68,29],[62,23]]},
 'male-elemental-water':{pivot:[70,19],points:[[58,14],[80,13],[86,24],[81,31],[83,35],[90,37],[99,46],[99,55],[90,58],[86,53],[81,47],[76,40],[70,32],[63,25]]},
 'male-duelist-rapier':{side:"left",pivot:[45,20],points:[[38,14],[52,13],[54,25],[46,38],[43,46],[39,53],[42,55],[43,63],[35,63],[3,92],[0,92],[8,82],[32,59],[31,55],[33,50],[35,42],[37,32],[38,24]]},
 'female-duelist-rapier':{side:"left",pivot:[40,23],points:[[33,16],[47,15],[49,23],[43,32],[40,36],[40,43],[35,51],[37,57],[33,62],[5,98],[0,99],[5,85],[26,60],[26,54],[28,49],[29,40],[31,32],[32,24]]},
 'male-dragonkin-fire_dragon':{side:"left",pivot:[44,23],points:[[40,18],[53,19],[53,27],[46,36],[43,43],[42,51],[40,55],[48,59],[42,64],[34,65],[8,90],[0,93],[0,85],[27,58],[27,53],[31,48],[31,42],[34,35],[35,28]]},
 'female-dragonkin-fire_dragon':{side:"left",pivot:[46,23],points:[[37,18],[53,19],[53,27],[46,36],[44,43],[42,51],[40,55],[47,58],[43,62],[34,65],[9,96],[0,99],[0,87],[10,68],[16,61],[10,56],[10,49],[12,44],[22,43],[26,49],[31,44],[34,36],[37,29]]}
});
// Visible source-pixel limbs, individually traced against the approved rear
// art. The dagger and its grip remain one rigid hand assembly. Cloak-covered
// thighs/feet are NOT reconstructed. Only visible boot/shin pixels articulate.
const EXTRA_LIMBS=Object.freeze({
 'male-assassin':[
  {id:'offhand',parent:'upper',pivot:[39,25],points:[[32,26],[37,20],[40,24],[42,30],[39,37],[38,41],[35,47],[35,52],[32,55],[26,57],[13,65],[8,66],[11,63],[22,56],[26,53],[29,46],[28,42],[30,37],[32,32]]},
  {id:'right-boot',parent:'lower',pivot:[65,70],points:[[65,61],[69,63],[72,70],[70,77],[69,83],[71,90],[75,92],[77,95],[60,96],[59,91],[60,87],[61,83],[62,77],[63,71]]},
  {id:'left-boot',parent:'lower',pivot:[34,83],points:[[33,82],[37,83],[39,86],[39,92],[37,95],[31,96],[29,94],[30,90],[31,86]]}
 ],
 'male-bishop':[
  {id:'grip',parent:'upper',fullCut:true,pivot:[38,29],points:[[32,26],[38,23],[43,28],[41,34],[37,41],[29,43],[24,40],[24,93],[21,94],[21,41],[19,41],[19,36],[21,35],[21,20],[15,17],[14,9],[18,0],[27,1],[30,10],[28,18],[24,20],[24,36],[29,37],[33,33]]},
  {id:'offhand',parent:'upper',pivot:[65,27],points:[[61,25],[68,24],[72,31],[72,39],[76,43],[79,52],[76,58],[71,57],[70,48],[67,40],[63,34]]}
 ],
 'male-destroyer':[
  {id:'offhand',parent:'upper',pivot:[35,26],points:[[30,20],[38,20],[42,25],[39,34],[37,40],[35,43],[36,50],[34,60],[28,61],[24,58],[23,52],[26,43],[27,35],[29,29]]},
  {id:'left-boot',parent:'lower',pivot:[33,72],points:[[30,68],[38,68],[38,78],[38,91],[41,96],[29,97],[27,91],[28,80]]},
  {id:'right-boot',parent:'lower',pivot:[66,70],points:[[62,69],[70,69],[71,78],[71,89],[78,95],[78,98],[61,98],[60,91],[61,81]]}
 ],
 'male-dragonkin':[
  {id:'grip',parent:'upper',pivot:[42,26],points:[[35,22],[45,21],[46,27],[41,35],[39,40],[39,46],[36.7,48],[35.1,50],[36,54],[36.2,56],[34.5,58],[31.5,60],[31.5,66],[31.4,70],[30.5,72],[28.5,74],[25.5,76.8],[20,77.4],[17,75],[16.4,72],[12.5,70.5],[10.5,67.5],[8,65],[6,62],[6,59],[7.4,57],[10,55],[14,53],[17,52.8],[20.3,54.8],[23,55],[26.5,56],[26.2,53],[26,50],[25.9,46],[26.1,42.5],[27,39.5],[30.5,37.5],[30.4,34],[30.3,30],[31,26]]},
  {id:'offhand',parent:'upper',pivot:[65,26],points:[[62,22],[71,21],[74,28],[74,39],[77,42],[80,47],[81,56],[77,60],[71,59],[70,51],[67,41],[64,34]]},
  {id:'right-boot',parent:'lower',pivot:[66,75],points:[[63,71],[70,72],[72,83],[71,90],[78,96],[78,98],[61,97],[61,90],[62,83]]}
 ],
 'male-duelist':[
  {id:'offhand',parent:'upper',pivot:[36,25],points:[[32,20],[41,19],[43,24],[39,32],[36,42],[34,49],[35,52],[30,55],[25,59],[13,65],[11,64],[22,57],[26,52],[27,48],[28,40],[30,33]]},
  {id:'left-boot',parent:'lower',pivot:[34,83],points:[[30,81],[37,82],[39,88],[39,95],[29,96],[28,92]]},
  {id:'right-boot',parent:'lower',pivot:[67,83],points:[[63,81],[70,80],[72,89],[78,95],[78,97],[62,97],[61,92]]}
 ],
 'male-elemental':[
  {id:'offhand',parent:'upper',pivot:[40,26],points:[[35,22],[43,20],[45,27],[42,35],[39,40],[38,47],[39,53],[36,56],[30,55],[30,50],[31,42],[33,35]]},
  {id:'left-boot',parent:'lower',pivot:[42,84],points:[[38,83],[46,83],[46,92],[43,97],[35,97],[34,94]]},
  {id:'right-boot',parent:'lower',pivot:[67,84],points:[[64,82],[71,83],[71,90],[77,95],[77,97],[62,97],[62,93]]}
 ],
 'male-shaman':[
  {id:'grip',parent:'upper',fullCut:true,pivot:[38,34],points:[[32,26],[44,26],[44,35],[38,44],[31,48],[29,51],[37,88],[34,91],[26,51],[23,51],[21,48],[22,44],[24,42],[20,23],[14,20],[12,12],[13,3],[20,0],[25,4],[28,16],[25,24],[27,41],[31,40]]},
  {id:'offhand',parent:'upper',pivot:[67,35],points:[[64,29],[76,28],[77,38],[79,45],[82,53],[81,58],[76,59],[72,54],[71,48],[68,43]]},
  {id:'left-boot',parent:'lower',pivot:[38,76],points:[[34,72],[43,72],[43,83],[41,91],[45,96],[33,97],[31,93],[32,83]]},
  {id:'right-boot',parent:'lower',pivot:[66,76],points:[[62,72],[70,72],[70,82],[71,91],[76,96],[63,97],[61,92],[61,83]]}
 ],
 'female-bishop':[
  {id:'offhand',parent:'upper',pivot:[68,28],points:[[62,25],[73,24],[77,31],[77,40],[80,47],[81,54],[78,57],[73,56],[71,48],[68,40],[66,34]]}
 ],
 'female-destroyer':[
  {id:'grip',parent:'upper',pivot:[33,26],points:[[28,22],[38,20],[41,26],[36,34],[34,42],[35,50],[34,57],[31,60],[29,66],[21,94],[13,98],[8,95],[11,84],[18,62],[25,57],[27,53],[25,46],[27,36]]},
  {id:'offhand',parent:'upper',pivot:[71,26],points:[[65,16],[77,15],[82,24],[82,35],[80,41],[83,45],[85,54],[79,57],[74,56],[73,49],[70,41],[67,35]]},
  {id:'left-boot',parent:'lower',pivot:[39,75],points:[[34,69],[43,69],[43,79],[44,91],[46,97],[32,97],[31,92],[32,82]]},
  {id:'right-boot',parent:'lower',pivot:[66,75],points:[[62,69],[71,70],[73,81],[73,92],[79,97],[61,98],[59,93],[60,81]]}
 ],
 'female-dragonkin':[
  {id:'grip',parent:'upper',pivot:[40,27],points:[[34,22],[44,20],[46,26],[42,34],[38,43],[36,51],[34,57],[28,62],[23,73],[10,95],[4,98],[2,94],[10,77],[19,61],[20,54],[17,49],[20,43],[26,47],[29,46],[31,37]]},
  {id:'offhand',parent:'upper',pivot:[68,26],points:[[63,20],[77,20],[80,28],[78,38],[82,42],[86,48],[88,57],[84,59],[78,57],[76,50],[71,42],[67,35]]},
  {id:'right-boot',parent:'lower',pivot:[68,82],points:[[64,80],[73,80],[73,90],[81,97],[64,98],[62,93]]}
 ],
 'female-duelist':[
  {id:'grip',parent:'upper',pivot:[37,27],points:[[30,22],[40,20],[43,26],[38,35],[34,42],[33,50],[29,54],[11,92],[8,97],[7,96],[23,54],[23,50],[24,42],[28,33]]},
  {id:'offhand',parent:'upper',pivot:[68,26],points:[[63,22],[73,22],[76,30],[81,32],[84,41],[80,46],[79,54],[75,56],[70,53],[69,48],[67,40],[66,33]]},
  {id:'left-boot',parent:'lower',pivot:[35,83],points:[[31,80],[39,81],[38,88],[41,95],[29,97],[27,93]]},
  {id:'right-boot',parent:'lower',pivot:[72,83],points:[[68,81],[76,82],[76,91],[82,97],[68,97],[65,93]]}
 ],
 'female-elemental':[
  {id:'offhand',parent:'upper',pivot:[39,26],points:[[33,21],[43,20],[45,27],[42,36],[39,42],[39,50],[37,57],[31,56],[29,52],[31,44],[32,37]]}
 ],
 'female-shaman':[
  {id:'offhand',parent:'upper',pivot:[34,30],points:[[29,24],[38,25],[42,30],[39,40],[38,46],[40,53],[36,56],[31,51],[29,43],[30,35]]},
  {id:'left-boot',parent:'lower',pivot:[36,76],points:[[31,69],[41,70],[42,79],[41,91],[46,96],[30,97],[29,92],[29,81]]},
  {id:'right-boot',parent:'lower',pivot:[60,76],points:[[54,69],[65,68],[66,78],[66,90],[75,96],[54,97],[53,92],[53,81]]}
 ],
 'female-assassin':[
  {id:'offhand',parent:'upper',pivot:[69,23],points:[[64,15],[70,14],[74,20],[75,29],[75,35],[78,40],[82,48],[84,52],[82,55],[85,62],[82,64],[77,55],[76,51],[75,47],[72,41],[70,36],[69,30],[65,24]]}
 ]
});
// The free-hanging outer fabric only; leave both boot and sword masks
// untouched. The wider moving area overlaps the inner fabric cut so the
// articulated coat stays attached without exposing the concealed leg.
const COAT_TAILS=Object.freeze({
 'male-duelist':{id:'cloth-tail',parent:'lower',pivot:[38,44],points:[[29,57],[27.5,59],[25,61],[23,63],[20,65],[17,73],[11,83],[11,91],[26.5,91],[26.5,87],[29,84],[31,77],[35,68],[41,55],[36,55],[33.5,57]],cutPoints:[[29,57],[27.5,59],[25,61],[23,63],[20,65],[17,73],[11,83],[11,91],[26.5,91],[26.5,84],[29,77],[33,68],[37,57]]},
 'male-elemental':{id:'cloth-tail',parent:'lower',pivot:[43,45],points:[[33,58],[31,62],[27,69],[23,76],[16,85],[16,91],[29,91],[30,86],[30,84.4],[33.5,83],[36,80],[37,76],[40,69],[44,56],[39,56],[36.5,58]],cutPoints:[[33,58],[31,62],[27,69],[23,76],[16,85],[16,91],[29,91],[30,85],[30,84],[33,77],[36,70],[41,58]]}
});
// Only silhouettes inspected in native contact/follow-through are released.
const RELEASED_ARM_PROFILES=new Set(Object.keys(ARMS));
// Hand calibrated on every current approved rear silhouette: body axis, belt
// position, neck, left/right head edges. Weapon tips must not bias the axis.
const HERO_GEOMETRY=Object.freeze({
 'female-assassin':[51,49,22,36,66],'female-assassin-bleed':[51,49,23,34,65],'female-assassin-execution':[51,42,21,38,66],'female-assassin-poison':[50,48,23,34,65],
 'male-assassin':[49,47,24,38,62],'male-assassin-bleed':[51,42,20,37,64],'male-assassin-execution':[50,42,20,37,65],'male-assassin-poison':[50,42,20,37,65],
 'female-bishop':[56,49,29,43,69],'female-bishop-buffs':[56,48,26,42,68],'female-bishop-exorcism':[56,48,26,42,69],'female-bishop-healing':[56,48,26,42,68],
 'male-bishop':[52,51,29,41,65],'male-bishop-buffs':[59,49,20,48,69],'male-bishop-exorcism':[58,49,20,47,69],'male-bishop-healing':[58,49,20,47,69],
 'female-dragonkin':[56,45,20,40,73],'female-dragonkin-black_dragon':[57,46,19,43,75],'female-dragonkin-fire_dragon':[57,46,19,43,75],'female-dragonkin-ice_dragon':[57,46,19,43,75],
 'male-dragonkin':[53,48,21,40,66],'male-dragonkin-black_dragon':[58,45,21,43,74],'male-dragonkin-fire_dragon':[61,45,22,46,77],'male-dragonkin-ice_dragon':[61,45,22,45,77],
 'female-destroyer':[55,41,18,42,68],'female-destroyer-fists':[51,43,18,38,64],'female-destroyer-greatsword':[51,43,18,38,64],'female-destroyer-wand_shield':[47,42,18,35,62],
 'male-destroyer':[51,47,20,39,65],'male-destroyer-fists':[50,43,17,37,62],'male-destroyer-greatsword':[39,44,17,28,53],'male-destroyer-wand_shield':[39,44,18,28,54],
 'female-duelist':[53,42,18,41,65],'female-duelist-dual_swords':[50,42,17,38,62],'female-duelist-rapier':[57,42,18,45,70],'female-duelist-sword_shield':[54,42,18,42,67],
 'male-duelist':[52,43,19,40,65],'male-duelist-dual_swords':[51,43,17,39,63],'male-duelist-rapier':[64,43,17,51,76],'male-duelist-sword_shield':[47,43,18,35,61],
 'female-elemental':[47,45,23,35,62],'female-elemental-darkness':[47,43,22,34,61],'female-elemental-earth':[47,43,22,34,61],'female-elemental-water':[48,43,22,35,62],
 'male-elemental':[51,45,20,39,63],'male-elemental-darkness':[50,43,15,38,62],'male-elemental-earth':[50,43,15,38,62],'male-elemental-water':[50,43,15,38,62],
 'female-shaman':[50,46,22,37,64],'female-shaman-dark_gods':[40,45,21,26,55],'female-shaman-nature':[41,45,23,27,56],'female-shaman-spirits':[41,46,24,27,56],
 'male-shaman':[51,47,24,39,64],'male-shaman-dark_gods':[64,48,22,50,78],'male-shaman-nature':[67,49,25,53,81],'male-shaman-spirits':[60,49,24,46,73]
});
// Full-height shafts occupy distinct outer strips. These are rigid children of
// the moving upper body, not invented independently articulated wrists.
const WEAPON_STRIPS=Object.freeze({
 'female-bishop':[[16,0],[34,0],[34,23],[29,36],[30,43],[30,96],[22,99],[20,42],[20,26],[16,18]],
 'female-bishop-buffs':[[1,0],[24,0],[23,20],[17,28],[17,98],[8,98],[8,27],[1,19]],
 'female-bishop-exorcism':[[1,0],[24,0],[23,20],[17,28],[17,98],[8,98],[8,27],[1,19]],
 'female-bishop-healing':[[1,0],[24,0],[23,20],[17,28],[17,98],[8,98],[8,27],[1,19]],
 'male-bishop':[[11,0],[32,0],[32,20],[26,29],[25,98],[16,98],[16,29],[11,22]],
 'male-bishop-buffs':[[0,0],[29,0],[27,21],[18,29],[18,98],[8,98],[8,28],[0,20]],
 'male-bishop-exorcism':[[0,0],[29,0],[27,21],[18,29],[18,98],[8,98],[8,28],[0,20]],
 'male-bishop-healing':[[0,0],[29,0],[27,21],[18,29],[18,98],[8,98],[8,28],[0,20]],
 'female-elemental':[[73,0],[90,0],[90,19],[84,28],[85,88],[78,91],[77,28],[73,19]],
 'female-elemental-darkness':[[74,0],[94,0],[94,20],[85,30],[85,92],[79,92],[78,30],[74,20]],
 'female-elemental-earth':[[74,0],[94,0],[94,20],[85,30],[85,92],[79,92],[78,30],[74,20]],
 'female-elemental-water':[[74,0],[94,0],[94,20],[85,30],[85,92],[79,92],[78,30],[74,20]],
 'female-shaman':[[66,2],[90,2],[90,26],[81,39],[78,60],[75,96],[66,96],[69,58],[73,35],[68,26]],
 'female-shaman-dark_gods':[[73,0],[100,0],[100,31],[89,36],[85,44],[75,78],[65,78],[73,55],[77,42],[78,30],[70,24]],
 'female-shaman-nature':[[68,0],[98,0],[96,30],[83,37],[76,60],[70,97],[60,97],[66,58],[72,35],[67,26]],
 'female-shaman-spirits':[[76,0],[100,0],[98,26],[88,40],[80,57],[72,82],[71,98],[59,98],[70,56],[79,35],[74,25]]
});
const CLASSES=Object.freeze({
 assassin:{kind:'dagger',symbol:'blood',color:'#ef7189',wind:-7,strike:11,follow:4,head:-4,hip:.53,neck:.25}, 
 destroyer:{kind:'shockwave',symbol:'axe',color:'#ffcb86',wind:-8,strike:9,follow:3,head:-3,hip:.52,neck:.22},
 dragonkin:{kind:'breath',symbol:'fireball',color:'#ff985f',wind:-6,strike:10,follow:2,head:5,hip:.53,neck:.23},
 bishop:{kind:'seal',symbol:'arcane',color:'#ffe3a2',wind:4,strike:-6,follow:-2,head:-4,hip:.54,neck:.28},
 duelist:{kind:'cross',symbol:'axe',color:'#fbe3c2',wind:-5,strike:9,follow:-4,head:-3,hip:.53,neck:.22},
 elemental:{kind:'vortex',symbol:'lightning',color:'#91dfff',wind:4,strike:-8,follow:-2,head:-5,hip:.53,neck:.26},
 shaman:{kind:'roots',symbol:'nature',color:'#b8ee89',wind:-5,strike:7,follow:3,head:4,hip:.54,neck:.25}
});
const BRANCH=Object.freeze({
 'assassin.poison':['poison','#a7e977',7,-4],'assassin.execution':['blood','#fb8b80',12,-5],'assassin.bleed':['blood','#f56084',10,-4],
 'destroyer.fists':['axe','#ffdd8f',9,-4],'destroyer.greatsword':['axe','#ffc27e',12,-3],'destroyer.wand_shield':['arcane','#a8ccf6',6,-2],
 'dragonkin.black_dragon':['moon','#b09ae8',10,3],'dragonkin.fire_dragon':['fireball','#ffa15c',10,5],'dragonkin.ice_dragon':['ice-bolt','#a9eaff',8,-3],
 'bishop.buffs':['arcane','#ffe1a3',-6,-3],'bishop.healing':['nature','#c5f3b2',-5,-3],'bishop.exorcism':['lightning','#fff0ad',-8,-4],
 'duelist.dual_swords':['axe','#e4d7ff',11,-4],'duelist.rapier':['lightning','#e4f8ff',9,-3],'duelist.sword_shield':['axe','#f2ca8b',6,-2],
 'elemental.darkness':['moon','#c8a9ff',-10,-4],'elemental.water':['ice-bolt','#86dbfc',-7,-3],'elemental.earth':['nature','#cbb37c',-6,-3],
 'shaman.dark_gods':['skull','#c0a3ed',9,4],'shaman.nature':['nature','#abdf8b',7,4],'shaman.spirits':['arcane','#c3f5d9',-6,-3]
});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const finite=(x,f=0)=>Number.isFinite(Number(x))?Number(x):f;
function effectProfile(classId,branch){const x=CLASSES[classId];if(!x)return null;const p=BRANCH[classId+'.'+branch];return p?{...x,symbol:p[0],color:p[1],strike:p[2],head:p[3]}:{...x};}
function profileFor(src,options={}){
 const key=String(src||'').split(/[?#]/)[0].split('/').pop()?.replace(/\.[^.]+$/,'')||'';
 const hero=!!options.hero;let bounds=BOUNDS[key],who=options.classId||key.match(/(?:female|male)-([a-z]+)/)?.[1];
 if(hero&&!bounds)return null;
 // Only humanoid morphologies are safe without hand-annotated creature anatomy.
 if(!hero&&(!['tank','melee','ranged','healer','poison','saboteur','caster','boss'].includes(options.morphology)||/wolf|spider|wyrm|imp|beast|bat|hound|slime/i.test(key)))return null;
 if(!bounds)bounds=[10,4,90,96]; 
 const [left,top,right,bottom]=bounds,span=right-left,height=bottom-top;
 if(span<15||height<35)return null;
 if(hero&&HERO_GEOMETRY[key]){
  const [cx,hip,neck,headLeft,headRight]=HERO_GEOMETRY[key],arm=RELEASED_ARM_PROFILES.has(key)?ARMS[key]:null;
  const weapon=!arm&&!EXTRA_LIMBS[key]?.some(l=>l.fullCut)&&WEAPON_STRIPS[key]?{points:WEAPON_STRIPS[key]}:null;
  return {cx,hip,neck,headLeft,headRight,bottom,hero,key,heroGeometry:true,arm,weapon,limbs:EXTRA_LIMBS[key]||[],...(COAT_TAILS[key]?{clothTail:COAT_TAILS[key]}:{})};
 }
 const x=CLASSES[who]||{hip:.54,neck:.24},cx=(left+right)/2;
 // Staff/shield silhouettes extend laterally. Only the central hood/head is 
 // isolated; outer pixels are owned by the torso, never independently severed.
 const hip=clamp(top+height*x.hip,40,75),neck=clamp(top+height*x.neck,12,hip-14);
 const headWidth=clamp(span*.23,18,38);
 return {cx,hip,neck,headLeft:cx-headWidth/2,headRight:cx+headWidth/2,bottom,hero,key,arm:hero&&RELEASED_ARM_PROFILES.has(key)?ARMS[key]:null};
}
// Small authored angles stay within the inspected weapon-hand masks.
// Different preparation/contact/recovery beats are not shared across every
// weapon: quick dagger/rapier thrusts, alternating cuts and heavy swings.
const ARM_BEATS=Object.freeze({
 'assassin.bleed':[[.20,-8],[.39,11],[.55,-4],[.68,9],[.82,3]],
 'assassin.poison':[[.16,-5],[.36,8],[.57,5],[.73,2]],
 'assassin.execution':[[.27,-10],[.55,13],[.73,6]],
 'duelist.dual_swords':[[.22,-7],[.39,12],[.57,-5],[.72,10]],
 'duelist.rapier':[[.18,-4],[.35,7],[.50,9],[.70,2]],
 'duelist.sword_shield':[[.23,-5],[.47,9],[.76,3]],
 'destroyer.greatsword':[[.28,-10],[.55,13],[.78,5]],
 'destroyer.fists':[[.17,-6],[.35,11],[.57,5],[.70,1]],
 'destroyer.wand_shield':[[.20,-3],[.45,7],[.72,2]],
 'bishop.buffs':[[.25,4],[.46,-5],[.68,-2]],'bishop.healing':[[.30,6],[.51,-4],[.75,-1]],'bishop.exorcism':[[.24,4],[.43,-8],[.67,-3]],
 'dragonkin.black_dragon':[[.27,-8],[.50,10],[.76,3]],'dragonkin.fire_dragon':[[.23,-8],[.47,12],[.72,4]],'dragonkin.ice_dragon':[[.24,-5],[.49,8],[.78,1]],
 'elemental.darkness':[[.26,6],[.48,-11],[.73,-3]],'elemental.earth':[[.30,-6],[.55,9],[.80,3]],'elemental.water':[[.20,4],[.37,-7],[.56,6],[.76,2]],
 'shaman.dark_gods':[[.28,-7],[.53,10],[.78,4]],'shaman.nature':[[.24,4],[.50,-6],[.75,-2]],'shaman.spirits':[[.23,5],[.45,-8],[.70,-3]],
 assassin:[[.21,-7],[.41,12],[.68,3]],duelist:[[.22,-7],[.44,11],[.71,3]],destroyer:[[.27,-10],[.52,13],[.77,5]],
 bishop:[[.28,-4],[.49,8],[.71,2]],dragonkin:[[.24,-8],[.46,12],[.73,4]],elemental:[[.25,-5],[.49,10],[.72,5]],shaman:[[.27,-7],[.51,10],[.76,3]]
});
const transform=(deg,x=0,y=0)=>deg||x||y?'translate('+x+'%, '+y+'%) rotate('+deg+'deg)':'none';
// Timing of anticipation/contact/follow-through and the actual upper body
// angles differ for every class/discipline. Values stay in the local rig;
// boots never translate, and asymmetric staff silhouettes use less travel.
const HERO_STYLE=Object.freeze({
 assassin:[.18,.38,.72,-7,11,3,1.3,1], 'assassin.bleed':[.14,.33,.79,-6,9,3,1.1,2], 'assassin.poison':[.18,.39,.70,-4,8,2,1.6,0], 'assassin.execution':[.29,.55,.80,-10,12,5,1.2,0],
 bishop:[.28,.51,.76,4,-6,-2,-.6,0], 'bishop.buffs':[.31,.53,.78,5,-4,-1,-.4,0], 'bishop.healing':[.32,.56,.81,4,-5,1,-.3,0], 'bishop.exorcism':[.23,.46,.74,5,-9,-3,-.9,0],
 dragonkin:[.25,.48,.75,-6,10,3,1.0,0], 'dragonkin.black_dragon':[.31,.53,.79,-7,10,4,.9,0], 'dragonkin.fire_dragon':[.27,.49,.76,-8,12,4,1.2,0], 'dragonkin.ice_dragon':[.22,.47,.79,-5,8,1,.6,0],
 destroyer:[.28,.53,.80,-8,10,3,1.3,0], 'destroyer.fists':[.15,.35,.72,-7,10,3,1.5,2], 'destroyer.greatsword':[.34,.59,.84,-10,12,5,1.3,0], 'destroyer.wand_shield':[.20,.46,.74,-4,7,2,.6,0],
 duelist:[.16,.37,.70,-5,9,-2,1.6,0], 'duelist.dual_swords':[.15,.34,.76,-7,10,-3,1.3,2], 'duelist.rapier':[.17,.40,.73,-3,7,1,1.9,0], 'duelist.sword_shield':[.22,.45,.77,-5,7,2,.9,0],
 elemental:[.29,.52,.78,4,-8,-2,-.6,0], 'elemental.darkness':[.32,.55,.80,6,-10,-3,-.8,0], 'elemental.earth':[.32,.59,.83,-6,7,3,.8,0], 'elemental.water':[.20,.40,.75,3,-7,2,-.5,1],
 shaman:[.27,.51,.78,-5,7,3,.8,0], 'shaman.dark_gods':[.31,.55,.80,-7,10,4,.9,0], 'shaman.nature':[.26,.50,.78,4,-6,-1,-.4,0], 'shaman.spirits':[.24,.47,.77,5,-8,-2,-.6,0]
});
function heroPoseFrames(classId,mode,branch,options={}){
 const p=effectProfile(classId,branch),key=classId+'.'+branch,
  [windAt,hitAt,settleAt,wind,contact,follow,reach,series]=HERO_STYLE[key]||HERO_STYLE[classId];
 const step=(o,deg,x=0,y=0)=>({offset:o,transform:transform(deg,x,y)}),zero=()=>step(0,0),end=()=>step(1,0),
  light=['assassin','duelist'].includes(classId),heavy=['destroyer','dragonkin'].includes(classId),caster=['bishop','elemental','shaman'].includes(classId),
  rigid=options.rigid ? .82 : 1,side=options.armSide==='left'?-1:1,torso=(o,deg,x=0,y=0)=>step(o,clamp(deg*rigid,-11,11),x*rigid,y),arm=(o,deg)=>step(o,clamp(deg*side,-14,14));
 const pair=(torsoKeys,headKeys,armKeys)=>({torso:[zero(),...torsoKeys,end()],head:[zero(),...headKeys,end()],arm:[zero(),...armKeys,end()]});
 if(mode==='idle')return pair(
  [torso(.30,caster?1.1:heavy?.65:1.55,0,-.35),torso(.57,-.55,0,.1),torso(.82,.3,0,-.1)],
  [step(.36,caster?-1.5:light?2.2:1.2,0,-.1),step(.63,-.65),step(.84,.25)],
  [arm(.34,light?2.8:heavy?1.1:1.7),arm(.64,-.8)]);
 if(mode==='evade')return pair(
  [torso(.16,-4,-.3,.5),torso(.35,light?-11:heavy?-7:-9,-1.7,1.8),torso(.59,-5,-.6,.6),torso(.83,1,0,0)],
  [step(.20,3,-.3,.5),step(.40,light?8:6,-.4,.9),step(.67,2,0,.2)],
  [arm(.18,-4),arm(.39,-11),arm(.70,-3)]);
 if(mode==='hit'){
  const impact=options.impact==='heavy'?1.35:1;
  return pair(
   [torso(.14,(heavy?-3:-5)*impact,-.7*impact,.3),torso(.31,(light?-8:heavy?-5:-7)*impact,-1.1*impact,.8*impact),torso(.58,2,.3,0),torso(.80,-1)],
   [step(.23,4*impact,0,.1),step(.42,(heavy?4:6)*impact,-.3,.4),step(.71,-1)],
   [arm(.18,-3*impact),arm(.36,-6*impact),arm(.67,2)]);
 }
 if(mode==='block')return pair(
  [torso(.19,heavy?-3:-5,-.4,.4),torso(.40,heavy?-6:-7,-.6,1),torso(.66,-4,-.2,.5),torso(.85,1)],
  [step(.23,3,0,.3),step(.47,5,0,.6),step(.74,1)],
  [arm(.20,-7),arm(.43,-11),arm(.68,-6)]);
 // The accepted card's presentation kind changes the pose, not its effect.
 if(mode==='support-heal')return pair(
  [torso(.18,-2,-.25,.25),torso(.43,4,0,-.8),torso(.66,2,.15,-.35),torso(.86,-.7)],
  [step(.20,3,0,.4),step(.46,-5,0,-.6),step(.74,-1)],
  [arm(.18,-3),arm(.44,8),arm(.69,4)]);
 if(mode==='support-ward')return pair(
  [torso(.18,-3,-.25,.6),torso(.39,-7,-.6,.9),torso(.64,-5,-.4,.4),torso(.85,1)],
  [step(.23,3,0,.35),step(.46,2,0,.25),step(.76,-1)],
  [arm(.20,-7),arm(.42,-12),arm(.69,-5)]);
 if(mode==='support-buff')return pair(
  [torso(.20,caster?3:-3,-.3,.4),torso(.46,caster?-5:5,.3,-.6),torso(.70,caster?1:2,.1,-.15),torso(.87,-1)],
  [step(.23,-3),step(.49,caster?-4:4,0,-.3),step(.76,1)],
  [arm(.21,caster?4:-5),arm(.48,caster?-10:9),arm(.76,2)]);
 if(mode==='support')return pair(
  [torso(.20,caster?3:-3,-.2,.3),torso(.43,caster?-5:4,caster?-.3:.4,-.6),torso(.67,caster?-3:2,0,-.2),torso(.84,1)],
  [step(.26,-2,0,.1),step(.48,caster?-4:3,0,-.2),step(.76,1)],
  [arm(.23,caster?5:-4),arm(.48,caster?-8:7),arm(.75,2)]);
 const strength=mode==='ultimate'?1.13:mode==='finisher'?1.08:1;
 const torsoKeys=[torso(windAt,wind*strength,-.5,.4),torso(hitAt,contact*strength,reach,-1)];
 if(series){
  const turn=hitAt+(settleAt-hitAt)*.36,second=hitAt+(settleAt-hitAt)*.73;
  torsoKeys.push(torso(turn,series===2?-3:2,.25,.3),torso(second,contact*.75,reach*.72,-.55));
 }
 torsoKeys.push(torso(settleAt,follow*strength,reach*.36,-.25),torso(Math.min(.96,settleAt+(1-settleAt)*.55),-.8,0,0));
 const headKeys=[step(Math.min(windAt+.04,hitAt-.03),-p.head*.55,0,.1),step(hitAt+.025,p.head*.95,.2,-.25),step(settleAt+.02,p.head*.25,.05,0)];
 const beats=ARM_BEATS[key]||ARM_BEATS[classId]||[[.25,-5],[.5,9],[.75,3]];
 return pair(torsoKeys,headKeys,beats.map(([offset,rotation])=>arm(offset,rotation*strength)));
}
function poseFrames(classId,mode,branch,enemy=false,options={}){
 if(!enemy&&CLASSES[classId])return heroPoseFrames(classId,mode,branch,options);
 const p=effectProfile(classId,branch)||{wind:-4,strike:6,follow:2,head:-2};
 const dir=enemy?-1:1, frame=(offset,deg,x,y)=>({offset,transform:transform(deg*dir,x*dir,y)});
 // Shoulder/waist lean with grounded boots; no whole-sprite slide or false hit.
 if(mode==='evade')return {torso:[frame(0,0,0,0),frame(.16,-5,-.4,.4),frame(.36,-11,-1.7,1.4),frame(.66,-4,-.6,.4),frame(1,0,0,0)],head:[frame(0,0,0,0),frame(.22,4,-.3,1),frame(.43,9,-.6,1.4),frame(.72,2,0,.2),frame(1,0,0,0)],arm:[frame(0,0,0,0),frame(.18,-3,0,0),frame(.43,-12,.2,.4),frame(.75,-3,0,0),frame(1,0,0,0)]};
 if(mode==='hit')return {torso:[frame(0,0,0,0),frame(.23,-4,-1,1),frame(.58,2,0,0),frame(1,0,0,0)],head:[frame(0,0,0,0),frame(.28,4,0,0),frame(.62,-1,0,0),frame(1,0,0,0)],arm:[frame(0,0,0,0),frame(.23,-3,0,0),frame(.67,2,0,0),frame(1,0,0,0)]};
 const t=enemy?Math.min(7,Math.abs(p.strike)):p.strike;
 const beats=!enemy&&(ARM_BEATS[classId+'.'+branch]||ARM_BEATS[classId])||[[.24,-9],[.48,13],[.72,4]];
 return {torso:[frame(0,0,0,0),frame(.24,p.wind*.72,-.5,.4),frame(.48,t*.72,1.3,-1),frame(.7,p.follow*.7,.6,-.4),frame(1,0,0,0)],
 head:[frame(0,0,0,0),frame(.28,-p.head*.5,0,0),frame(.51,p.head*.8,.25,-.2),frame(.76,p.head*.3,.1,0),frame(1,0,0,0)],arm:[frame(0,0,0,0),...beats.map(([offset,rotation])=>frame(offset,rotation,0,0)),frame(1,0,0,0)]};
}
// Keyframe-local curves: start a deliberate anticipation, accelerate into
// contact and ease the weight back to neutral. Preserve every authored offset.
function easeTrack(keys,mode){
 const soft='cubic-bezier(.36,0,.24,1)',drive='cubic-bezier(.48,.04,.82,.62)',settle='cubic-bezier(.12,.78,.28,1)',snap='cubic-bezier(.10,.74,.24,1)';
 return keys.map((key,i)=>{
  if(i===keys.length-1)return {...key};
  const easing=mode==='hit'||mode==='block'||mode==='evade'?i===0?snap:settle:mode==='idle'||mode==='intro'||mode==='phase'||mode.startsWith('support')?soft:i===0?soft:i===1?drive:keys.length>=7&&i===3?drive:settle;
  return {...key,easing};
 });
}
const active=new Map(),CAP=2;let serial=0,painted=0,lastHost=null,idleBattle=null,idleRound=-1,idleTimer=0;
 // Three independent actor controllers share the same two local rig slots.
 // Idle and intro never evict a real action; a fresh equally important receipt
 // may release the oldest slot, restoring that source before painting another.
 const slots=new Map();let slotSerial=0;
 function claimSlot(owner,priority=2,evict=()=>{}){
  if(!owner)return null;
  const old=slots.get(owner);
  if(old){slots.delete(owner);try{old.evict()}catch(_){}}
  if(slots.size>=CAP){
   const victim=[...slots.values()].sort((a,b)=>a.priority-b.priority||a.order-b.order)[0];
   if(!victim||victim.priority>priority)return null;
   slots.delete(victim.owner);try{victim.evict()}catch(_){}
  }
  const token={owner,order:++slotSerial};
  slots.set(owner,{owner,order:token.order,priority,evict,token});
  return token;
 }
 function releaseSlot(token){if(token&&slots.get(token.owner)?.token===token)slots.delete(token.owner);}
 function slotStatus(){return {active:slots.size,cap:CAP,priorities:[...slots.values()].map(s=>s.priority)};}
 // Event serials are authoritative per live sprite. Ignore duplicate/out-of-order
 // receipts and invalidate a pending decode whenever a newer receipt wins.
 const latestReceipts=new WeakMap(),decodeTickets=new WeakMap();let receiptEpoch=0;
 function acceptActorReceipt(img,eventId,retry=false){
  if(!img||eventId==null)return true;
  const previous=latestReceipts.get(img);
  if(retry)return previous===eventId;
  if(previous===eventId||previous!=null&&Number.isFinite(Number(previous))&&Number.isFinite(Number(eventId))&&Number(eventId)<=Number(previous))return false;
  latestReceipts.set(img,eventId);return true;
 }
const selector='#tbRpg .tb-perspective-pve .new-hero-stage-img,#tbRpg .tb-perspective-pve .new-enemy-img';
const motion=w.matchMedia?.('(prefers-reduced-motion: reduce)');
const blocked=()=>!d||d.hidden||motion?.matches||d.body?.matches('.tbp-low-effects,.tbv2199-low')||w.TowerboundRework?.state?.account?.settings?.disable_particles===true||typeof w.Element?.prototype.animate!=='function';
const FREEZE_KEYS=['animation-name','translate','scale','rotate'];
function freezeSource(img){return FREEZE_KEYS.map(key=>{const before=[key,img.style.getPropertyValue(key),img.style.getPropertyPriority(key)];img.style.setProperty(key,'none','important');return before;});}
function thawSource(img,values){for(const [key,value,priority] of values||[]){if(value)img.style.setProperty(key,value,priority);else img.style.removeProperty(key);}}
function stop(img){const a=active.get(img);if(!a)return;active.delete(img);releaseSlot(a.lease);clearTimeout(a.timer);a.clips.forEach(c=>{try{c.cancel()}catch(_){}});a.node.remove();img.classList.remove('tb-aaa-segment-original');thawSource(img,a.frozen);if(a.opacityValue)img.style.setProperty('opacity',a.opacityValue,a.opacityPriority);else img.style.removeProperty('opacity');}
function stopActor(img){if(!img)return;decodeTickets.delete(img);stop(img);}
function cancelIdle(){if(idleTimer)clearTimeout(idleTimer);idleTimer=0;}
function clear(){cancelIdle();receiptEpoch++;for(const img of [...active.keys()])stop(img);if(d?.hidden||blocked())disposeAssassinAtlas();}
function prune(){for(const [img,a] of active)if(!img.isConnected||img.parentElement!==a.parent||img.src!==a.requestedSrc||img.currentSrc&&img.currentSrc!==a.source)stopActor(img);}
function objectRect(img,parent){
 const r=img.getBoundingClientRect(),p=parent.getBoundingClientRect(),iw=img.naturalWidth,ih=img.naturalHeight;
 if(!iw||!ih||r.width<=0||r.height<=0||p.width<=0||p.height<=0)return null;
 const scale=Math.min(r.width/iw,r.height/ih),width=iw*scale,height=ih*scale;
 const pos=w.getComputedStyle(img).objectPosition.split(/\s+/),pct=(v)=>v==='left'||v==='top'?0:v==='right'||v==='bottom'?1:v?.endsWith('%')?clamp(parseFloat(v)/100,0,1):.5;
 const x=(r.left-p.left)+(r.width-width)*pct(pos[0]),y=(r.top-p.top)+(r.height-height)*pct(pos[1]||pos[0]);
 return [x,y,width,height].every(Number.isFinite)&&width>18&&height>32?{x,y,width,height}:null;
}
// Only the approved base rear portrait and an accepted damage swing may use
// the registered 3D-rendered sprite sequence; all other roles keep their rig.
const ASSASSIN_SOURCE='assets/characters/rear/male-assassin.webp';
const ASSASSIN_ATLAS='./assets/characters/rear/motion/male-assassin-v1/manifest.json';
function approvedAssassinSource(source,stage,detail){
 return typeof source==='string'&&new RegExp('(?:^|/)'+ASSASSIN_SOURCE.replaceAll('.','\\.')+'(?:[?#].*)?$').test(source)
  &&stage?.heroRear==='true'&&stage.heroClass==='assassin'&&stage.heroGender==='male'&&!stage.heroBranch
  &&detail?.className==='tb-attack-assassin'&&Number.isSafeInteger(detail.eventId)&&detail.eventId>0&&Number.isSafeInteger(detail.impactId)&&detail.impactId>0
  &&Number.isFinite(Number(detail.elapsed||0))&&Number(detail.elapsed||0)>=0&&Number(detail.elapsed||0)<=80;
}
function assassinAtlasBox(box,m){
 if(!box||!m?.source||!Array.isArray(m.crop)||!Array.isArray(m.renderPivot)||!Array.isArray(m.source.pivot))return null;
 const [cx,cy,x1,y1]=m.crop,[rx,ry]=m.renderPivot,[sx,sy]=m.source.pivot,scale=box.width/m.source.width,ratio=scale/m.sourceToRenderScale;
 const result={x:box.x+(sx-(rx-cx)/m.sourceToRenderScale)*scale,y:box.y+(sy-(ry-cy)/m.sourceToRenderScale)*scale,width:(x1-cx)*ratio,height:(y1-cy)*ratio};
 return scale>0&&[box.height,result.x,result.y,result.width,result.height].every(Number.isFinite)&&box.height>0&&result.width>0&&result.height>0?result:null;
}
function assassinAtlasFrame(m,elapsed){
 if(!Number.isFinite(elapsed)||elapsed<0)return null;
 const frame=m.active[0]+Math.floor(elapsed*m.frameRate/1000);
 return frame<=m.active[1]?frame:null;
}
// Six compressed lossless pages; keep at most a current and a lookahead
// decoded page. Preload only in a live eligible male base Assassin scene.
const ASSASSIN_SOURCE_SHA='d350ec517fa773d41337b88389c2c5720c55a5242a2ccf5bdbacaac8432a702c';
const ASSASSIN_APPROVED_MP4='730ad51d9a03221a70bffd5df5d9ec54be472f2e267d0c5487498105f95c9f0a';
const atlasBase=ASSASSIN_ATLAS.slice(0,ASSASSIN_ATLAS.lastIndexOf('/')+1);
let assassinAtlas=null,lastAssassinAtlasReceipt=0,atlasPainted=0;
function baseAssassin(img){
 const stage=img?.parentElement?.dataset;
 return stage?.heroRear==='true'&&stage.heroClass==='assassin'&&stage.heroGender==='male'&&!stage.heroBranch&&new RegExp('(?:^|/)'+ASSASSIN_SOURCE.replaceAll('.','\\.')+'(?:[?#].*)?$').test(img.currentSrc||img.src||'');
}
function validAssassinAtlas(m){
 if(m?.schemaVersion!==1||m.source?.path!==ASSASSIN_SOURCE||m.source.sha256!==ASSASSIN_SOURCE_SHA||m.source.width!==680||m.source.height!==872||m.approvedMP4SHA256!==ASSASSIN_APPROVED_MP4||m.frameRate!==30||m.active?.join(',')!=='20,66'||m.crop?.join(',')!=='90,98,386,418'||m.canvas?.join(',')!=='512,512'||m.pages?.length!==6||m.frames?.length!==120||!Number.isFinite(m.sourceToRenderScale)||m.sourceToRenderScale<=0)return false;
 if(!assassinAtlasBox({x:0,y:0,width:680,height:872},m))return false;
 if(!m.pages.every((page,i)=>page.page===i&&page.file==='assassin-native-0'+i+'.webp'&&page.width===900&&page.height===(i===5?648:972)&&Number.isSafeInteger(page.bytes)&&page.bytes>0&&page.bytes<=500000))return false;
 return m.frames.every((f,i)=>f.sourceFrame===i+1&&Number.isInteger(f.page)&&f.page>=0&&f.page<m.pages.length&&Number.isInteger(f.x)&&Number.isInteger(f.y)&&f.x>=0&&f.y>=0&&f.w===296&&f.h===320&&f.x+f.w<=m.pages[f.page].width&&f.y+f.h<=m.pages[f.page].height);
}
function closeAtlasPage(image){try{image?.close?.();if(image?.tagName==='IMG')image.src='';}catch(_){}}
function disposeAssassinAtlas(){
 const a=assassinAtlas;if(!a)return;assassinAtlas=null;a.disposed=true;a.controller.abort();for(const image of a.decoded.values())closeAtlasPage(image);a.decoded.clear();
}
async function decodeAtlasPage(a,index){
 if(a.disposed||index<0||index>=a.manifest.pages.length||a.decoded.has(index))return a.decoded.get(index);
 if(a.pending.has(index))return a.pending.get(index);
 const promise=(async()=>{
  let image;
  try{
   const blob=a.blobs[index];if(!blob)return null;
   if(typeof w.createImageBitmap==='function')image=await w.createImageBitmap(blob);
   else{const url=w.URL.createObjectURL(blob);try{image=new w.Image();image.src=url;await image.decode();}finally{w.URL.revokeObjectURL(url);}}
   const page=a.manifest.pages[index];if(a.disposed||image.width!==page.width||image.height!==page.height||!a.wanted.has(index)){closeAtlasPage(image);return null;}
   a.decoded.set(index,image);return image;
  }catch(_){closeAtlasPage(image);return null;}
 })();
 a.pending.set(index,promise);try{return await promise;}finally{a.pending.delete(index);}
}
function keepAtlasPages(a,index){
 a.wanted=new Set([index,index+1].filter(i=>i<a.manifest.pages.length));
 for(const [i,image] of a.decoded)if(!a.wanted.has(i)){a.decoded.delete(i);closeAtlasPage(image);}
 for(const i of a.wanted)if(!a.decoded.has(i))void decodeAtlasPage(a,i);
}
function warmAssassinAtlas(){
 if(assassinAtlas||blocked()||typeof w.fetch!=='function'||typeof w.AbortController!=='function')return;
 const a={controller:new w.AbortController(),disposed:false,manifest:null,blobs:[],decoded:new Map(),pending:new Map(),wanted:new Set(),failed:false};assassinAtlas=a;
 (async()=>{
  try{
   const raw=await w.fetch(ASSASSIN_ATLAS,{signal:a.controller.signal});if(!raw.ok)throw Error('atlas manifest');
   const m=await raw.json();if(!validAssassinAtlas(m)||a.disposed)throw Error('atlas format');
   a.manifest=m;a.blobs=await Promise.all(m.pages.map(async page=>{const response=await w.fetch(atlasBase+page.file,{signal:a.controller.signal});if(!response.ok)throw Error('atlas page');const blob=await response.blob();if(blob.size!==page.bytes)throw Error('atlas bytes');return blob;}));
   if(a.disposed)return;keepAtlasPages(a,m.frames[m.active[0]-1].page);
  }catch(_){if(!a.disposed)a.failed=true;}
 })();
}
function assassinAtlasReady(){
 const a=assassinAtlas;return !!(a&&!a.failed&&a.manifest&&a.decoded.has(0)&&a.decoded.has(1));
}
function attachAssassinAtlas(img,detail){
 const a=assassinAtlas;
 if(!assassinAtlasReady()||!img?.isConnected||!img.complete||img.naturalWidth!==a.manifest.source.width||img.naturalHeight!==a.manifest.source.height)return false;
 prune();stop(img);const parent=img.parentElement;if(!parent)return false;
 const lease=claimSlot(img,2,()=>stop(img));if(!lease)return false;
 const frozen=freezeSource(img),node=d.createElement('span'),canvas=d.createElement('canvas');
 let box,ctx;
 try{box=assassinAtlasBox(objectRect(img,parent),a.manifest);ctx=canvas.getContext('2d',{alpha:true});}catch(_){}
 if(!box||!ctx){thawSource(img,frozen);releaseSlot(lease);return false;}
 canvas.width=296;canvas.height=320;canvas.className='tb-aaa-assassin-atlas-canvas';canvas.setAttribute('aria-hidden','true');
 canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none;';
 node.className='tb-aaa-motion-rig tb-aaa-assassin-prerender';node.setAttribute('aria-hidden','true');
 Object.assign(node.style,{left:box.x+'px',top:box.y+'px',width:box.width+'px',height:box.height+'px',zIndex:w.getComputedStyle(img).zIndex||'2'});
 Object.assign(node.dataset,{rigMode:'prerendered-3d',rigDirector:'atlas-30fps',rigPose:'attack',rigClass:'assassin',rigTechnique:'attack',rigEvent:String(detail.eventId),rigImpactReceipt:String(detail.impactId)});
 const draw=frame=>{
  const f=a.manifest.frames[frame-1],page=a.decoded.get(f.page);if(!page)return false;
  ctx.clearRect(0,0,canvas.width,canvas.height);ctx.drawImage(page,f.x,f.y,f.w,f.h,0,0,canvas.width,canvas.height);node.dataset.atlasFrame=String(frame);return true;
 };
 const first=a.manifest.active[0];
 try{if(!draw(first))throw Error('missing first frame');}catch(_){thawSource(img,frozen);releaseSlot(lease);return false;}
 node.append(canvas);parent.append(node);
 const opacityValue=img.style.getPropertyValue('opacity'),opacityPriority=img.style.getPropertyPriority('opacity'),source=img.currentSrc||img.src;
 img.classList.add('tb-aaa-segment-original');img.style.setProperty('opacity','0','important');
 const track={node,clips:[],timer:0,lease,frozen,opacityValue,opacityPriority,source,requestedSrc:img.src,parent};active.set(img,track);painted++;atlasPainted++;
 lastAssassinAtlasReceipt=detail.eventId;let raf=0,last=first,page=0;const start=w.performance.now();
 const cancel=()=>{if(raf)w.cancelAnimationFrame(raf);raf=0;canvas.width=canvas.height=0;if(!a.disposed)keepAtlasPages(a,0);};
 track.clips.push({cancel});
 const tick=()=>{
  if(active.get(img)!==track)return;
  if(blocked()||a.disposed||!img.isConnected||img.parentElement!==parent||img.src!==track.requestedSrc||img.currentSrc&&img.currentSrc!==source){stopActor(img);return;}
  const elapsed=w.performance.now()-start,frame=assassinAtlasFrame(a.manifest,elapsed),settled=a.manifest.active[1];
  // A busy compositor may skip frames. Never restart or extend the authored
  // motion; look ahead to the page for the current time, preserving the last
  // good paint while its async bitmap resolves. Show the final settled frame
  // once if a slow refresh skipped it, then restore the native source.
  if(frame===null){
   if(last!==settled){const f=a.manifest.frames[settled-1];try{if(a.decoded.has(f.page)&&draw(settled)){last=settled;raf=w.requestAnimationFrame(tick);return;}}catch(_){}}
   stopActor(img);return;
  }
  if(frame!==last){try{
   const next=a.manifest.frames[frame-1].page;
   if(next!==page){page=next;keepAtlasPages(a,page);}
   if(draw(frame)){last=frame;
    // Approved atlas source frame 34 is the first visibly forward dagger
    // strike after the rear wind-up (frames 30-33). A skipped paint releases
    // at the first actually drawn contact-or-later frame, never early.
    if(frame>=34)emitAnimatedContact(track,detail.eventId,'atlas-30fps',frame);
   }
  }catch(_){stopActor(img);return;}}
  raf=w.requestAnimationFrame(tick);
 };
 raf=w.requestAnimationFrame(tick);track.timer=setTimeout(()=>{if(active.get(img)===track)stopActor(img);},Math.ceil((a.manifest.active[1]-first+1)*1000/a.manifest.frameRate)+100);
 return true;
}
const px=v=>Math.round(v*100)/100+'%';
const pair=p=>px(p[0])+' '+px(p[1]);
const polygon=points=>'polygon('+points.map(pair).join(',')+')';
function armHolePoints(arm){
 // Cut away original arm pixels below the shoulder pivot. A narrow proximal
 // overlap keeps the natural attachment hidden inside the shoulder armour.
 const line=arm.pivot[1]+1.4,source=arm.points,out=[];
 for(let i=0;i<source.length;i++){
  const a=source[i],b=source[(i+1)%source.length],ain=a[1]>=line,bin=b[1]>=line;
  if(ain)out.push(a);if(ain!==bin){const t=(line-a[1])/(b[1]-a[1]);out.push([a[0]+(b[0]-a[0])*t,line]);}
 }
 return out.length>=3?out:null;
}
function cutHoles(polygons){const valid=polygons.filter(p=>p?.length>=3);if(!valid.length)return null;const shape='polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,'+valid.map(p=>p.map(pair).join(',')+','+pair(p[0])+',0% 0%').join(',')+')';return w.CSS?.supports?.('clip-path',shape)?shape:null;}
function armHole(arm){return cutHoles([armHolePoints(arm)]);}
function weaponHole(weapon){
 const points=weapon?.points;if(!points||points.length<4)return null;
 const shape='polygon(evenodd,0% 0%,100% 0%,100% 100%,0% 100%,0% 0%,'+points.map(pair).join(',')+','+pair(points[0])+',0% 0%)';
 return w.CSS?.supports?.('clip-path',shape)?shape:null;
}
function makeLayer(parent,src,cls,mask,origin,cut){
 const n=d.createElement(cut?'span':'i');n.className='tb-aaa-motion-part '+cls;
 n.style.clipPath=mask;n.style.transformOrigin=origin;parent.append(n);
 let art=n;
 if(cut){art=d.createElement('i');art.className='tb-aaa-motion-part tb-aaa-motion-cut';art.style.clipPath=cut;n.append(art);}
 art.style.backgroundImage='url("'+String(src).replace(/["\\\r\n]/g,'')+'")';return n;
}
function attach(img,profile,priority=2,clothFollow=false){
 if(blocked()||!img?.isConnected||!img.complete||!img.naturalWidth)return null;
 prune();stop(img);
 while(active.size>=CAP)stop(active.keys().next().value);
 const parent=img.parentElement;if(!parent)return null;
 const lease=claimSlot(img,priority,()=>stop(img));if(!lease)return null;
 const node=d.createElement('span');node.className='tb-aaa-motion-rig';node.setAttribute('aria-hidden','true');node.dataset.rigMode='articulated';node.dataset.rigSerial=String(++serial);
 // Freeze the source pose while measuring the sprite's true object-fit bounds.
 // Restore it immediately if this image does not have measurable geometry.
 img.classList.add('tb-aaa-segment-original');const frozen=freezeSource(img);
 let box=null;try{box=objectRect(img,parent)}catch(_){}if(!box){img.classList.remove('tb-aaa-segment-original');thawSource(img,frozen);releaseSlot(lease);return null;}
 Object.assign(node.style,{left:box.x+'px',top:box.y+'px',width:box.width+'px',height:box.height+'px',zIndex:w.getComputedStyle(img).zIndex||'2'});
 const source=img.currentSrc||img.src,p=profile,h=px(p.hip),n=px(p.neck),l=px(p.headLeft),r=px(p.headRight),overlap=px(Math.max(0,p.hip-(p.heroGeometry?4:2.8))),baseHole=p.arm?armHolePoints(p.arm):p.weapon?p.weapon.points:null,limbs=[...(p.limbs||[]),...(clothFollow&&p.clothTail?[p.clothTail]:[])],cut=cutHoles([baseHole,...limbs.map(x=>x.cutPoints||(x.parent==='upper'&&!x.fullCut?armHolePoints(x):x.points))]);
 const low=makeLayer(node,source,'tb-aaa-motion-legs','polygon(0 '+overlap+',100% '+overlap+',100% 100%,0 100%)','50% '+h,cut);
 const upper=d.createElement('span');upper.className='tb-aaa-motion-upper';upper.style.transformOrigin=px(p.cx)+' '+h;node.append(upper);
 // Notched torso preserves both sides of long weapons near the head. Lower
 // band overlaps slightly to prevent a transparent hip seam in contact pose.
 const mask='polygon(0 0,'+l+' 0,'+l+' '+n+','+r+' '+n+','+r+' 0,100% 0,100% '+h+',0 '+h+')';
 makeLayer(upper,source,'tb-aaa-motion-torso',mask,px(p.cx)+' '+h,cut);
 const head=makeLayer(upper,source,'tb-aaa-motion-head','polygon('+l+' 0,'+r+' 0,'+r+' '+px(p.neck+1.5)+','+l+' '+px(p.neck+1.5)+')',px(p.cx)+' '+n);
 const arm=cut&&p.arm?makeLayer(upper,source,'tb-aaa-motion-arm',polygon(p.arm.points),pair(p.arm.pivot)):null;
 const weapon=cut&&p.weapon?makeLayer(upper,source,'tb-aaa-motion-rigid-weapon',polygon(p.weapon.points),px(p.cx)+' '+h):null;
 const extra=cut?limbs.map(l=>({id:l.id,part:makeLayer(l.parent==='upper'?upper:node,source,'tb-aaa-motion-limb tb-aaa-motion-'+l.id,polygon(l.points),pair(l.pivot))})):[];
 if(extra.length)node.dataset.rigMode='articulated-limbs';else if(arm)node.dataset.rigMode='articulated-arm';else if(weapon)node.dataset.rigMode='articulated-weapon';
 parent.append(node);const opacityValue=img.style.getPropertyValue('opacity'),opacityPriority=img.style.getPropertyPriority('opacity');img.style.setProperty('opacity','0','important');const a={node,clips:[],head,upper,low,arm,extra,profileKey:p.key,timer:0,opacityValue,opacityPriority,lease,frozen,source,requestedSrc:img.src,parent};active.set(img,a);painted++;return a;
}
// Local lower-body counterbalance: each visible boot moves slightly around
// the source-pixel shin/ankle pivot, not with the whole sprite.
function limbFrames(id,mode,frames,profileKey=''){
 const key=(offset,deg,x=0,y=0)=>({offset,transform:transform(deg,x,y)});
 if(id==='cloth-tail'&&profileKey==='male-elemental')return profileKey==='male-elemental'&&['attack','ultimate','finisher'].includes(mode)?[key(0,0),key(.31,0),key(.42,.45),key(.68,-1.35),key(.84,-.5),key(.94,.3),key(1,0)]:[key(0,0),key(1,0)];
 if(id==='cloth-tail')return profileKey==='male-duelist'&&['attack','ultimate','finisher'].includes(mode)?[key(0,0),key(.16,0),key(.30,-.6),key(.51,1.8),key(.72,.9),key(.88,-.45),key(1,0)]:[key(0,0),key(1,0)];
 if(id==='grip')return frames.arm;
 if(id==='offhand'){
  // Rear-view assassin: the anatomical left weapon arm draws slightly
  // inward and then rises outward on its own side. Never cross the back
  // or rotate an elbow as if the character faced the camera.
  if(profileKey==='male-assassin'&&['attack','ultimate','finisher'].includes(mode))return [key(0,0),key(.20,-7),key(.42,26),key(.57,19),key(.76,7),key(1,0)];
  return frames.arm.map(f=>({...f,transform:f.transform==='none'?'none':f.transform.replace(/rotate\(([-.0-9]+)deg\)/,(_,v)=>'rotate('+(-Number(v)*.72)+'deg)')}));
 }
 const side=id==='left-boot'?-1:1,attack=['attack','ultimate','finisher'].includes(mode);
 if(mode==='idle')return [key(0,0),key(.4,side*.4),key(.7,-side*.25),key(1,0)];
 if(attack){const pilot=profileKey==='male-assassin';return [key(0,0),key(.24,-side*(pilot?2.5:1.1)),key(.46,side*(pilot?5.8:2.7),side*(pilot?.7:.35),pilot?-.4:-.18),key(.76,side*(pilot?1.4:.7)),key(1,0)];}
 return [key(0,0),key(.32,-side*1.4,0,.2),key(.66,side*.5),key(1,0)];
}
function actorTracks(a,frames,mode){return [[a.upper,frames.torso],[a.head,frames.head],...(a.arm?[[a.arm,frames.arm]]:[]),...a.extra.map(l=>[l.part,limbFrames(l.id,mode,frames,a.profileKey)])];}
// A single GSAP timeline owns the tracks of one accepted hero attack.
// Each class/branch keeps its authored wind-up/contact/follow-through and the
// existing resolver receipt remains authoritative. No tween callback affects
// card damage, queue timing, audio or state. WAAPI remains the local fallback.
const CLASS_EASE=Object.freeze({
 assassin:['power2.out','power4.in','power2.out','sine.out'],
 bishop:['sine.inOut','power1.in','sine.out','sine.inOut'],
 dragonkin:['power2.out','power3.in','power2.out','sine.out'],
 destroyer:['power2.inOut','power4.in','power3.out','power2.out'],
 duelist:['power1.out','expo.in','power2.out','sine.out'],
 elemental:['sine.inOut','power2.in','sine.out','sine.inOut'],
 shaman:['power1.inOut','power2.in','power1.out','sine.inOut']
});
function trackTransform(value){
 if(!value||value==='none')return {xPercent:0,yPercent:0,rotation:0,force3D:false};
 const m=value.match(/^translate\(([-.0-9]+)%, ([-.0-9]+)%\) rotate\(([-.0-9]+)deg\)$/);
 return m?{xPercent:Number(m[1]),yPercent:Number(m[2]),rotation:Number(m[3]),force3D:false}:{xPercent:0,yPercent:0,rotation:0,force3D:false};
}
function attackDirection(classId,branch){
 const p=HERO_STYLE[classId+'.'+branch]||HERO_STYLE[classId];if(!p)return null;
 return {wind:p[0],contact:p[1],follow:p[2],ease:CLASS_EASE[classId]};
}
function holdContactTrack(keys,at,hold){
 if(!hold||at<=0||at>=1)return keys;
 const before=keys.filter(k=>k.offset<at),after=keys.filter(k=>k.offset>at),exact=keys.find(k=>k.offset===at);
 if(!before.length||!after.length)return keys;
 const a=before.at(-1),b=after[0],x=trackTransform(a.transform),y=trackTransform(b.transform),t=(at-a.offset)/(b.offset-a.offset);
 const lerp=(u,v)=>u+(v-u)*t;
 const pose=exact?.transform||transform(lerp(x.rotation,y.rotation),lerp(x.xPercent,y.xPercent),lerp(x.yPercent,y.yPercent));
 return [...before,{offset:at,transform:pose},{offset:at+hold,transform:pose},...after.map(k=>({...k,offset:at+hold+(k.offset-at)*(1-at-hold)/(1-at)}))];
}
// Emits only a presentation receipt when the actual authored attack reaches
// contact. No resolver callbacks, damage, input timing or persisted state.
function emitAnimatedContact(a,eventId,director,atlasFrame=null){
 if(!a?.node?.isConnected||a.contactEmitted||eventId==null||blocked())return false;
 a.contactEmitted=true;
 try{a.node.dispatchEvent(new CustomEvent('tb:combat-contact',{detail:{eventId,director,atlasFrame,at:w.performance.now()}}));}catch(_){}
 return true;
}
function stageAttack(a,frames,mode,classId,branch,duration,elapsed,eventId,impactHoldMs){
 const gsap=w.gsap,dir=attackDirection(classId,branch);
 if(eventId==null||!dir||!gsap?.timeline)return false;
 const seconds=duration/1000,hold=Math.min(.085,clamp(finite(impactHoldMs,42),20,60)/duration);let timeline;
 try{
  timeline=gsap.timeline({paused:true,data:'tb-attack-receipt',smoothChildTiming:false,autoRemoveChildren:false});
  timeline.addLabel('wind-up',dir.wind*seconds).addLabel('contact',dir.contact*seconds).addLabel('contact-release',(dir.contact+hold)*seconds).addLabel('follow-through',dir.follow*seconds).addLabel('stance',seconds);
  for(const [part,sourceKeys] of actorTracks(a,frames,mode)){
   const keys=holdContactTrack(sourceKeys,dir.contact,hold);timeline.set(part,trackTransform(keys[0].transform),0);
   for(let i=1;i<keys.length;i++){
    const prev=keys[i-1],next=keys[i],offset=next.offset;
    const phase=offset<=dir.wind?0:offset<=dir.contact?1:offset<=dir.follow?2:3;
    timeline.to(part,{...trackTransform(next.transform),duration:(offset-prev.offset)*seconds,ease:dir.ease[phase],overwrite:false},prev.offset*seconds);
   }
  }
  timeline.call(()=>emitAnimatedContact(a,eventId,'gsap'),null,dir.contact*seconds);
  a.clips.push({cancel:()=>timeline.kill()});a.node.dataset.rigDirector='gsap';a.node.dataset.rigHoldMs=String(Math.round(hold*duration));a.node.dataset.rigEvent=String(eventId);a.node.dataset.rigContactMs=String(Math.round(dir.contact*duration));
  timeline.play(Math.max(elapsed,duration*.08)/1000);
  return true;
 }catch(_){timeline?.kill();for(const [part] of actorTracks(a,frames,mode))part.style.removeProperty('transform');return false;}
}
function onAnimation(e){
 const img=e.target;if(!img?.matches?.(selector)||blocked())return;
 const hero=img.classList.contains('new-hero-stage-img'),parent=img.parentElement,name=String(e.detail?.className||'');
 if(!hero&&parent?.classList.contains('tb-boss-enemy')&&w.TowerboundBossMotion?.supports(img.currentSrc||img.src))return;
 // Inspected nonboss creature anatomy has its own one-rig controller.
 if(!hero&&!parent?.classList.contains('tb-boss-enemy')&&w.TowerboundMobMotion?.supports(img.currentSrc||img.src,parent?.dataset.enemyId))return;
 const attack=hero?name.startsWith('tb-attack-'):name.startsWith('tb-enemy-attack-'),hit=/tb-(?:hero|enemy)-hit-react/.test(name),evade=hero&&name==='tb-hero-evade',support=hero&&name==='tb-hero-support';
 if(!attack&&!hit&&!evade&&!support){if(/death|victory/.test(name))stop(img);return;}
 // If the original receipt is already half spent, preserve native fallback
 // rather than adding a late pose to a slow mobile frame.
 if(finite(e.detail?.elapsed)>Math.max(160,finite(e.detail?.duration,400)*.5))return;
 const classId=parent?.dataset.heroClass||'',branch=parent?.dataset.heroBranch||e.detail?.branch||'';
 const profile=profileFor(img.currentSrc||img.src,{hero,classId,morphology:e.detail?.morphology});
 if(!profile)return;
 if(hero)cancelIdle();
 const eventId=e.detail?.eventId;if(!acceptActorReceipt(img,eventId,!!e.detail?.aaaDecodeRetry))return;
 if(!e.detail?.aaaDecodeRetry)decodeTickets.delete(img);
 // A queue-driven enemy action can arrive immediately after the renderer
 // replaces its <img>; cached pixels may still be decoding. Wait once for that
 // existing source, never animate a detached/changed image or extend gameplay.
 if(!img.complete||!img.naturalWidth){
  if(e.detail?.aaaDecodeRetry)return;
  const started=w.performance.now(),src=img.src,detail={...e.detail},epoch=receiptEpoch,ticket={};decodeTickets.set(img,ticket);
  const retry=()=>{const spent=w.performance.now()-started;if(decodeTickets.get(img)!==ticket)return;decodeTickets.delete(img);if(epoch===receiptEpoch&&img.isConnected&&img.src===src&&img.naturalWidth&&spent<Math.max(120,finite(detail.duration,400)*.35))onAnimation({target:img,detail:{...detail,elapsed:finite(detail.elapsed)+spent,aaaDecodeRetry:true}});};
  if(typeof img.decode==='function')img.decode().then(retry,()=>{});else img.addEventListener('load',retry,{once:true});
  return;
 }
 const technique=hero?String(img.dataset?.tbTechnique||''):'';
 if(hero&&attack&&baseAssassin(img)&&Number.isSafeInteger(eventId)&&eventId===lastAssassinAtlasReceipt){img.classList.remove(name);return;}
 if(hero&&attack&&technique==='normal'&&!idleBattle?.fastBattle&&approvedAssassinSource(img.currentSrc||img.src,parent.dataset,e.detail)&&attachAssassinAtlas(img,e.detail))return;
 const a=attach(img,profile,2,hero&&attack);if(!a)return;
 const mode=evade?'evade':support?'support':attack?'attack':hero&&technique==='block'?'block':'hit',motionMode=support&&['heal','ward','buff'].includes(e.detail?.supportKind)?'support-'+e.detail.supportKind:hero&&attack&&['ultimate','finisher'].includes(technique)?technique:mode,frames=poseFrames(classId,motionMode,branch,!hero,{armSide:profile.arm?.side||'right',rigid:!!profile.weapon,impact:technique==='heavy'?'heavy':'normal'});
 const duration=clamp(finite(e.detail?.duration,attack?600:400),250,850),elapsed=clamp(finite(e.detail?.elapsed),0,duration-50);
 const directed=hero&&attack&&stageAttack(a,frames,motionMode,classId,branch,duration,elapsed,eventId,e.detail?.impactHoldMs);
 if(!directed)try{for(const [part,keys] of actorTracks(a,frames,motionMode)){
  const clip=part.animate(easeTrack(keys,motionMode),{duration,easing:'linear',fill:'both'});clip.currentTime=Math.max(elapsed,attack?duration*.10:0);a.clips.push(clip);
 }}catch(_){stop(img);return;}
 a.node.dataset.rigPose=mode;if(e.detail?.impactId)a.node.dataset.rigImpactReceipt=String(e.detail.impactId);if(hero)a.node.dataset.rigTechnique=motionMode;a.node.dataset.rigClass=classId||e.detail?.morphology||'enemy';
 a.timer=setTimeout(()=>stop(img),Math.max(50,duration-elapsed)+70);
}
function decorateHeroDefeat(node,source,classId,branch,fast=false){
 const p=profileFor(source,{hero:true,classId});if(!node||!p||blocked())return false;
 try{
  const h=px(p.hip),n=px(p.neck),l=px(p.headLeft),r=px(p.headRight),overlap=px(Math.max(0,p.hip-4)),cut=p.arm?armHole(p.arm):p.weapon?weaponHole(p.weapon):null;
  const low=makeLayer(node,source,'tb-aaa-motion-legs','polygon(0 '+overlap+',100% '+overlap+',100% 100%,0 100%)','50% '+h,cut);
  const upper=d.createElement('span');upper.className='tb-aaa-motion-upper';upper.style.transformOrigin=px(p.cx)+' '+h;node.append(upper);
  const mask='polygon(0 0,'+l+' 0,'+l+' '+n+','+r+' '+n+','+r+' 0,100% 0,100% '+h+',0 '+h+')';
  makeLayer(upper,source,'tb-aaa-motion-torso',mask,px(p.cx)+' '+h,cut);
  const head=makeLayer(upper,source,'tb-aaa-motion-head','polygon('+l+' 0,'+r+' 0,'+r+' '+px(p.neck+1.5)+','+l+' '+px(p.neck+1.5)+')',px(p.cx)+' '+n);
  const arm=cut&&p.arm?makeLayer(upper,source,'tb-aaa-motion-arm',polygon(p.arm.points),pair(p.arm.pivot)):null;
  if(cut&&p.weapon)makeLayer(upper,source,'tb-aaa-motion-rigid-weapon',polygon(p.weapon.points),px(p.cx)+' '+h);
  const duration=fast?420:820,side=p.cx>=50?-1:1,opts={duration,easing:'ease-in',fill:'both'};
  const key=(offset,deg,x=0,y=0)=>({offset,transform:transform(deg*side,x*side,y)});
  upper.animate([key(0,0),key(.23,8,0,1.2),key(.54,31,2,4),key(1,63,5,7)],opts);
  head.animate([key(0,0),key(.34,-10,0,1),key(1,-23,0,2)],opts);
  arm?.animate([key(0,0),key(.34,-12,0,0),key(1,-30,0,0)],opts);
  node.animate([{opacity:1,offset:0},{opacity:1,offset:.46},{opacity:0,offset:1}],opts);
  node.dataset.heroDefeat='articulated';node.dataset.heroDefeatClass=classId;return true;
 }catch(_){node.replaceChildren?.();return false;}
}
function evade(img){if(!img?.isConnected||blocked())return false;onAnimation({target:img,detail:{className:'tb-hero-evade',duration:460,elapsed:0}});return true;}
function support(img,kind,fast=false){if(!img?.isConnected||blocked())return false;onAnimation({target:img,detail:{className:'tb-hero-support',supportKind:kind,duration:fast?280:kind==='heal'?650:560,elapsed:0}});return true;}
function sync(host,b){
 prune();if(host!==lastHost)lastHost=host;
 if(!host||blocked()){clear();disposeAssassinAtlas();if(!host){idleBattle=null;idleRound=-1;}return;}
 if(baseAssassin(host.querySelector('.new-hero-stage-img'))&&!b?.fastBattle)warmAssassinAtlas();else disposeAssassinAtlas();
 if(!b)return;
 if(b!==idleBattle){cancelIdle();idleBattle=b;idleRound=-1;}
 if(b.paused||b.busy||b.actor?.type!=='player'){cancelIdle();for(const [img,a] of active)if(a.node.dataset.rigPose==='idle')stop(img);return;}
 const round=Number(b.round)||1;if(idleRound===round)return;idleRound=round;cancelIdle();
 idleTimer=setTimeout(()=>{
  idleTimer=0;if(!lastHost?.isConnected||idleBattle!==b||Number(b.round)!==round||b.paused||b.busy||b.actor?.type!=='player'||blocked()||slots.size>=CAP)return;
  const img=lastHost.querySelector('.new-hero-stage-img'),parent=img?.parentElement;if(!img||active.has(img)||!parent)return;
  const classId=parent.dataset.heroClass,branch=parent.dataset.heroBranch||'',profile=profileFor(img.currentSrc||img.src,{hero:true,classId});if(!profile||!CLASSES[classId])return;
  const a=attach(img,profile,0);if(!a)return;a.node.dataset.rigPose='idle';a.node.dataset.rigClass=classId;
  const frames=poseFrames(classId,'idle',branch,false,{armSide:profile.arm?.side,rigid:!!profile.weapon});
  try{for(const [part,keys] of actorTracks(a,frames,'idle'))a.clips.push(part.animate(easeTrack(keys,'idle'),{duration:1650,easing:'linear',fill:'both'}));}catch(_){stop(img);return;}
  a.timer=setTimeout(()=>{if(active.get(img)===a)stop(img);},1720);
 },2300);
}
function status(){prune();return {active:active.size,cap:CAP,painted,canvas:[...active.values()].filter(a=>a.node.dataset.rigDirector==='atlas-30fps').length,maxParts:CAP*8};}
if(d){d.addEventListener('tb:combat-animation',onAnimation,true);d.addEventListener('visibilitychange',()=>{if(d.hidden)clear()});w.addEventListener?.('pagehide',clear);motion?.addEventListener?.('change',()=>{if(blocked())clear()});w.addEventListener?.('resize',clear,{passive:true});}
return Object.freeze({profileFor,poseFrames,limbFrames,attackDirection,trackTransform,holdContactTrack,easeTrack,effectProfile,decorateHeroDefeat,evade,support,sync,clear,status,claimSlot,releaseSlot,slotStatus,acceptActorReceipt,freezeSource,thawSource,stopActor,assassinAtlasStatus:()=>({ready:assassinAtlasReady(),decoded:assassinAtlas?.decoded.size||0,failed:!!assassinAtlas?.failed,painted:atlasPainted}),validAssassinAtlas,approvedAssassinSource,assassinAtlasBox,assassinAtlasFrame});
});
