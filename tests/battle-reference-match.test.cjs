'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
const css=read('battle-arena-v2.css');
const sw=read('service-worker.js');
const ui=read('rpg-rework-ui.js');
assert.match(html,/battle-arena-v2\.css\?v=4/,'reference-match battle skin is versioned and loaded');
assert.ok(html.indexOf('battle-arena-v2.css')>html.indexOf('battle-aaa-rebuild.css'),'reference skin loads after the base battle composition');
assert.ok(Number(sw.match(/towerbound-v(\\d+)/)?.[1]||0)>=1082,'PWA cache is bumped for the new arena skin');
assert.match(sw,/battle-arena-v2\.css\?v=4/,'new arena stylesheet is precached');
for(const selector of ['.new-battle-top','.tb-initiative-row','.new-battle-middle','.new-hero-side','.tb-energy-orb','.tb-hero-end-turn','#cardHand .v2-card','.card-cost','.card-img-wrapper','.card-name','.card-desc','.tb-deck-viewer-trigger','.new-log-row','.new-deck-counts']){
 assert.ok(css.includes(selector),'reference skin styles '+selector);
}
assert.match(css,/grid-template-areas:"round actions" "initiative initiative"/,'initiative rail follows the reference hierarchy');
assert.match(css,/grid-template-areas:"pic copy orb act"/,'hero plate follows the reference hierarchy');
assert.match(css,/grid-template-areas:"hand hand hand" "deck log counts"/,'cards and bottom strip follow the reference hierarchy');
assert.match(ui,/data-action="end-turn"/,'existing combat actions remain in the renderer');
assert.match(ui,/data-battle-potion=/,'existing potion action remains in the renderer');
assert.match(ui,/data-card-play=/,'existing card play action remains in the renderer');
console.log('PASS battle reference-match visual contract');
