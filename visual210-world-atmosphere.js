/* TowerBound #121–130: pure markup selectors from the already-settled floor and
 * node model. No observers, timers, RNG, gameplay mutations or arena layers. */
(function(root){
"use strict";
if(root.TowerboundWorldAtmosphere)return;
const base="./assets/ui/visual210/world/";
const minis=new Set(["start","passage","battle","elite","boss","treasure","chest","cache","rest","merchant","event","healing","trap","seal_portal","destroy_portal","altar","wanderer","trial","champion","guardian","secret","secret_cache","secret_boss"]);
const kinds=new Set(["healing","trap","seal_portal","destroy_portal"]);
const sprite=(kind,side)=>'<span aria-hidden="true" class="tb210-world-particle tb210-world-'+kind+' is-'+side+'" data-tb210-world-effect="'+kind+'"></span>';
function locationEffects(location,biome){
 // Real arena location identity, used only to decorate the map of that floor.
 // The corresponding arena's image and combat scene are not touched.
 const match=/\/vault-(\d\d)\.webp$/.exec(String(location?.src||""));
 const id=match?Number(match[1]):0;
 if([26,35,36].includes(id))return ["frost","frost"];
 if([12,15,17,18,33,39].includes(id))return ["lava","ember"];
 if([11,13,14,16,19,20].includes(id))return ["ember","ember"];
 if([9,10,24,43].includes(id))return ["spores","spores"];
 if([3,6,7,23,27,38,44,46].includes(id))return ["web","bats"];
 if([21,22,25,28,29,30].includes(id))return ["water","water"];
 if([1,2,4,5,8].includes(id))return ["ravens","bats"];
 // Other real known settings only; no invented frozen chapter.
 if(id>=41&&id<=50)return ["bats","web"];
 if(id>=31&&id<=40)return ["web","bats"];
 const chapter=Number(biome?.chapterId);
 return ({1:["ravens","spores"],2:["ember","ember"],3:["water","spores"],4:["web","bats"],5:["bats","web"]})[chapter]||[];
}
function mapMarkup(location,biome){return locationEffects(location,biome).map((part,i)=>sprite(part,i?"right":"left")).join("");}
function miniature(kind,eventKind){
 const actual=kind==="event"&&kinds.has(eventKind)?eventKind:kind;
 if(!minis.has(actual))return null;
 return {id:actual,src:base+"mini-"+actual+(["start","boss"].includes(actual)?".svg":".webp")};
}
function nodeMarkup(type,status,enabled,eventKind,mechanism,barrier){
 const mini=miniature(type,eventKind);let html="";
 // Only the current revealed category; do not decorate undiscovered ghost nodes.
 // Preserves the original art/warden layer as the primary icon.
 if(mini&&type!=="start"&&type!=="boss")html+='<span class="tb210-world-node-mini" aria-hidden="true" data-tb210-world-mini="'+mini.id+'" style="--tb210-world-mini:url(\''+mini.src+'\')"></span>';
 if(mechanism&&enabled&&(type==="passage"||type==="boss"))html+='<span aria-hidden="true" class="tb210-world-mechanism" data-tb210-world-mechanism="available"><i></i><i></i></span>';
 // The barrier only represents a truly unavailable, unresolved passage, not a
 // hypothetical lock on a hidden route or already visited destination.
 if(barrier&&type==="passage"&&!enabled&&status==="locked")html+='<span aria-hidden="true" class="tb210-world-barrier" data-tb210-world-barrier="locked"></span>';
 return html;
}
root.TowerboundWorldAtmosphere=Object.freeze({locationEffects,mapMarkup,miniature,nodeMarkup});
})(typeof window!=="undefined"?window:globalThis);
