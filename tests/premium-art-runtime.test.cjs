'use strict';
const fs=require('node:fs');
const path=require('node:path');
const assert=require('node:assert/strict');
const read=p=>fs.readFileSync(p,'utf8');
const classes=JSON.parse(read('configs/balance/classes.json')).classes;
const ui=read('rpg-rework-ui.js');
const css=read('art-ui-atlas.css');
const html=read('index.html');
const sw=read('service-worker.js');
const branchArt={"assassin":{"bleed":"spec-assassin-bleed.png","poison":"spec-assassin-poison.png","execution":"spec-assassin-shadow.png"},"bishop":{"exorcism":"spec-bishop-banishment.png","healing":"spec-bishop-healing.png","buffs":"spec-bishop-sanctuary.png"},"dragonkin":{"fire_dragon":"dragonkin-branch-fire.png","ice_dragon":"dragonkin-branch-ice.png","black_dragon":"dragonkin-branch-shadow.png"},"destroyer":{"fists":"spec-destroyer-fists.png","greatsword":"spec-destroyer-twohand.png","wand_shield":"spec-destroyer-shield.png"},"duelist":{"dual_swords":"spec-duelist-dual-wield.png","sword_shield":"spec-duelist-sword-shield.png","rapier":"spec-duelist-rapier.png"},"elemental":{"darkness":"spec-elemental-lord-dark.png","water":"spec-elemental-lord-water.png","earth":"spec-elemental-lord-earth.png"},"shaman":{"spirits":"spec-shaman-spirits.png","dark_gods":"spec-shaman-dark-gods.png","nature":"spec-shaman-nature.png"}};
let branchCount=0;
for(const [classId,definition] of Object.entries(classes)){
 const map=branchArt[classId];
 assert.ok(map,'missing specialization map for '+classId);
 assert.equal(Object.keys(map).length,3,classId+' must have exactly three specialization images');
 for(const branch of definition.branches){
  const file=map[branch.id];
  assert.ok(file,'missing art for '+classId+'/'+branch.id);
  const asset='art/assets/'+file;
  assert.ok(fs.existsSync(asset),'missing specialization art '+asset);
  assert.ok(ui.includes(branch.id+':"'+file+'"'),'runtime map missing '+classId+'/'+branch.id);
  assert.ok(ui.includes('specializationArtPath(c.classId,b.id)'),'branch selector must resolve art from actual balance branch IDs');
  assert.ok(sw.includes('./'+asset),'specialization art must be precached for offline play: '+asset);
  branchCount++;
 }
}
assert.equal(branchCount,21);
for(const id of ['assassin','bishop','dragonkin','destroyer','elemental','duelist','shaman']){
 const file='hero-'+(id==='elemental'?'elemental-lord':id)+'-cutout.png';
 assert.ok(fs.existsSync('art/assets/'+file),'missing hero cutout '+file);
}
assert.ok(ui.includes('function portrait(id){return "./art/assets/"+(classPortraits[id]||heroPortraits[id]||heroPortraits.assassin);}'),'class selection must use isolated hero cutouts');
for(const file of ['boss-abyssal-wyrm-cutout.png','boss-executioner-knight-cutout.png','boss-frostbound-sentinel-cutout.png','boss-plague-hierophant-cutout.png']){
 assert.ok(fs.existsSync('art/assets/'+file),'missing boss cutout '+file);
 assert.ok(ui.includes(file),'boss art not mapped in runtime '+file);
}
for(const file of ['equipment-greatsword.png','equipment-warhammer.png','equipment-chest-armor.png','equipment-cloak.png','equipment-potion-red.png','equipment-potion-green.png']){
 assert.ok(fs.existsSync('art/assets/equipment/'+file),'missing equipment cutout '+file);
 assert.ok(ui.includes(file),'equipment art not mapped in runtime '+file);
}
assert.ok(css.includes('.tb-branch-art'),'specialization art CSS hook missing');
assert.ok(ui.includes('class="tb-branch-art"'),'specialization selector does not render art');
assert.ok(html.includes('./art-ui-atlas.css?v=4'),'updated atlas stylesheet query missing');
assert.ok(/const CACHE = 'towerbound-v1098'/.test(sw),'service worker cache version missing');
const slices=JSON.parse(read('art/slices-manifest.json'));
assert.equal(slices.files.length,8,'eight grouped atlas sheets must remain explicitly tracked');
for(const item of slices.files)assert.ok(item.status.includes('grouped-slice'),'grouped source must not be mislabeled as isolated sprite');
console.log('PREMIUM ART RUNTIME PASS: 7 heroes, 21 specializations, 4 bosses, 6 equipment assets; grouped atlas safety checks passed.');
