const assert=require('node:assert/strict');const fs=require('node:fs');const manifest=JSON.parse(fs.readFileSync('manifest.json','utf8'));const html=fs.readFileSync('index.html','utf8');const js=fs.readFileSync('juice-pwa.js','utf8');const sw=fs.readFileSync('service-worker.js','utf8');const css=fs.readFileSync('juice-pwa.css','utf8');const styles=fs.readFileSync('styles.css','utf8');const ui=fs.readFileSync('rpg-rework-ui.js','utf8');const activeCss=fs.readFileSync('styles.css','utf8');assert.equal(manifest.display,'standalone');assert.equal(manifest.background_color,'#1a1a1a');assert.deepEqual(manifest.icons.map(x=>x.sizes),['192x192','512x512']);assert(manifest.icons.every(x=>x.type==='image/png'));assert(html.includes('rel="manifest"'));assert(html.includes('apple-mobile-web-app-capable'));assert(html.includes('juice-pwa.js'));for(const feature of ['localStorage','towerbound-profile-save-','tb-daily-chest-v1','usePotion','AudioContext','register'])assert(js.includes(feature),'Missing feature: '+feature);for(const feature of ['tb-float-up','tb-screen-shake','tb-ready-pulse'])assert(css.includes(feature),'Missing effect: '+feature);assert(sw.includes('caches.open'));
assert(sw.includes("event.data.type === 'TB_SKIP_WAITING'"),'waiting service worker must support explicit activation from the update button');
assert(js.includes("waiting.postMessage({type:'TB_SKIP_WAITING'})"),'update button must activate the waiting worker instead of only reloading the page');
assert(js.includes("button.textContent='Обновляем всё…'"),'update button must show that activation is in progress');
assert(ui.includes('class="tb-hero-slot tb-hero-slot-empty"')&&ui.includes('data-action="new"'),'character roster exposes a create slot while capacity remains');
assert(ui.includes('const max=Number(balance.account.max_characters)||6;')&&ui.includes('Array.from({length:max}'),'character roster renders exactly the configured number of slots and fills remaining slots with create actions');
const cacheVersion=sw.match(/const CACHE = 'towerbound-v(\d+)';/);assert(cacheVersion&&Number(cacheVersion[1])>=969,'service worker cache version must be present and current');
assert(/juice-pwa\.js\?v=\d+/.test(html),'app shell must load the corrected update controller');

