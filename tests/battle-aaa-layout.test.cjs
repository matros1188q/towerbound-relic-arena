'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=name=>fs.readFileSync(path.join(root,name),'utf8');
const html=read('index.html');
const ui=read('rpg-rework-ui.js');
const css=read('battle-aaa-rebuild.css'),perspective=read('pve-perspective.css'),reference=read('combat-reference-layout.css'),transform=read('pve-perspective.js');
const sw=read('service-worker.js');
const battleCssRef=html.match(/\.\/battle-aaa-rebuild\.css\?v=\d+/)?.[0];
const rendererRef=html.match(/\.\/rpg-rework-ui\.js\?v=\d+/)?.[0];
const injectedCssRef=html.match(/\.\/rpg-rework-ui\.css\.js\?v=\d+/)?.[0];
assert.ok(battleCssRef,'cinematic battle stylesheet is versioned');
assert.ok(rendererRef,'active battle renderer uses a versioned build');
assert.ok(injectedCssRef&&html.indexOf(injectedCssRef)<html.indexOf(battleCssRef),'final battle stylesheet loads after dynamically injected legacy styles');
assert.ok(sw.includes("'"+battleCssRef+"'")&&sw.includes("'"+rendererRef+"'"),'service worker precaches the active battle renderer and stylesheet');
assert.match(sw,/^const CACHE = 'towerbound-v\d+';$/m,'battle composition advances the service worker cache');
assert.ok(ui.includes('tb-character-select-shell')&&ui.includes('tb-selected-hero'),'character selection uses the featured hero layout');
assert.ok(ui.includes('tb-hero-roster')&&ui.includes('data-pick=')&&ui.includes('tb-hero-slot-empty'),'character roster keeps selectable heroes and empty create slots');
assert.ok(ui.includes('data-action="play"')&&ui.includes('data-action="new"'),'character selection keeps play and create actions');
assert.ok(ui.includes('tb-slay-spire-battle'),'active battle wrapper opts into the cinematic composition');
assert.ok(ui.includes('tb-battle-hero-portrait')&&ui.includes('tb-battle-hero-copy')&&ui.includes('tb-battle-hero-actions'),'hero HUD retains portrait, health/resource and actions');
assert.ok(ui.includes('new-hero-stage-img')&&ui.includes('new-hero-stage-name'),'hero artwork hook remains part of the current formation');
assert.match(ui,/class="tb-battle-map-btn" data-action="'\+\(trainingSession\?"training-exit":"bottom-map"\)/,'live map return keeps separate training exit');
assert.ok(ui.includes('Вернуться к карте'),'map return has an accessible Russian label');
assert.match(ui,/case "bottom-map":.*?clearPendingTurnTimer\(\);.*?battle\.paused=true.*?screen="map"/,'actual map return pauses the encounter before leaving');
assert.ok(ui.includes('class="new-enemies-side')&&ui.includes('data-target="')&&ui.includes('data-battle-potion='),'enemy targeting and healing potion actions remain connected');
assert.ok(ui.includes('data-action="end-turn"')&&ui.includes('data-deck-viewer')&&ui.includes('id="cardHand"'),'turn ending, deck inspection and card hand remain connected');
// The original stylesheet remains a fallback; the current approved design is
// the perspective wrapper and reference pass loaded after it. Don't assert an
// obsolete enemy-only grid that would hide the hero in the actual game.
const refs=['pve-perspective.css','pve-perspective.js','combat-reference-layout.css'];
for(const name of refs){const ref=html.match(new RegExp('\\./'+name.replace('.', '\\.')+'\\?v=\\d+'))?.[0];assert.ok(ref,name+' versioned');assert.ok(sw.includes("'"+ref+"'"),name+' exact offline shell request');}
assert.ok(html.indexOf('pve-perspective.css')>html.indexOf('battle-aaa-rebuild.css'));
assert.ok(html.indexOf('combat-reference-layout.css')>html.indexOf('pve-perspective.css'));
assert.ok(ui.includes('tb-perspective-pve')&&transform.includes("arena.classList.add('tb-reference-combat')"),'actual live battle enters approved reference formation');
assert.match(perspective,/\.tb-perspective-pve\{[\s\S]*?grid-template-rows:var\(--rear-top\) minmax\(0,1fr\) var\(--rear-bottom\)/);
assert.match(perspective,/\.new-battle-middle\{[\s\S]*?grid-row:2!important/);
assert.match(perspective,/\.new-enemies-side\{[\s\S]*?position:absolute!important/);
assert.match(perspective,/\.new-hero-stage-img\{[\s\S]*?object-fit:contain!important/);
assert.match(reference,/\.new-battle-middle>\.new-hero-stage\{left:1%!important;right:auto!important;bottom:1%!important/,'approved hero remains left and grounded');
assert.match(reference,/#cardHand\.new-hand-row\{order:2!important;flex:1 1 auto!important/,'card hand remains in bottom layout');
assert.match(reference,/\.tb-perspective-footer #endturn\{/,'end-turn gets active footer styling');
assert.match(reference,/\.tb-perspective-footer \.tb-battle-potion\{/,'real healing control remains styled');
assert.match(reference,/\.tb-reference-piles\{display:grid!important;grid-template-columns:1fr 1fr/,'both real combat piles remain available');
assert.ok(!css.includes('env(safe-area-inset-top'),'fallback does not double-apply iOS safe area');
console.log('CINEMATIC BATTLE LAYOUT PASS: versioned approved reference layer, actual hero stage, enemy formation, map pause, heal, turn control and card hand.');
