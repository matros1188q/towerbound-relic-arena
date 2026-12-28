'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const readJson = p => JSON.parse(fs.readFileSync(path.join(root, p), 'utf8'));
const classes = readJson('configs/balance/classes.json').classes;
const resources = readJson('configs/balance/resources.json');
const quests = readJson('configs/balance/weekly_quests.json');
const pvp = readJson('configs/balance/pvp_store.json');
const catalog = readJson('configs/skills/catalog.json');
const skills = Array.isArray(catalog) ? catalog : catalog.skills;
const ui = fs.readFileSync(path.join(root, 'rpg-rework-ui.js'), 'utf8');
const progressionSource = fs.readFileSync(path.join(root, 'progression-24.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');


assert.equal(resources.max_resource_by_class.duelist, 100);
assert.deepEqual(resources.class_costs.duelist, { attack_skill: 22, counter: 18, ultimate: 42 });
assert.equal(classes.duelist.resource, 'Тактическая энергия');
assert.equal(classes.duelist.resource_max, 100);
assert.equal(classes.duelist.resource_gain_per_attack, 15);
assert.equal(classes.duelist.resource_gain_on_defense, 1);
assert.equal(classes.duelist.resource_cost_per_skill, 18);
assert.equal(skills.length, 420);
assert.ok(skills.every(s => !/specialization skill|умение специализации\s+[a-z_]+$/i.test(String(s.description || ''))));
assert.ok(skills.every(s => String(s.description || '').trim().length >= 20));
const englishClassIds = /\b(assassin|bishop|dragonkin|destroyer|elemental|duelist|shaman)\b/i;
assert.ok(pvp.items.filter(x => x.category === 'class_epic').every(x => !englishClassIds.test(x.name)));
assert.equal(quests.quests.find(x => x.id === 'heroic')?.name, 'Герой испытаний');
const viewport = html.match(/<meta name="viewport"[^>]*>/i)?.[0] || '';
assert.ok(viewport && !/user-scalable\s*=\s*no/i.test(viewport));
assert.doesNotMatch(ui, /\bilvl\b| рес\./i);
assert.match(ui, /энергии/);
assert.match(ui, /КОМПЛЕКТ КЛАССА/);
assert.ok(ui.includes('const selected=selectedItemId?(visibleBag.find(item=>item.id===selectedItemId)||(c.gear||[]).find(item=>item?.id===selectedItemId)||null):null;'),'backpack opens without selecting an item automatically');
assert.ok(ui.includes('invDetailOpen=!!selectedItemId;'),'tapping an item opens its description popup');
assert.ok(ui.includes('class="tb-item-detail-close" data-item-select=""'),'description popup has a working close control');
assert.match(css, /repeat\(auto-fill,minmax\(76px,1fr\)\)/);
assert.match(ui, /function drawCards\(amount\)/);
assert.match(ui, /function playCard\(cardIndex\)/);
assert.match(ui, /CARD_DATABASE/);
assert.match(css, /v2-card[\s\S]*?height:120px/);
assert.match(css, /tb-map-grid[\s\S]*?min-width:374px/);

const deckUi=ui;
const resetDeckFlow=deckUi.slice(deckUi.indexOf("function resetTowerFloors()"),deckUi.indexOf("function showLevelUpModal",deckUi.indexOf("function resetTowerFloors()")));
assert.ok(!resetDeckFlow.includes("showStarterDeckModal()"),"resetting floors no longer opens the legacy starter deck modal");
assert.ok(deckUi.includes("equipped:null"),"new deck libraries start without silently choosing a combat deck");
assert.ok(deckUi.includes("function validateCardDeck(c,deck)"),"combat deck selection validates the full deck before it can be equipped");
assert.ok(deckUi.includes("data-deck-equip=\"'+esc(deck.id)+'\""),"the deck builder exposes an explicit choose-for-run action");
assert.ok(deckUi.includes("engine.selectSavedDeck(c.id,chosen.id);")&&deckUi.includes("d.active=chosen.id;")&&fs.readFileSync(path.join(root,"rpg-rework-v2.js"),"utf8").includes("d.equipped=deck.id;d.equippedSnapshot=savedDeckSnapshot(deck)"),"the chosen combat loadout is stored separately from draft navigation");
assert.ok(deckUi.includes("return selected.valid?selected.deck.cards.slice():null"),"combat deck generation reads the explicitly equipped loadout");
assert.ok(deckUi.includes("c.deck=selected.deck.cards.map(createCardInstance)"),"starting a new run copies the exact chosen card list into the battle deck");
assert.ok(deckUi.includes("if(!prepareBattleDeckForNewRun(c))return;"),"floor combat is blocked until a valid combat deck is selected");
assert.ok(deckUi.includes("if(!prepareBattleDeckForNewRun(c))return;")&&deckUi.includes("if(!prepareBattleDeckForNewRun(c))return false;"),"daily, expedition and endless-tower combat use the same deck gate");
assert.ok(deckUi.includes('case "start":{')&&deckUi.includes('if(c&&!c.run.active&&!c.run.stage){showExpeditionMap();break;}'),"starting a fresh run opens the map flow instead of the legacy modal");
assert.ok(!deckUi.includes("starterDeck:()=>showStarterDeckModal()"),"the obsolete starter deck modal is no longer exposed by the preview bridge");
assert.ok(deckUi.includes('case "auto-battle":case "auto-replay-resume":startAutoReplay();break;')&&deckUi.includes("if(!prepareBattleDeckForNewRun(c))return false;ensureCardDeck(c);syncEquipmentCards(c);"),"auto-battle cannot bypass required deck selection");

console.log('UI polish regression checks passed.');

assert.ok(css.includes('font:600 12px/1.2 system-ui,sans-serif'),'card descriptions use 12px text');
assert.ok(css.includes('new-enemy-item{filter:drop-shadow(0px 8px 12px rgba(0,0,0,.9));'),'enemy shadow');
assert.ok(css.includes('new-hand-row{background:rgba(0,0,0,.6)'),'dark hand background');
assert.ok(css.includes('new-end-turn{position:fixed!important'),'fixed end turn');
assert.ok(ui.includes('if(!await window.TowerboundDialog.ask("Сброс талантов","Сбросить",'),'talent reset confirmation');
assert.ok(ui.includes('function accountSettingsMarkup()')&&ui.includes('toggle("sound_enabled"')&&ui.includes('toggle("music_enabled"'),'account convenience settings are available from the profile account tab');
assert.ok(progressionSource.includes('ПРОГРЕСС ГЕРОЯ'),'meta progress is rendered by the progression overlay');
assert.ok(ui.includes('data-action="open-workshop"'),'workshop button');
assert.ok(ui.includes('profileRelicShopMarkup(c)'),'relics in profile');
const accountMarkup=ui.slice(ui.indexOf("function accountScreen()"),ui.indexOf("function systemsScreen()"));assert.ok(!accountMarkup.includes('open-meta-progression'),'no meta button in account');
assert.ok(!progressionSource.includes('data-progress-tab="economy"')&&!progressionSource.includes('data-progress-tab="ux"'),'meta tabs exclude economy and convenience');
assert.ok(progressionSource.includes('function renderMetaProgress()'),'meta renderer');
assert.ok(progressionSource.includes('function renderWorkshop()'),'workshop renderer');

assert.ok(ui.includes('document.body.appendChild(nav)'),'shared navigation is mounted outside the game stacking context');
assert.ok(css.includes('2026-12-01 · Tower map, remaining panels and persistent navigation'),'unified navigation and panel styling is present');
assert.ok(css.includes('body.tb-tower-map-lock #tbGlobalBottomNav'),'fullscreen tower map explicitly hides the shared navigation');
assert.ok(css.includes('#tbProgressionOverlay .tbp-modal{'),'progression modal has the unified responsive shell');
assert.ok(css.includes('#socPanel .soc-window{'),'social modal has the unified responsive shell');
assert.ok(ui.includes('routePoints.push')&&ui.includes('for(let index=0;index<250;index++)'),'all 250 tower floors retain the snake route');

assert.ok(ui.includes('document.body.appendChild(nav)'),'shared navigation is mounted outside the game stacking context');
assert.ok(ui.includes('const proxy=document.createElement("button")')&&ui.includes('proxy.click()'),'global navigation forwards actions through the existing game action handler');
assert.ok(css.includes('#tbGlobalBottomNav{')&&css.includes('body:has(#tbRpg .tb-tower-map-overlay) #tbGlobalBottomNav'),'global dock is above modal panels and hidden only on the fullscreen tower map');

assert.ok(ui.includes('progressionOverlay.hidden=true')&&ui.includes('document.getElementById("socPanel")?.remove()'),'switching global sections closes the previous full-screen panel');

const equipmentMarkup=ui.slice(ui.indexOf('function equipmentCollectionMarkup(c)'),ui.indexOf('function cardMerchantPrice',ui.indexOf('function equipmentCollectionMarkup(c)')));
const approved=fs.readFileSync(path.join(root,"approved-interface.css"),"utf8"),forge=fs.readFileSync(path.join(root,"equipment-forge-exact.css"),"utf8");const gridSlots=[...approved.matchAll(/\.tb-paper-doll-grid>\.tb-paper-slot\[data-slot-index="(\d)"\]\{grid-area:([\d/]+)!important/g)];assert.equal(gridSlots.length,9,"nine explicit current slot placements");assert.equal(new Set(gridSlots.map(x=>x[2])).size,9,"slot grid areas distinct");assert.match(equipmentMarkup,/const slotKeys=\["weapon","chest","head","legs","hands","amulet","offhand","ring","belt"\]/);
assert.ok(equipmentMarkup.includes("data-slot-index=\"'+index+'\"")&&equipmentMarkup.includes("data-item-select=\"'+esc(item.id)+'\""),'paper-doll slots preserve existing selection and action data attributes');
assert.ok(ui.includes("data-equip=\"\x27+esc(selected.id)+\x27\"")&&ui.includes("data-unequip-slot=")&&ui.includes("data-action=\"forge-slot-open\""),"current forge picker provides equip and unequip");
assert.match(forge,/\.tb-paper-doll-grid\.tb-forge-stage\{[\s\S]*?grid-template-columns:var\(--forge-slot\) minmax\(0,1fr\) var\(--forge-slot\)/,"current forge grid surrounds hero");
assert.match(forge,/\.tb-forge-stage>\.tb-forge-hero>img\{[^}]*object-fit:contain!important;object-position:center bottom!important/,"current hero art preserves aspect ratio");

assert.match(ui,/function profileSectionsMarkup\(\)[\s\S]*profile-assassin-closeup\.jpg[\s\S]*talents-crystal-tree\.jpg[\s\S]*card-library-floating-cards\.jpg[\s\S]*profile-armored-knight\.jpg/,'profile sections keep their dedicated artwork');
assert.ok(css.includes('2026-12-01 · Character hub section art: fill the icon frame with its real image'),'profile section art frame styling is present');
assert.ok(css.includes('.tb-profile-hub-card .tb-profile-hub-emoji img')&&css.includes('object-fit:cover!important'),'section artwork fills its own square frame instead of appearing as a tiny inset image');

assert.ok(!ui.includes('host.querySelector(".tb-turn-tutorial")'),'the shared navigation is not removed by a dormant battle tutorial node');
assert.ok(ui.includes('if(!live()||host.dataset.screen==="battle"||["characters","death","battle"].includes(screen)){nav?.remove();return;}'),'the shared navigation is hidden during battle as well as character/death selection');