assert(html.includes('href="./card-codex.css?v=1"'),'card codex stylesheet must be linked by the app shell');
assert(sw.includes("'./card-codex.css'"),'card codex stylesheet must be pre-cached for offline library screens');assert(sw.includes("self.addEventListener('fetch'"));
const versionedStart=sw.indexOf('const mustRevalidate = isHtml || isCode || url.search.length > 0;');
const versionedEnd=sw.indexOf('// Large media files stay cache-first',versionedStart);
assert(versionedStart>=0&&versionedEnd>versionedStart,'app shell and versioned assets must use the revalidation strategy');
const versionedHandler=sw.slice(versionedStart,versionedEnd);
assert(versionedHandler.includes("new Request(request, { cache: 'no-store' })"),'app shell and code must bypass Safari HTTP cache');
assert(versionedHandler.indexOf('await fetch(freshRequest)')>=0&&versionedHandler.indexOf('await fetch(freshRequest)')<versionedHandler.indexOf('await fallback()'),'app shell and code must revalidate before calling offline fallback');
assert(/const cache = await caches\.open\(CACHE\);[\s\S]*?const cached = await cache\.match\(request\)/.test(versionedHandler),'offline fallback must use exact request URL in the current release cache');
assert(!versionedHandler.includes("unversioned.search = ''"),'versioned assets must never fall back to an older unversioned cache entry');
const currentUiRef=html.match(/rpg-rework-ui\.js\?v=\d+/)?.[0];assert(currentUiRef,'app shell must version the current RPG UI script');
assert(sw.includes("'./"+currentUiRef+"'"),'service worker must precache the exact current RPG UI script version');
const currentCssRef=html.match(/styles\.css\?v=\d+/)?.[0];assert(currentCssRef,'app shell must version the current stylesheet');assert(sw.includes("'./"+currentCssRef+"'"),'service worker must precache the exact current stylesheet version');
assert(!sw.includes('ignoreSearch: true'),'service worker must never ignore asset version query strings');
assert(sw.includes(".catch(() => Response.error())"),'missing offline assets must fail instead of returning the HTML app shell');assert.equal((sw.match(/cache\.match\('\.\/index\.html'\)/g)||[]).length,1,'only failed page navigations may fall back to the current cached HTML shell');assert(/if \(isHtml\) \{\s*const shell = await cache\.match\('\.\/index\.html'\)/.test(versionedHandler),'HTML fallback guarded by navigation type');assert(!sw.includes(".catch(error => console.warn('Towerbound shell cache:'"),'a failed precache must abort service-worker installation and preserve the previous worker');console.log('Juice/PWA static integration checks passed');
assert(!ui.includes('TowerboundSkipFloorsOpen'), 'skip floors must use one confirmation workflow, not competing inline/global handlers');
assert(activeCss.includes('.tb-skip-floors-overlay{position:fixed!important;inset:0!important;z-index:1000002!important;'), 'skip confirmation must render above the fixed RPG root');
assert(ui.includes('data-skip-floors-confirm')&&ui.includes('data-skip-floors-close'), 'skip confirmation exposes explicit confirm and cancel actions');
assert(ui.includes('engine.voluntaryRestart(current.id)')&&ui.includes('selectedStage=latest.targetStage')&&ui.includes('showExpeditionMap();'), 'skip confirmation opens the selected floor expedition map through the active run engine');
assert(ui.includes('if(pendingSkipStage){selectedStage=pendingSkipStage;showExpeditionMap();}'),'skip flow resumes the selected stage through its expedition map');
console.log('Tower skip start-flow integration checks passed');
for (const key of ['xp_10','xp_20','xp_50','xp_100','heal_10','heal_25','heal_35','heal_50','drop_20','drop_50','drop_75','drop_100','repair_kit','silver_charm','potion_case','refine_10','refine_20','refine_guard','stone_cache','extra_socket','pity_token']) {
 assert(ui.includes('"'+key+'":ITEM_ART_BY_ID.'+key), 'shop product must use its dedicated item artwork: '+key);
}
for (const feature of ['bagRarityFilter','bagPurposeFilter','data-bag-filter','data-bag-rarity','data-bag-purpose','data-bag-sort','if(t.dataset.bagFilter!==undefined)','if(t.dataset.bagRarity!==undefined)','if(t.dataset.bagPurpose!==undefined)','bagPurposeFilter==="salvage"','if(bagFilter==="upgrades"&&!isUpgrade(item))','const itemKey=item=>String(item.itemId||item.type||"")']) {
 assert(ui.includes(feature), 'inventory filter must be present and wired: '+feature);
}
assert(activeCss.includes('.tb-bag-filter-panel'), 'inventory filters need a dedicated responsive layout');
assert(ui.includes('function healingPotionName(item)'), 'inventory must name each healing potion strength');
assert(ui.includes('const percent=Math.round((Number(item.healFraction)||0.35)*100)'), 'inventory potion description must match its actual healing fraction');
assert(ui.includes('if(fraction<=0.1)return NEW_ITEM_ART.smallHealingPotion'), 'small healing potions must use small-potion artwork');
assert(ui.includes('return NEW_ITEM_ART.healingScroll'), '50% healing scrolls must use scroll artwork');
assert(ui.includes('const SHOP_ITEM_DETAILS=Object.freeze({'), 'shop inventory items need explicit names and descriptions');
assert(ui.includes('const catalog=SHOP_ITEM_DETAILS[item.itemId||item.type]'), 'inventory must resolve purchased shop item metadata');
assert(ui.includes('return catalog.name;'), 'inventory cards must display catalog names for purchased upgrades');
const economy=JSON.parse(fs.readFileSync('configs/balance/economy.json','utf8'));
const activeShopBlock=ui.match(/const SHOP_ACTIVE_IDS=new Set\(\[([\s\S]*?)\]\);/)?.[1];
assert(activeShopBlock, 'shop must expose an explicit active product allowlist');
const activeShopIds=[...activeShopBlock.matchAll(/"([^"]+)"/g)].map(match=>match[1]);
for (const id of activeShopIds) {
 const listed=economy.silver_store[id]!==undefined||economy.diamond_store[id]!==undefined||
  [...(economy.silver_store.extra||[]),...(economy.diamond_store.extra||[])].some(item=>item.id===id);
 assert(listed, 'active shop product must exist in the live economy: '+id);
 assert(id.startsWith('heal_')||economy.consumables[id], 'active shop product must have a supported effect: '+id);
 assert(ui.includes(id+':{name:'), 'active shop product must have a readable name and description: '+id);
}




