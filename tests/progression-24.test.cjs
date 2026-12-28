'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const ui=fs.readFileSync(path.join(__dirname,'../rpg-rework-ui.js'),'utf8');
const fx=fs.readFileSync(path.join(__dirname,'../progression-24.js'),'utf8');
const html=fs.readFileSync(path.join(__dirname,'../index.html'),'utf8');
const sw=fs.readFileSync(path.join(__dirname,'../service-worker.js'),'utf8');
for(const [name,re] of [
 ['card deck summary',/Колода героя/],['upgraded card count',/deck\.filter\(card=>card&&card\.isUpgraded\)/],
 ['mythic upgrade',/function mythic\(c\)/],['prestige',/function prestige\(c\)/],
 ['black market',/function market\(c,mode\)/],['slot crafting',/function craft\(c,slot\)/],
 ['rune words',/function runeword\(c\)/],['distinct rune effects',/Песнь войны.*Каменная клятва.*Живой источник/],['28-day calendar',/calendar/],
 ['bestiary',/v\.kills>=100/],['rebirth feature',/Возрождение героя/],['stone exchange',/function exchange\(c\)/],
 ['best gear',/function equip\(c\)/],['inventory sorting',/function sort\(c\)/],['grey salvage',/function salvage\(c\)/],
 ['bulk potions',/for\(let i=0;i<10;i\+\+\)/],['configured potion SKU',/heal_25/],['x3 farm',/engine\.saveSettings\(\{farm_speed_multiplier:p\.speed3\?3:1\}\)/],
 ['offline silver',/h\*100/],['authenticated cloud sync',/await cloud\.syncNow\(\)/],
 ['push permission',/Notification\.requestPermission/],['hardcore telegraphs',/disable_telegraphs/],
 ['Russian-only language resolution',/const tr=\(ru,en\)=>ru/],['energy saving',/tbp-low-effects/],
 ['Lira lore replaces elite notes',/id:'first_whisper'[\s\S]*?tower_contract/],['chapter palette',/palettes=\[/],['secret room chance',/Math\.random\(\)<\.01/]
])assert.match(fx,re,name);
assert.match(fx,/engine\.purchase\(c\.id,'silver','heal_25'\)/);assert.doesNotMatch(fx,/heal_40/);
const progressionRef=html.match(/\.\/progression-24\.js\?v=\d+/)?.[0];const cacheVersion=sw.match(/^const CACHE = 'towerbound-v(\d+)';$/m);assert.ok(progressionRef&&sw.includes(progressionRef)&&cacheVersion&&Number(cacheVersion[1])>=969,'service worker cache and progression script versions stay synchronized');assert.match(fx,/localStorage\.setItem\('tb-rpg-v2'/);assert.match(fx,/slot:slot==='weapon'\?0:2/);assert.match(fx,/engine\.purchase\(c\.id,'silver','heal_25'\)/);assert.doesNotMatch(fx,/skillMastery|100 применений на умение/);assert.match(fx,/Колода героя/);assert.match(fx,/tbp-progress-dashboard/,'progression opens the current illustrated dashboard');assert.match(fx,/tbp-feature-card/,'progression feature cards use dedicated artwork tiles');assert.match(fx,/tbp-overview-stats/,'progression dashboard exposes compact hero metrics');assert.match(fx,/tbp-floor-track/,'progression dashboard renders the chapter route progress bar');
assert.match(ui,/function deathScreen\(\)[\s\S]*?offer=c.run.rebirthOffer===true/,'actual death view owns the persisted offer');assert.match(ui,/case "confirm-death":try\{if\(screen!=="death"\|\|!autoReplayDead\(live\(\)\)\)break;[\s\S]*?engine.confirmDeath\(live\(\).id,live\(\).run.rebirthOffer\?rebirthChoice:null\)/,'actual action passes picked gift or no gift, never an arbitrary fallback');assert.doesNotMatch(fx,/tb-progression-cloud-draft/);assert.doesNotMatch(fx,/if\(lang==='en'\)|translations/,'Russian-only progression has no dead English translation branch or undefined lang dependency');
assert.match(fx,/settings\.disable_telegraphs\?'Включить':'Отключить'/,'telegraph button label reflects the shared game setting');assert.match(fx,/settings\.disable_particles\?'Включить частицы':'Отключить частицы'/,'particle button label reflects the shared game setting');assert.match(fx,/const disabled=!\(engine\.state\.account\.settings\|\|\{\}\)\.disable_telegraphs/,'telegraph action toggles the shared setting');assert.match(fx,/const disabled=!\(engine\.state\.account\.settings\|\|\{\}\)\.disable_particles/,'particle action toggles the shared setting');
const core=fs.readFileSync(path.join(__dirname,'../rpg-rework-v2.js'),'utf8');assert.match(core,/progression\.runewords.*word\.health/);assert.match(core,/permanentXpBonus/);console.log('Progression systems static checks passed.');
