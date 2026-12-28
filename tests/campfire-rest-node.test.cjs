const assert=require('assert');const fs=require('fs');const path=require('path');
const ui=fs.readFileSync(path.join(__dirname,'..','rpg-rework-ui.js'),'utf8');
const css=fs.readFileSync(path.join(__dirname,'..','styles.css'),'utf8');
// A rest node on the expedition map is a Slay-the-Spire campfire: heal OR upgrade one card, chosen by the player.
assert.ok(ui.includes('showRestNodeOverlay("home");return;'),'rest node opens the campfire choice instead of healing automatically');
assert.ok(!/node\.type==="rest"\)\{\s*const maximum/.test(ui),'rest node no longer auto-heals');
for(const attr of ['data-node-rest-heal','data-node-rest-forge','data-node-rest-back','data-node-upgrade'])assert.ok(ui.includes(attr),attr+' is rendered and handled');
for(const selector of ['[data-expedition-node]','[data-node-rest-heal]','[data-node-rest-forge]','[data-node-rest-back]','[data-node-upgrade]'])assert.ok(ui.includes(selector),'document-level overlay handler knows '+selector);
assert.match(ui,/function handleOverlayClick\(event\)\{[\s\S]*t\.dataset\.nodeRestHeal!==undefined[\s\S]*t\.dataset\.nodeRestForge!==undefined[\s\S]*t\.dataset\.nodeUpgrade!==undefined/,'campfire clicks are handled by the document-level overlay handler (the overlay lives on body)');
const finish=ui.slice(ui.indexOf('function finishRestNode('),ui.indexOf('function attachLivingAdventureChoices('));
assert.match(finish,/completeLivingCurrentNode\(c,map,includeHealth===true\?"rest_healed":"rest_forged"\)/,'actual settlement commits the precise camp choice');
assert.match(finish,/engine\.syncCheckpointSnapshot\?\.\(c.id,\{includeHealth:includeHealth===true\}\);save\(\)/,'healing only is persisted in the health checkpoint');
const helper=ui.slice(ui.indexOf('function completeLivingCurrentNode('),ui.indexOf('// Preview selection is presentation-only.',ui.indexOf('function completeLivingCurrentNode(')));
assert.match(helper,/completeCurrentNode\(map\)/,'actual Living Tower completion delegates to map engine');
assert.match(ui,/pendingRestNode\(\)&&!document\.querySelector\("\.tb-rest-node-overlay"\)\)showRestNodeOverlay/,'an unfinished campfire reopens after a reload');
assert.match(ui,/data-node-upgrade[\s\S]*pendingRestNode\(\)/,'upgrade is only possible at a pending campfire');
assert.ok(/\.tb-rest-node-overlay\{z-index:\d+!important\}/.test(css),'campfire sits above the expedition map overlay');
console.log('Campfire rest node test passed.');
