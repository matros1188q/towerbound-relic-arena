'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const html=read('index.html'),ui=read('rpg-rework-ui.js'),progression=read('progression-24.js'),engine=read('rpg-rework-v2.js'),visuals=read('towerbound-engine.js');
const battleCss=read('battle-aaa-rebuild.css'),serviceWorker=read('service-worker.js'),browserSmoke=read('tests/browser-smoke.cjs');
assert.match(html,/family=Spectral:wght@500;600;700;800/,'Cyrillic-capable heading font is loaded beside the English title font');
assert.match(html,/content:"ГЕРОЙ"/,'legacy HERO arena label is localized');
assert.match(html,/content:"ВРАГ"/,'legacy ENEMY arena label is localized');
assert.doesNotMatch(html,/content:"HERO"|content:"ENEMY"/,'English pseudo-element labels are absent');
assert.match(battleCss,/TOWERBOUND UI CONSISTENCY AUDIT/,'final shared UI consistency layer is present');
assert.match(battleCss,/--tb-font-ui:Inter/,'the UI uses one shared readable font');
assert.match(battleCss,/--tb-font-heading:Spectral/,'Russian headings use one Cyrillic-capable display font');
assert.match(battleCss,/--tb-font-brand:Cinzel/,'the original fantasy font remains reserved for the game title');
assert.match(battleCss,/writing-mode:horizontal-tb!important/,'all active interface layers force horizontal text');
assert.match(battleCss,/overflow-wrap:anywhere!important/,'long labels can wrap inside narrow cards');
assert.match(battleCss,/--tb-color-line:rgba\(211,180,120/,'panels share the warm-gold border palette');
assert.doesNotMatch(ui,/THE RELIC ARENA/,'generic English arena slogan is localized');
assert.match(ui,/АРЕНА РЕЛИКВИЙ/,'Russian arena heading is present');
const executable=ui.replace(/^\s*\/\/.*$/gm,'');assert.match(executable,/t\("ОЗ","HP"\)/,'health is ОЗ in Russian and HP in opt-in English');assert.doesNotMatch(executable.replace(/t\("ОЗ","HP"\)/g,''),/\bHP\b/,'no unlocalized HP in the canonical UI');assert.doesNotMatch(executable,/\bXP\b/,'experience labels remain Russian in the canonical UI');
assert.match(ui,/ОЗ/,'numeric health labels use a Russian abbreviation');
assert.match(ui,/ОПЫТ/,'experience is labelled in Russian');
assert.doesNotMatch(engine,/Choose a modifier before starting a run|Not enough diamonds|Healing potion can only be used|Only equipment can be salvaged|Daily boss has already been attempted/,'engine-facing errors are localized');
assert.match(engine,/Перед началом забега выбери модификатор/,'engine validation errors are presented in Russian');
assert.doesNotMatch(ui,/Character is missing|Game engine is not ready|Previous battle is still active/,'UI runtime messages are localized');
assert.doesNotMatch(visuals,/CRITICAL!|STRIKE/,'battle hit feedback is localized');
assert.match(visuals,/КРИТИЧЕСКИЙ УДАР/,'critical hit feedback is Russian');
assert.doesNotMatch(html,/✦ CRIT/,'floating critical label is Russian');
assert.match(ui,/опыта/,'experience amounts use natural Russian declension');
assert.doesNotMatch(ui,/PUSH-/,'Latin PUSH label is absent from the game renderer');
assert.match(progression,/const tr=\(ru,en\)=>ru/,'canonical progression copy starts Russian before locale-flow translation');
assert.doesNotMatch(progression,/RU \/ EN|data-tbp="language"|Progression & Chronicles|Black Market|Tower Workshop|Push notifications|PUSH-|Push-уведомления|push-уведомления/,'no duplicate legacy language switch remains in progression');
assert.match(progression,/TOWERBOUND · РАЗВИТИЕ/,'progression badge keeps the game title and localizes the feature label');



const engineAssetRef=html.match(/rpg-rework-v2\.js\?v=\d+/)?.[0];
assert.ok(engineAssetRef&&serviceWorker.includes(engineAssetRef),'localized engine version is precached');
const visualRef=html.match(/towerbound-engine\.js\?v=[^"']+/)?.[0];assert.ok(visualRef&&serviceWorker.includes(visualRef),'current exact combat visuals version is precached');
const progressionAssetRef=html.match(/progression-24\.js\?v=\d+/)?.[0];
assert.ok(progressionAssetRef&&serviceWorker.includes(progressionAssetRef),'Russian-only progression module version is precached');
assert.match(browserSmoke,/does not offer a non-Russian interface switch/,'browser coverage verifies no duplicate progression language control');
assert.match(ui,/type="range" min="0" max="5" step="1" data-setting="volume_master"/,'account volume uses a 0–5 slider');
assert.match(ui,/volume_master:level\/5/,'slider changes are converted to real master volume');
assert.match(ui,/function requestPushNotifications\(\)/,'notification permission flow is implemented');
assert.match(ui,/navigator\.serviceWorker\.register\("\.\/service-worker\.js"/,'permission action registers the service worker');
assert.match(ui,/TB_PUSH_VAPID_PUBLIC_KEY/,'push subscription supports a future VAPID public key');
assert.match(battleCss,/\.tb-account-volume input\[type="range"\]/,'account volume slider has a horizontal visual style');
assert.match(battleCss,/\.tb-account-push-state/,'notification permission status is visible');
assert.match(serviceWorker,/addEventListener\('push'/,'service worker handles incoming push events');
assert.match(serviceWorker,/showNotification\(title, options\)/,'service worker displays delivered notifications');
assert.match(serviceWorker,/addEventListener\('notificationclick'/,'notification taps reopen the game');
assert.match(serviceWorker,/new URL\('\.\/', appBase\)/,'notification links resolve against the installed game scope');



console.log('Towerbound UI, volume slider and Web Push groundwork checks passed.');

const activeBattleCssRef=html.match(/\.\/battle-aaa-rebuild\.css\?v=\d+/)?.[0];
const activeUiRef=html.match(/\.\/rpg-rework-ui\.js\?v=\d+/)?.[0];
const activeCache=serviceWorker.match(/^const CACHE = 'towerbound-v(\d+)';$/m);
assert.ok(activeBattleCssRef&&serviceWorker.includes("'"+activeBattleCssRef+"'"),'current versioned battle CSS is precached');
assert.ok(activeUiRef&&serviceWorker.includes("'"+activeUiRef+"'"),'current versioned RPG UI is precached');
assert.ok(activeCache&&Number(activeCache[1])>=995,'PWA cache is invalidated for the current interface and push changes');
