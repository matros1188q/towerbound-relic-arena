'use strict';
const fs=require('node:fs');
const assert=require('node:assert/strict');
const ui=fs.readFileSync('rpg-rework-ui.js','utf8');
const engine=fs.readFileSync('towerbound-engine.js','utf8');
const html=fs.readFileSync('index.html','utf8');
const styles=fs.readFileSync('styles.css','utf8');
const heroManifest=JSON.parse(fs.readFileSync('assets/characters/heroes/manifest.json','utf8'));
const enemyManifest=JSON.parse(fs.readFileSync('assets/characters/enemies/manifest.json','utf8'));
const bossManifest=JSON.parse(fs.readFileSync('assets/characters/bosses/manifest.json','utf8'));
const chapters=JSON.parse(fs.readFileSync('configs/balance/chapters.json','utf8'));
const heroes={assassin:'heroes/image-Photoroom.png',bishop:'heroes/image_2-Photoroom(1).png',dragonkin:'heroes/image_3-Photoroom.png',destroyer:'heroes/image_4-Photoroom.png',elemental:'heroes/image_5-Photoroom.png',shaman:'heroes/image_6-Photoroom.png',duelist:'heroes/image_7-Photoroom.png'};
const mobs={'swamp-reaper':'enemies/swamp-reaper.png','cursed-knight':'enemies/cursed-knight.png','shadow-goblin':'enemies/shadow-goblin.png','phantom-duelist':'enemies/phantom-duelist.png','abyss-knight':'enemies/abyss-knight.png','ash-wolf':'enemies/ash-wolf.png','rune-golem':'enemies/rune-golem.png','crimson-executioner':'enemies/crimson-executioner.png','plague-witch':'enemies/plague-witch.png','ash-imp':'enemies/image_11.png','forest-horror':'enemies/forest-horror.png','bone-warden':'enemies/bone-warden.png','spider-matron':'enemies/spider-matron.png','soul-harvester':'enemies/soul-harvester.png','void-hunter':'enemies/void-hunter.png','blind-monk':'enemies/blind-monk.png','stone-minotaur':'enemies/stone-minotaur.png','cursed-alchemist':'enemies/cursed-alchemist.png','root-colossus':'enemies/root-colossus.png','grave-archer':'enemies/grave-archer.png'};
const bosses={'abyss-queen':'bosses/abyss-queen.png','ash-patriarch':'bosses/ash-patriarch.png','bone-colossus':'bosses/bone-colossus.png','heart-of-tower':'bosses/heart-of-tower.png','ice-abbot':'bosses/ice-abbot.png','mirror-executioner':'bosses/mirror-executioner.png','root-titan':'bosses/root-titan.png','soul-devourer':'bosses/soul-devourer.png','void-hunter-boss':'bosses/void-hunter-boss.png','crimson-regent':'bosses/image_11.png'};
assert.equal(heroManifest.assets.length,7);assert.equal(enemyManifest.assets.length,20);assert.equal(bossManifest.assets.length,10);
function validate(manifest,map,label){for(const [id,file] of Object.entries(map)){const asset=manifest.assets.find(x=>x.id===id);assert.ok(asset,label+' manifest missing '+id);assert.equal(asset.relative_path,'assets/characters/'+file);assert.equal(asset.image_format,'png');assert.ok(fs.existsSync(asset.relative_path),'missing '+asset.relative_path);}}
validate(heroManifest,heroes,'hero');validate(enemyManifest,mobs,'enemy');validate(bossManifest,bosses,'boss');
const premiumHeroes={assassin:'hero-assassin-cutout.png',bishop:'hero-bishop-cutout.png',dragonkin:'hero-dragonkin-cutout.png',destroyer:'hero-destroyer-cutout.png',elemental:'hero-elemental-lord-cutout.png',shaman:'hero-shaman-cutout.png',duelist:'hero-duelist-cutout.png'};
for(const [id,file] of Object.entries(heroes)){assert.ok(ui.includes(id+':"'+premiumHeroes[id]+'"'),'modern premium hero '+id);assert.ok(fs.existsSync('art/assets/'+premiumHeroes[id]),'missing premium hero cutout '+id);assert.ok(engine.includes(id+':\''+file.split('/').pop()+'\''),'Phaser hero '+id);}
for(const [id,file] of Object.entries(mobs)){assert.ok(ui.includes('"'+id+'":"'+file+'"'),'modern enemy '+id);assert.ok(engine.includes("'"+id+"':'"+file.split('/').pop()+"'"),'Phaser enemy '+id);}
for(const [id,file] of Object.entries(bosses)){assert.ok(ui.includes('"'+id+'":"'+file+'"'),'modern boss '+id);assert.ok(engine.includes("'"+id+"':'"+file.split('/').pop()+"'"),'Phaser boss '+id);}
const chapterFiles=['assets/chapters/image_2.jpeg','assets/chapters/image_3.jpeg','assets/chapters/image_4.jpeg','assets/chapters/image_5.jpeg','assets/chapters/image.jpeg'];
assert.equal(chapters.chapters.length,5);
for(let i=0;i<5;i++){assert.equal(chapters.chapters[i].background,chapterFiles[i]);assert.ok(fs.existsSync(chapterFiles[i]));}
const arenaBackgrounds=[...ui.matchAll(/src:"(assets\/Fon\/image_\d+\.jpeg)"/g)].map(match=>match[1].split('/').pop());
assert.equal(arenaBackgrounds.length,18,"all 18 current chapter arena backgrounds are mapped");
for(const file of arenaBackgrounds)assert.ok(fs.existsSync("assets/Fon/"+file),"arena background exists: "+file);
assert.ok(ui.includes('function arenaBackgroundForStage(stage)'));
for(const file of ['image_25.jpeg','image_26.jpeg','image_27.jpeg','image_28.jpeg','image_29.jpeg','image_30.jpeg','image_31.jpeg','image_32.jpeg','image_33.jpeg','image_34.jpeg','image_35.jpeg','image_36.jpeg','image_37.jpeg','image_38.jpeg','image_39.jpeg','image_40.jpeg','image_42.jpeg','image_43.jpeg'])assert.ok(fs.existsSync("assets/Fon/"+file),"chapter arena image exists: "+file);
assert.ok(ui.includes('function applyArenaBackground(arena,stage)')&&ui.includes('applyArenaBackground(arena,battle.stage)')&&ui.includes('layer.style.backgroundImage='),'active arena background is preloaded and crossfaded on the live battle surface');
assert.ok(ui.includes('function enemyPortrait(target)')&&ui.includes('target?.mobId'));
assert.ok(styles.includes('object-fit:contain')&&ui.includes('inventoryIconHtml(item,true)'));
assert.ok(html.includes('./assets/ui/art-sprites.css'));
assert.ok(html.includes('./assets/icons/image.png')&&ui.includes('./assets/icons/image.png'));
assert.ok(!ui.includes('ART_INBOX_BASE')&&!html.includes('./art-inbox/01-characters/'));
for(const name of ['hero-'+'illustrated.svg','foe-'+'illustrated.svg','skeleton-'+'illustrated.svg','brute-'+'illustrated.svg','enemy-'+'atlas.webp','arena-'+'background.svg','arena-'+'background.webp'])for(const source of [ui,engine,html])assert.ok(!source.includes(name),'obsolete art path '+name);
assert.ok(!/assets\/characters\/[^"'\x60]+?\.jpeg/.test([ui,engine].join('\n')));
console.log('Character art integration checks: OK (7 hero PNGs, 20 enemy PNGs, 9 active boss PNGs plus 1 legacy portrait, 5 chapter JPEGs)');
