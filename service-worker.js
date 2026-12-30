'use strict';

const CACHE = 'towerbound-v1933';
importScripts('./media-hashes.js');

// Persistent media is addressed by the exact URL (including its original query)
// and the repository blob identity. It survives unrelated shell updates.
const MEDIA_CACHE = 'towerbound-media-hash-v1';
const MAX_MEDIA_BYTES = 64 * 1024 * 1024;
const MAX_MEDIA_ENTRIES = 300;
const MAX_MEDIA_OBJECT = 8 * 1024 * 1024;
const MEDIA_SIZE_HEADER = 'x-tb-media-bytes';
let mediaWrites = Promise.resolve();
let mediaPending = 0;
const MAX_MEDIA_PENDING = 6;
// The fixed root hearth atlases are all below 512 KiB. Reserve only bounded
// extra slots for already requested images in a densely furnished room.
const HEARTH_ROOT_MEDIA = new Set(['decor.webp','decor-1.webp','decor-2.webp','decor-3.webp','decor-4.webp','decor-5.webp','decor-6.webp','decor-7.webp','hearth-private.webp','hearth-rest.webp','hearth-walk.webp','hearth-wings.webp','rooms.webp']);
const MAX_HEARTH_BYTES = 512 * 1024;
const MAX_HEARTH_PENDING = HEARTH_ROOT_MEDIA.size;
const hearthMediaPending = new Set();
function mediaIdentity(request, url) {
  const scope = new URL(self.registration.scope);
  if (url.origin !== scope.origin || !url.pathname.startsWith(scope.pathname)) return null;
  if (request.headers.has('range') || (request.destination && request.destination !== 'image')) return null;
  const encoded = url.pathname.slice(scope.pathname.length);
  if (/%2f|%5c/i.test(encoded)) return null;
  let path;
  try { path = decodeURIComponent(encoded); } catch (_) { return null; }
  const hash = Object.prototype.hasOwnProperty.call(self.TB_MEDIA_HASHES, path) && self.TB_MEDIA_HASHES[path];
  if (!hash || !/^[0-9a-f]{40}$/.test(hash)) return null;
  // This is a private CacheStorage address; never fetched over the network.
  const key = new URL('__tb-media-cache-v1/' + hash, scope);
  key.searchParams.set('source', url.pathname + url.search);
  return { hash, key: key.href, hearthAtlas: HEARTH_ROOT_MEDIA.has(path) };
}

async function boundedMediaBytes(response, limit = MAX_MEDIA_OBJECT) {
  const length = Number(response.headers.get('content-length'));
  if (length > limit) return null;
  // Avoid allocating an unbounded body, even if the transfer omits Content-Length.
  if (!response.body?.getReader) {
    // Overflow must never allocate an unbounded body on implementations
    // without streaming access. Generic media keeps its legacy fallback.
    if (limit === MAX_HEARTH_BYTES) return null;
    const blob = await response.blob();
    return blob.size <= limit ? new Uint8Array(await blob.arrayBuffer()) : null;
  }
  const reader = response.body.getReader(), chunks = [];
  let size = 0;
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > limit) { reader.cancel().catch(() => {}); return null; }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) { bytes.set(chunk, offset); offset += chunk.byteLength; }
  return bytes;
}

async function verifiesMediaHash(bytes, hash) {
  if (!self.crypto?.subtle) return false;
  const header = new TextEncoder().encode('blob ' + bytes.byteLength + '\0');
  const input = new Uint8Array(header.length + bytes.byteLength);
  input.set(header); input.set(bytes, header.length);
  const digest = new Uint8Array(await self.crypto.subtle.digest('SHA-1', input));
  return [...digest].map(byte => byte.toString(16).padStart(2, '0')).join('') === hash;
}

async function saveMedia(identity, response) {
  // Do not persist errors, redirects, stale CDN bytes, or oversized media.
  if (!response?.ok || response.status !== 200 || response.redirected) return;
  const type = response.headers.get('content-type') || '';
  if (!/^image\//i.test(type)) return;
  const bytes = await boundedMediaBytes(response, identity.hearthAtlas ? MAX_HEARTH_BYTES : MAX_MEDIA_OBJECT);
  if (!bytes || !(await verifiesMediaHash(bytes, identity.hash))) return;
  const cache = await caches.open(MEDIA_CACHE);
  if (await cache.match(identity.key)) return;
  // Bounded FIFO. Read actual accounted response body sizes, not advertised
  // transfer sizes. Remove oldest first; no separate DB/localStorage metadata.
  const entries = [];
  let total = 0;
  for (const key of await cache.keys()) {
    const cached = await cache.match(key);
    const raw = cached?.headers.get(MEDIA_SIZE_HEADER);
    const size = raw === null || raw === undefined ? NaN : Number(raw);
    if (!Number.isSafeInteger(size) || size < 0 || size > MAX_MEDIA_OBJECT) {
      await cache.delete(key); continue;
    }
    entries.push({ key, size }); total += size;
  }
  while (entries.length >= MAX_MEDIA_ENTRIES || total + bytes.byteLength > MAX_MEDIA_BYTES) {
    const oldest = entries.shift();
    if (!oldest) return;
    if (await cache.delete(oldest.key)) total -= oldest.size;
  }
  const headers = new Headers(response.headers);
  headers.delete('content-encoding'); headers.delete('content-length');
  headers.set(MEDIA_SIZE_HEADER, String(bytes.byteLength));
  await cache.put(identity.key, new Response(bytes, { status: 200, headers }));
}

function canQueueMediaWrite(identity, response) {
  if (!response?.ok || (identity.hearthAtlas && hearthMediaPending.has(identity.key))) return false;
  if (mediaPending < MAX_MEDIA_PENDING) return true;
  // Preserve the generic cap. Only an already fetched, small, exact root
  // hearth atlas can use the bounded additional slots; no prefetch/retries.
  if (!identity.hearthAtlas || response.status !== 200 || response.redirected ||
      hearthMediaPending.size >= MAX_HEARTH_PENDING ||
      mediaPending >= MAX_MEDIA_PENDING + MAX_HEARTH_PENDING) return false;
  const length = Number(response.headers.get('content-length'));
  return Number.isSafeInteger(length) && length > 0 && length <= MAX_HEARTH_BYTES;
}

function queueMediaWrite(identity, response) {
  // A cache quota failure must not block rendering or game progression.
  mediaPending++;
  if (identity.hearthAtlas) hearthMediaPending.add(identity.key);
  const work = mediaWrites.then(() => saveMedia(identity, response));
  mediaWrites = work.catch(() => {}).finally(() => {
    mediaPending--;
    if (identity.hearthAtlas) hearthMediaPending.delete(identity.key);
  });
  return mediaWrites;
}
function serveMedia(event, identity) {
  const result = (async () => {
    try {
      const cache = await caches.open(MEDIA_CACHE);
      const cached = await cache.match(identity.key);
      if (cached) return { response: cached, write: Promise.resolve() };
    } catch (_) { /* cache unavailable; network still works */ }
    const response = await fetch(new Request(event.request, { cache: 'no-store' }));
    // Clone before returning the original stream to the client.
    const write = canQueueMediaWrite(identity, response) ? queueMediaWrite(identity, response.clone()) : Promise.resolve();
    return { response, write };
  })();
  event.respondWith(result.then(result => result.response).catch(() => Response.error()));
  event.waitUntil(result.then(result => result.write).catch(() => {}));
}
/* Tower map, unified mobile navigation, card battle arena and post-battle loot layout */
const SHELL = [
  './shop-touch-diagnostic.js?v=2',
  // visual210 phase 1 start
  './visual210-foundation.css?v=1653',
  './visual210-foundation.js?v=1',
  './visual210-creation.css?v=1647',
  './visual210-creation.js?v=1647',
  './visual210-map.css?v=1647',
  './visual210-map.js?v=1',
  './visual210-arena.css?v=2',
  './visual210-arena.js?v=1814',
  './visual210-cards.css?v=1',
  './visual210-cards.js?v=1689',
  // visual210 phase 1 end
  // visual210 phase 2 start
  './visual210-gear.js?v=1',
  './visual210-gear.css?v=1647',
  './visual210-progression.js?v=1845',
  './visual210-progression.css?v=1845',
  './visual210-rewards.js?v=1668',
  './visual210-rewards.css?v=1653',
  './visual210-community.js?v=1',
  './visual210-community.css?v=1647',
  './visual210-lira-polish.js?v=2',
  './visual210-lira-polish.css?v=1790',
  './assets/ui/visual210/lira/broken-seal.webp',
  './assets/ui/visual210/lira/closed-door.webp',
  './assets/ui/visual210/lira/ending-free.webp',
  './assets/ui/visual210/lira/ending-guardian.webp',
  './assets/ui/visual210/lira/ending-rewrite.webp',
  './assets/ui/visual210/lira/ending-together.webp',
  './assets/ui/visual210/lira/heart-seal.webp',
  './assets/ui/visual210/lira/red-thread.webp',
  './assets/ui/visual210/lira/threshold.webp',
  './assets/ui/visual210/lira/winter-garden.webp',
  // visual210 phase 2 end
  // visual210 phase 3 start
  './visual210-chapter-cinema.js?v=1',
  './visual210-chapter-cinema.css?v=1647',
  './visual210-ornaments.js?v=1',
  './visual210-ornaments.css?v=1823',
  './visual210-world-atmosphere.js?v=1647',
  './visual210-world-atmosphere.css?v=1652',
  './visual210-hero-relic.js?v=1795',
  './visual210-hero-relic.css?v=1668',
  './visual210-combat-status.js?v=1',
  './visual210-combat-status.css?v=1',
  './visual210-rig-direction.js?v=1662',
  './visual210-combat-cinema.js?v=1651',
  './visual210-scenes.js?v=1707',
  './visual210-art-polish.js?v=1',
  './visual210-art-polish.css?v=1',
  './visual210-art-scenes.css?v=1',
  './visual210-art-social.css?v=1',
  './marked-map-fix.css?v=1',
  './assets/ui/asset-polish/tower-cutout.webp',
  './marked-roster-fix.css?v=1',
  './marked-shop-fix.css?v=1',
  './mobile-audit-polish.css?v=1669',
  './community-approved-art.css?v=1',
  './assets/ui/asset-polish/community-blood-moon.webp',
  './assets/ui/asset-polish/section-title-plaque.webp',
  './assets/ui/visual210/rewards/potion-antidote.webp',
  './assets/ui/visual210/rewards/potion-drop-100.webp',
  './assets/ui/visual210/rewards/potion-drop-20.webp',
  './assets/ui/visual210/rewards/potion-drop-50.webp',
  './assets/ui/visual210/rewards/potion-drop-75.webp',
  './assets/ui/visual210/rewards/potion-heal-10.webp',
  './assets/ui/visual210/rewards/potion-heal-25.webp',
  './assets/ui/visual210/rewards/potion-heal-35.webp',
  './assets/ui/visual210/rewards/potion-heal-50.webp',
  './assets/ui/visual210/rewards/potion-pvp-xp.webp',
  './assets/ui/visual210/rewards/potion-xp-10.webp',
  './assets/ui/visual210/rewards/potion-xp-100.webp',
  './assets/ui/visual210/rewards/potion-xp-20.webp',
  './assets/ui/visual210/rewards/potion-xp-50.webp',
  './assets/ui/asset-polish/social.webp',
  './assets/ui/asset-polish/events/altar.webp',
  './assets/ui/asset-polish/events/camp.webp',
  './assets/ui/asset-polish/events/merchant.webp',
  './assets/ui/asset-polish/events/portal.webp',
  './assets/ui/asset-polish/events/prisoner.webp',
  './assets/ui/asset-polish/events/secret.webp',
  './assets/ui/asset-polish/events/spring.webp',
  './assets/ui/asset-polish/events/trap.webp',
  './assets/ui/asset-polish/events/treasure.webp',
  './assets/ui/asset-polish/events/trial.webp',
  './assets/ui/asset-polish/slots.webp',
  './assets/ui/asset-polish/jewelry.webp',
  './assets/ui/asset-polish/foundation.webp',
  './assets/ui/asset-polish/combat.webp',
  './assets/ui/asset-polish/tower.webp',
  './visual210-final.css?v=1653',
  './assets/ui/visual210/p5/archive.svg',
  './assets/ui/visual210/p5/defeat.svg',
  './assets/ui/visual210/p5/forge.svg',
  './assets/ui/visual210/p5/impact.svg',
  './assets/ui/visual210/p5/intro.svg',
  './assets/ui/visual210/p5/intro-storm.webp',
  './assets/ui/visual210/p5/forge.webp',
  './assets/ui/visual210/p5/archive.webp',
  './assets/ui/visual210/p5/throne.webp',
  './assets/ui/visual210/p5/temple.webp',
  './assets/ui/visual210/p5/treasure.webp',
  './assets/ui/visual210/p5/crypt.webp',
  './assets/ui/visual210/p5/temple.svg',
  './assets/ui/visual210/p5/throne.svg',
  './assets/ui/visual210/p5/tower-1.svg',
  './assets/ui/visual210/p5/tower-2.svg',
  './assets/ui/visual210/p5/tower-3.svg',
  './assets/ui/visual210/p5/tower-4.svg',
  './assets/ui/visual210/p5/tower-5.svg',
  './assets/ui/visual210/p5/treasure.svg',
  './assets/ui/visual210/p5/victory.svg',
  // visual210 phase 3 end
  // visual210 phase 4 start
  './visual210-card-gallery.js?v=1',
  './visual210-card-gallery.css?v=1648',
  './visual210-event-scenes.js?v=1',
  './visual210-event-scenes.css?v=1652',
  './visual210-collections.js?v=1',
  './visual210-collections.css?v=1648',
  './visual210-profile-social.js?v=1790',
  './visual210-profile-social.css?v=1647',
  './visual210-final-polish.js?v=1',
  './visual210-final-polish.css?v=1647',
  // visual210 phase 4 end
  './arena-light.js?v=1878',
  './tactical-council.css?v=1',
  './mobile-home-layout.css?v=4',
  './community-shared-reference-pass.css?v=1',
  './character-visual-reference-pass.css?v=1',
  './community-visual-reference-pass.css?v=2',
  './pass-rating-visual-reference-pass.css?v=1',
  './endgame-tower-visual-reference-pass.css?v=1674',
  './arena-visual-reference-pass.css?v=2',
  './creation-visual-reference-pass.css?v=1',
  './equipment-refine-glow.css?v=3',
  './combat-depth-pass.css?v=1807',
  './roadmap6-mobile-geometry.css?v=1',
  './roadmap7-target-drag.css?v=1',
  './roadmap8-status-info.css?v=1',
  './roadmap10-reactions.css?v=2',
  './roadmap13-training.css?v=1674',
  './final-roster-home-map.css?v=2',
  './final-profile-reconstruction.css?v=1852',
  './final-shop-account-lira.css?v=1',
  './final-community-reconstruction.css?v=1',
  './final-combat-reconstruction.css?v=1',

  './assets/characters/female/shaman.webp',
  './assets/characters/female/portrait-shaman.webp',
  './assets/characters/female/portrait-elemental.webp',
  './assets/characters/female/portrait-duelist.webp',
  './assets/characters/female/portrait-dragonkin.webp',
  './assets/characters/female/portrait-destroyer.webp',
  './assets/characters/female/portrait-bishop.webp',
  './assets/characters/female/portrait-assassin.webp',
  './assets/characters/female/elemental.webp',
  './assets/characters/female/duelist.webp',
  './assets/characters/female/dragonkin.webp',
  './assets/characters/female/destroyer.webp',
  './assets/characters/female/bishop.webp',
  './assets/characters/female/assassin.webp',
  './assets/ui/reference-pass/progression/thorn-frame.svg',
  './towerbound-motion.js?v=1706',
  './towerbound-visual-polish.css?v=2',
  './towerbound-visual-polish.js?v=1701',
  './towerbound-visual-evolution.css?v=5',
  './towerbound-combat-atmosphere.css?v=1649',
  './towerbound-visual-evolution.js?v=1701',
  './towerbound-design-system.css?v=1',
  './towerbound-motion.css?v=1706',
  './combat-tactics.js?v=1900',
  './combat-combos.js?v=1799',
  './cards-expansion.js?v=1766',
  './cards-battle-mods.js?v=1',
  './combat-objectives.js?v=1666',
  './combat-depth.js?v=1806',
  './living-tower-chapters.js?v=1799',
  './tower-expedition-map.js?v=1704',
  './living-tower-evolution.js?v=1704',
  './living-tower-combat-rules.js?v=1799',
  './living-tower-adventures.js?v=1895',
  './living-tower-view.js?v=1885',
  './aaa-onboarding.css?v=1707',
  './living-tower.css?v=1704',
  './living-reference.css?v=1774',
  './combat-reference-layout.css?v=1856',
  './mobile-screen-fit.css?v=1889',
  './desktop-adaptive.css?v=1869',
  './gothic-art.css?v=1662',
  './towerbound-reference-map-assets.css?v=15',
  './art/assets/TowerBound_UI_Assets/map-custom/map-node-sprite.jpg',
  './art/assets/TowerBound_UI_Assets/map-custom/map-route-sprite.jpg',
  './bottom-nav-art.css?v=3',
  './visual-review-fixes.css?v=28',
  './card-unlocks.js?v=1',
  './assets/cards/placeholder/assassin-attack.svg',
  './assets/cards/placeholder/assassin-defense.svg',
  './assets/cards/placeholder/assassin-power.svg',
  './assets/cards/placeholder/assassin-skill.svg',
  './assets/cards/placeholder/bishop-attack.svg',
  './assets/cards/placeholder/bishop-defense.svg',
  './assets/cards/placeholder/bishop-power.svg',
  './assets/cards/placeholder/bishop-skill.svg',
  './assets/cards/placeholder/destroyer-attack.svg',
  './assets/cards/placeholder/destroyer-defense.svg',
  './assets/cards/placeholder/destroyer-power.svg',
  './assets/cards/placeholder/destroyer-skill.svg',
  './assets/cards/placeholder/dragonkin-attack.svg',
  './assets/cards/placeholder/dragonkin-defense.svg',
  './assets/cards/placeholder/dragonkin-power.svg',
  './assets/cards/placeholder/dragonkin-skill.svg',
  './assets/cards/placeholder/duelist-attack.svg',
  './assets/cards/placeholder/duelist-defense.svg',
  './assets/cards/placeholder/duelist-power.svg',
  './assets/cards/placeholder/duelist-skill.svg',
  './assets/cards/placeholder/elemental-attack.svg',
  './assets/cards/placeholder/elemental-defense.svg',
  './assets/cards/placeholder/elemental-power.svg',
  './assets/cards/placeholder/elemental-skill.svg',
  './assets/cards/placeholder/shaman-attack.svg',
  './assets/cards/placeholder/shaman-defense.svg',
  './assets/cards/placeholder/shaman-power.svg',
  './assets/cards/placeholder/shaman-skill.svg',
  './assets/arenas/vault-01.webp',
  './assets/MAPA.jpg',
  './assets/Chest.jpg',
  './assets/Mod1.jfif',
  './assets/Mod2.jfif',
  './assets/Mod3.jfif',
  './assets/mod4.jfif',
  './assets/ModAll.jpg',
  './assets/Map.jpg',
  './assets/Pers.jpg',
  './assets/Prog.jpg',
  './assets/Soob.jpg',
  './assets/Mag.jpg',
  './assets/Akk.jpg',
  './',
  './index.html',
  './mobile-readability.css?v=1882',
  './lira-companion.css?v=26',
  './sheet-assets-v4.css?v=6',
  './animations-v1.css?v=13',
  './animations-v1.js?v=1911',
  './lira-name.js?v=1857',
  './wayfinder.css?v=1797',
  './alert-badges.js?v=1839',
  './lira-live-portrait.js?v=1907',
  './lira-companion.js?v=1912',
  './assets/companions/lira/lira-main.svg',
  './assets/companions/lira/lira-smirk.svg',
  './assets/companions/lira/lira-laugh.svg',
  './assets/companions/lira/lira-annoyed.svg',
  './assets/companions/lira/lira-flirt.svg',
  './assets/item-art/09-consumables/01-potions/C11_08_stimulant.png',
  './assets/item-art/09-consumables/01-potions/C11_09_elixir.png',
  './assets/item-art/09-consumables/01-potions/C11_10_rainbow_elixir.png',
  './assets/item-art/09-consumables/02-scrolls-mana-stones/C12_09_magic_hourglass.png',
  './assets/item-art/09-consumables/01-potions/C11_01_small_healing_potion.png',
  './assets/item-art/09-consumables/01-potions/C11_02_healing_potion.png',
  './assets/item-art/09-consumables/01-potions/C11_03_large_healing_potion.png',
  './assets/item-art/10-materials/07-currency-treasures/C22_04_copper_coin.png',
  './assets/item-art/10-materials/07-currency-treasures/C22_03_silver_coin.png',
  './assets/item-art/10-materials/07-currency-treasures/C22_01_gold_coin.png',
  './assets/item-art/10-materials/07-currency-treasures/C22_02_pile_of_gold_coins.png',
  './assets/item-art/10-materials/05-tools/C20_14_whetstone.png',
  './assets/item-art/10-materials/03-crystals/C18_08_white_crystal.png',
  './assets/item-art/09-consumables/02-scrolls-mana-stones/C12_10_ward_charm.png',
  './assets/item-art/10-materials/04-keys-chests/C19_10_golden_chest.png',
  './assets/item-art/10-materials/01-ores-gems/C15_14_diamond.png',
  './assets/item-art/10-materials/04-keys-chests/C19_07_seal_key.png',
  './assets/item-art/08-equipment/03-headwear/C07_08_crown.png',
  './assets/item-art/10-materials/03-crystals/C18_01_red_crystal.png',
  './assets/item-art/10-materials/03-crystals/C18_07_violet_crystal.png',
  './assets/item-art/09-consumables/02-scrolls-mana-stones/C12_08_remove_curse_scroll.png',
  './native-pwa.css?v=18',
  './rpg-2000h.css?v=1',
  './card-codex.css?v=1',
  './assets/ui/art-sprites.css?v=5',
  './assets/skills/fire.png?v=11',
  './assets/icons/ghost.svg?v=1',
  './assets/map-icons/battle.svg',
  './assets/map-icons/elite.svg',
  './assets/map-icons/treasure.svg',
  './assets/map-icons/cache.svg',
  './assets/map-icons/rest.svg',
  './assets/map-icons/event.svg',
  './assets/map-icons/merchant.svg',
  './assets/map-icons/passage.svg',
  './assets/map-icons/boss.svg',
  './assets/icons/shield.svg?v=11',
  './towerbound-engine.js?v=1647',
  './aaa-onboarding.js?v=1932',
  './locale-core.js?v=1707',
  './locale-cycle2-shop-account.js?v=1910',
  './locale-flow.js?v=1911',
  './locale-canon.js?v=1768',
  './locale-flow.css?v=1707',
  './aaa-card-locale-en.js?v=1766',
  './locale-social.js?v=1916',
  './aaa-menu-standard.js?v=1707',
  './aaa-menu-standard.css?v=1707',

  './refuge-ngplus.js?v=1887', './hearth.css?v=14', './hearth-ux-polish.css?v=1925', './hearth-motion.css?v=1923', './hearth-room-art.css?v=1924', './hearth-layout-presets.css?v=1924', './hearth-dialogue.js?v=1930', './hearth-motion.js?v=1923', './hearth-sound.js?v=1925', './hearth-room-art.js?v=1926', './hearth-layout-presets.js?v=1924', './hearth-resident-activity.js?v=1926', './hearth.js?v=20', './rpg-rework-v2.js?v=1894-house2', './rooms.webp', './decor.webp', './decor-1.webp', './decor-2.webp', './decor-3.webp', './decor-4.webp', './decor-5.webp', './decor-6.webp', './decor-7.webp',
  './towerbound-diagnostics.js?v=1',
  './utils.js?v=1704',
  './styles.css?v=1171',
  './assets/ui/main-menu/bottom-navigation-gothic.png',
  './premium-dark-fantasy.css?v=11',
  './towerbound-ui-fixes.css?v=8',
  './towerbound-screens-reforge.css?v=9',
  './battle-aaa-rebuild.css?v=1880',
  './battle-arena-v2.css?v=5',
  './battle-hud-reference.css?v=8',
  './battle-reference-assets.css?v=4',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/initiative_title_plaque.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/button_pause.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/top_controls_strip.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/initiative_slot_active_frame.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/button_settings.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/initiative_bar_empty_portrait_slots.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/button_speed.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/button_home.png',
  './art/assets/TowerBound_Arena_UI_Assets/01_initiative/initiative_slot_frame.png',
  './art/assets/TowerBound_Arena_UI_Assets/03_command_panel/potion_button_blank_count.png',
  './art/assets/TowerBound_Arena_UI_Assets/03_command_panel/energy_orb_blank.png',
  './art/assets/TowerBound_Arena_UI_Assets/03_command_panel/hero_portrait_frame_only.png',
  './art/assets/TowerBound_Arena_UI_Assets/03_command_panel/button_end_turn.png',
  './art/assets/TowerBound_Arena_UI_Assets/03_command_panel/combat_command_panel_blank.png',
  './art/assets/TowerBound_Arena_UI_Assets/04_bottom_controls/event_message_plate_blank.png',
  './art/assets/TowerBound_Arena_UI_Assets/04_bottom_controls/deck_button_no_count.png',
  './art-runtime-overrides.css?v=2',
  './art-ui-atlas.css?v=2',
  './main-menu-art.css?v=6',
  './main-menu-v2.css?v=6',
  './community-reference.css?v=9',
  './community-fullscreen.css?v=3',
  './community-rebuild.css?v=3',
  './shop-rebuild.css?v=5',
  './final-polish.css?v=6',
  './deck-cards-fix.css?v=7',
  './hero-roster-portraits.css?v=9',
  './tower-battle.css?v=2',
  './guild-reference.css?v=5',
  './friends-reference.css?v=9',
  './pass-reference.css?v=8',
  './endgame-reference.css?v=12',
  './character-reference.css?v=7',
  './talent-review.css?v=1',
  './bag-review.css?v=1',
  './hero-select-review.css?v=6',
  './continue-run-reference.css?v=4',
  './assets/ui/main-menu/v2/start-capsule-blank.png',
  './rating-reference.css?v=7',
  './tower-reference.css?v=6',
  './progress-reference.css?v=2',
  './progress-rebuild.css?v=3',
  './inventory-rebuild.css?v=4',
  './deck-systems.css?v=3',
  './assets/ui/reference-v3/guild-ribbon-blank.png',
  './tower-home-reference.css?v=21',
  './battle-final-fit.css?v=1',
  './community-game-style.css?v=2',
  './hero-select-skin.css?v=22',
  './progress-fill.css?v=5',
  './tower-home-reference-rebuild.css?v=10',
  './character-rebuild.css?v=2',
  './character-fill.css?v=2',
  './screen-fill.css?v=2',
  './phone-screen-fit.css?v=3',
  './inventory-hub.css?v=7',
  './inventory-ux.css?v=1790',
  './equipment-sheet-ui.css?v=15',
  './deck-hub.css?v=1856',
  './deck-pair-synergy.css?v=1897',
  './hero-select-ref.css?v=1',
  './stats-ref.css?v=10',
  './assets/ui/main-menu/tb-menu-background.jpg',
  './assets/ui/main-menu/hero-assassin-avatar.jpg',
  './assets/ui/main-menu/tower-assassin-home-firefly-wide.jpg',
  './assets/ui/main-menu/map-icon.png',
  './assets/ui/main-menu/hero-icon.png',
  './assets/ui/main-menu/progress-icon.png',
  './assets/ui/main-menu/community-icon.png',
  './assets/ui/main-menu/chest-icon.png',
  './assets/ui/main-menu/account-icon.png',
  './assets/ui/main-menu/battle-icon.png',
  './assets/ui/main-menu/skull-icon.png',
  './assets/ui/main-menu/trophy-icon.png',
  './assets/ui/main-menu/start-button-frame.png',
  './assets/ui/main-menu/main-panel-frame.png',
  './assets/ui/main-menu/portrait-panel-frame.png',
  './assets/ui/main-menu/gold-divider.png',
  './assets/ui/main-menu/small-button-frame.png',
  './art/assets/ui/frames/frame-steel-wide.png',
  './art/assets/ui/frames/frame-steel-double.png',
  './art/assets/ui/frames/frame-bronze-wide.png',
  './art/assets/ui/frames/frame-iron-wide.png',
  './art/assets/ui/frames/frame-ornate-left.png',
  './art/assets/ui/frames/frame-ornate-right.png',
  './art/assets/ui/frames/medallion-round.png',
  './art/assets/ui/frames/medallion-octagon.png',
  './art/assets/ui/controls/control-panel-steel.png',
  './art/assets/ui/controls/control-panel-bronze.png',
  './art/assets/ui/controls/control-bar-steel.png',
  './art/assets/ui/controls/control-bar-bronze.png',
  './art/assets/ui/controls/control-slot-cross.png',
  './art/assets/ui/controls/control-slot-sword.png',
  './art/assets/ui/controls/control-slot-shield.png',
  './art/assets/ui/controls/control-slot-chest.png',
  './art/assets/ui/controls/control-slot-boot.png',
  './art/assets/ui/controls/control-slot-badge.png',
  './art/assets/ui/controls/control-slot-star.png',
  './art/assets/ui/controls/control-slot-rune.png',
  './art/assets/ui/controls/control-slot-empty.png',
  './art/assets/ui/controls/control-frame-square-03.png',
  './art/assets/ui/controls/control-flask-slot.png',
  './art/assets/ui/controls/control-orb-bronze-01.png',
  './art/assets/ui/controls/control-orb-bronze-02.png',
  './art/assets/ui/controls/control-orb-bronze-03.png',
  './art/assets/ui/controls/control-shield-crest.png',
  './art/assets/ui/controls/control-shield-hex.png',
  './art/assets/ui/controls/control-shield-angle.png',
  './art/assets/ui/map/map-node-compass.png',
  './art/assets/ui/map/map-node-sigil.png',
  './art/assets/ui/map/map-panel-square.png',
  './art/assets/ui/map/map-node-gold.png',
  './art/assets/ui/map/map-panel-hex.png',
  './art/assets/ui/map/map-gate-rail.png',
  './art/assets/ui/map/map-panel-wide.png',
  './art/assets/cards/card-art-01.jpg',
  './art/assets/cards/card-art-02.jpg',
  './art/assets/cards/card-art-03.jpg',
  './art/assets/cards/card-art-04.jpg',
  './art/assets/cards/card-art-05.jpg',
  './art/assets/cards/card-art-06.jpg',
  './hero-fullbody-fit.css?v=1',
  './tower-home-pass2.css?v=1',
  './talent-tiers.css?v=2',
  './hero-select-pass.css?v=1',
  './hero-delete.css?v=2',
  './login-pass.css?v=1',
  './sheet-pass.css?v=7',
  './polish-pass.css?v=7',
  './modules-pass.css?v=1',
  './battle-fan-pass.css?v=1',
  './battle-layout-fit.css?v=2',
  './art/assets/boss-abyssal-wyrm-cutout.png',
  './art/assets/enemy-abyssal-wyrm.png',
  './art/assets/boss-executioner-knight-cutout.png',
  './art/assets/boss-frostbound-sentinel-cutout.png',
  './art/assets/boss-plague-hierophant-cutout.png',
  './art/assets/class-emblem-arrows.png',
  './art/assets/class-emblem-crossed-blades.png',
  './art/assets/class-emblem-elements.png',
  './art/assets/class-emblem-eye.png',
  './art/assets/class-emblem-fire.png',
  './art/assets/class-emblem-lightning.png',
  './art/assets/control-panel-iron.png',
  './art/assets/control-panel-steel.png',
  './art/assets/control-slot-icons-a.png',
  './art/assets/control-slot-icons-b.png',
  './art/assets/equipment-chest-armor.png',
  './art/assets/equipment-potion.png',
  './art/assets/equipment-robe.png',
  './art/assets/equipment-warhammer.png',
  './art/assets/hero-assassin-cutout.png',
  './art/assets/hero-assassin.png',
  './art/assets/hero-bishop-cutout.png',
  './art/assets/hero-bishop.png',
  './art/assets/hero-destroyer-cutout.png',
  './art/assets/hero-destroyer.png',
  './art/assets/hero-dragonkin-cutout.png',
  './art/assets/hero-dragonkin.png',
  './art/assets/hero-duelist-cutout.png',
  './art/assets/hero-duelist.png',
  './art/assets/hero-elemental-lord-cutout.png',
  './art/assets/hero-elemental-lord.png',
  './art/assets/hero-shaman-cutout.png',
  './art/assets/hero-shaman.png',
  './art/assets/map-panel-middle-left.png',
  './art/assets/map-panel-middle-right.png',
  './art/assets/map-panels-paths-lower.png',
  './art/assets/relic-legendary-cutout.png',
  './art/assets/spec-assassin-bleed.png',
  './art/assets/spec-assassin-poison.png',
  './art/assets/spec-assassin-shadow.png',
  './art/assets/spec-bishop-banishment.png',
  './art/assets/spec-bishop-healing.png',
  './art/assets/spec-bishop-sanctuary.png',
  './art/assets/spec-destroyer-fists.png',
  './art/assets/spec-destroyer-shield.png',
  './art/assets/spec-destroyer-twohand.png',
  './art/assets/spec-duelist-dual-wield.png',
  './art/assets/spec-duelist-rapier.png',
  './art/assets/spec-duelist-sword-shield.png',
  './art/assets/spec-elemental-dark.png',
  './art/assets/spec-elemental-earth.png',
  './art/assets/spec-elemental-lord-dark.png',
  './art/assets/spec-elemental-lord-earth.png',
  './art/assets/spec-elemental-lord-water.png',
  './art/assets/spec-elemental-water.png',
  './art/assets/spec-shaman-dark-gods.png',
  './art/assets/spec-shaman-nature.png',
  './art/assets/spec-shaman-spirits.png',
  './assets/ui/branch-badges/assassin-bleed.png',
  './assets/ui/branch-badges/assassin-poison.png',
  './assets/ui/branch-badges/assassin-execution.png',
  './assets/ui/branch-badges/bishop-exorcism.png',
  './assets/ui/branch-badges/bishop-healing.png',
  './assets/ui/branch-badges/bishop-buffs.png',
  './assets/ui/branch-badges/shaman-spirits.png',
  './assets/ui/branch-badges/shaman-dark_gods.png',
  './assets/ui/branch-badges/shaman-nature.png',
  './assets/ui/branch-badges/destroyer-fists.png',
  './assets/ui/branch-badges/destroyer-greatsword.png',
  './assets/ui/branch-badges/destroyer-wand_shield.png',
  './assets/ui/branch-badges/elemental-darkness.png',
  './assets/ui/branch-badges/elemental-water.png',
  './assets/ui/branch-badges/elemental-earth.png',
  './assets/ui/branch-badges/duelist-dual_swords.png',
  './assets/ui/branch-badges/duelist-sword_shield.png',
  './assets/ui/branch-badges/duelist-rapier.png',
  './assets/ui/branch-badges/dragonkin-fire_dragon.png',
  './assets/ui/branch-badges/dragonkin-ice_dragon.png',
  './assets/ui/branch-badges/dragonkin-black_dragon.png',
  './art/assets/status-armor.png',
  './art/assets/status-curse.png',
  './art/assets/status-defense.png',
  './art/assets/status-energy.png',
  './art/assets/status-fire.png',
  './art/assets/status-frost.png',
  './art/assets/status-ice.png',
  './art/assets/status-nature.png',
  './art/assets/status-vulnerability.png',
  './art/assets/status-weakness.png',
  './art/assets/equipment/equipment-greatsword.png',
  './art/assets/equipment/equipment-warhammer.png',
  './art/assets/equipment/equipment-chest-armor.png',
  './art/assets/equipment/equipment-cloak.png',
  './art/assets/equipment/equipment-potion-red.png',
  './art/assets/equipment/equipment-potion-green.png',
  './art/assets/ui/frames/frame-flourish-left.png',
  './art/assets/ui/frames/frame-scroll-bar.png',
  './art/assets/ui/frames/frame-cylinder-left.png',
  './art/assets/ui/frames/frame-divider-chain.png',
  './art/assets/ui/frames/frame-curl-left.png',
  './art/assets/ui/frames/frame-curl-right.png',
  './art/assets/ui/map/map-curved-path.png',
  './art/assets/ui/map/map-road-glow.png',
  './art/assets/ui/map/map-node-oval.png',
  './art/assets/ui/controls/control-chevron-up.png',
  './art/assets/ui/controls/control-lock-closed.png',
  './assets/battle-ui/panel-frame.svg',
  './assets/battle-ui/button-frame.svg',
  './assets/battle-ui/card-frame.svg',
  './assets/battle-ui/cost-medallion.svg',
  './assets/battle-ui/portrait-frame.svg',
  './assets/battle-ui/energy-orb-rim.svg',
  './assets/battle-ui/card-title-plaque.svg',
  './assets/battle-ui/divider-plaque.svg',
  './assets/battle-ui/initiative-ring-active.svg',
  './assets/battle-ui/initiative-ring.svg',
  './assets/battle-ui/card-inner-etch.svg',
  './assets/battle-ui/card-frame-relic.svg',
  './assets/battle-ui/card-frame-arcane.svg',
  './towerbound-stage4-6-polish.css?v=1674',
  './inventory-shop-equipment-polish.css?v=1',
  './assets/ui/sections/talents-crystal-tree.jpg',
  './assets/ui/sections/reward-treasure-chest.jpg',
  './specialization-panel.css?v=1704',
  './talent-tree-mobile.css?v=7',
  './rpg-rework-ui.css.js?v=1015',
  './deck-synergy.js?v=1823',
  './deck-pair-synergy.js?v=1897',
  './towerbound-haptics.js?v=1',
  './elite-tactics.js?v=1905',
  './enemy-cards.js?v=1704',
  './run-deck-systems.js?v=1834',
  './combat-card-history.js?v=1674',
  './battle-card-history.css?v=1670',
  './run-systems-polish.css?v=1678',
  './deep-build-combos.js?v=1863',
  './tower-factions.js?v=1676',
  './arena-tournament.js?v=1871',
  './arena-tournament-profile.js?v=1871',
  './arena-tournament-ui.js?v=1918',
  './arena-tournament.css?v=1871',
  './assets/ui/arena-tournament/hall-shattered-crown.webp',
  './assets/ui/arena-tournament/deck-altar.webp',
  './assets/ui/arena-tournament/timer.webp',
  './assets/ui/arena-tournament/victory.webp',
  './assets/ui/arena-tournament/defeat.webp',
  './assets/ui/arena-tournament/button.webp',
  './assets/ui/arena-tournament/shield.webp',
  './assets/gothic/buttons/amber-dark.webp',
  './assets/gothic/buttons/disabled.webp',
  './assets/ui/stats-ref/avatar-ring.png',
  './assets/ui/main-menu/v2/shield-ornate-dark.png',
  './assets/ui/visual210/symbols/axe.webp',
  './assets/ui/visual210/symbols/arcane.webp',
  './assets/ui/visual210/symbols/poison.webp',
  './assets/ui/visual210/symbols/blood.webp',
  './assets/ui/visual210/symbols/skull.webp',
  './assets/ui/visual210/hero/effect-health.webp',
  './assets/characters/rear/specializations/male-assassin-bleed.webp',
  './assets/characters/rear/specializations/male-assassin-poison.webp',
  './assets/characters/rear/specializations/male-assassin-execution.webp',
  './assets/characters/rear/specializations/female-assassin-bleed.webp',
  './assets/characters/rear/specializations/female-assassin-poison.webp',
  './assets/characters/rear/specializations/female-assassin-execution.webp',
  './assets/characters/rear/specializations/male-bishop-buffs.webp',
  './assets/characters/rear/specializations/male-bishop-exorcism.webp',
  './assets/characters/rear/specializations/male-bishop-healing.webp',
  './assets/characters/rear/specializations/female-bishop-buffs.webp',
  './assets/characters/rear/specializations/female-bishop-exorcism.webp',
  './assets/characters/rear/specializations/female-bishop-healing.webp',
  './assets/characters/rear/specializations/male-dragonkin-black_dragon.webp',
  './assets/characters/rear/specializations/male-dragonkin-fire_dragon.webp',
  './assets/characters/rear/specializations/male-dragonkin-ice_dragon.webp',
  './assets/characters/rear/specializations/female-dragonkin-black_dragon.webp',
  './assets/characters/rear/specializations/female-dragonkin-fire_dragon.webp',
  './assets/characters/rear/specializations/female-dragonkin-ice_dragon.webp',
  './assets/characters/rear/specializations/male-destroyer-fists.webp',
  './assets/characters/rear/specializations/male-destroyer-greatsword.webp',
  './assets/characters/rear/specializations/male-destroyer-wand_shield.webp',
  './assets/characters/rear/specializations/male-duelist-dual_swords.webp',
  './assets/characters/rear/specializations/male-duelist-rapier.webp',
  './assets/characters/rear/specializations/male-duelist-sword_shield.webp',
  './assets/characters/rear/specializations/male-elemental-darkness.webp',
  './assets/characters/rear/specializations/male-elemental-earth.webp',
  './assets/characters/rear/specializations/male-elemental-water.webp',
  './assets/characters/rear/specializations/male-shaman-dark_gods.webp',
  './assets/characters/rear/specializations/male-shaman-nature.webp',
  './assets/characters/rear/specializations/male-shaman-spirits.webp',
  './assets/characters/rear/specializations/female-destroyer-fists.webp',
  './assets/characters/rear/specializations/female-destroyer-greatsword.webp',
  './assets/characters/rear/specializations/female-destroyer-wand_shield.webp',
  './assets/characters/rear/specializations/female-duelist-dual_swords.webp',
  './assets/characters/rear/specializations/female-duelist-rapier.webp',
  './assets/characters/rear/specializations/female-duelist-sword_shield.webp',
  './assets/characters/rear/specializations/female-elemental-darkness.webp',
  './assets/characters/rear/specializations/female-elemental-earth.webp',
  './assets/characters/rear/specializations/female-elemental-water.webp',
  './assets/characters/rear/specializations/female-shaman-dark_gods.webp',
  './assets/characters/rear/specializations/female-shaman-nature.webp',
  './assets/characters/rear/specializations/female-shaman-spirits.webp',
  './assets/ui/pve-foreground/stone.webp',
  './assets/ui/pve-foreground/forest.webp',
  './assets/ui/pve-foreground/ember.webp',
  './assets/ui/pve-foreground/frost.webp',
  './assets/ui/pve-foreground/water.webp',
  './assets/ui/pve-foreground/void.webp',
  './pve-world-art.js?v=1881',
  './pve-world-art.css?v=1755',
  './chronicle-shop-art.css?v=1757',
  './combat-forecast-display.js?v=1917',
  './combat-hand-modes.js?v=1918',
  './pve-perspective.js?v=1920',
  './mob-motion.js?v=1880',
  './mob-motion.css?v=1812',
  './boss-motion.js?v=1880',
  './boss-motion.css?v=1816',
  './assets/vendor/gsap.min.js',
  './aaa-perspective-motion.js?v=1884',
  './boss-identity.js?v=1931',
  './pve-cinema.js?v=1931',
  './aaa-perspective-motion.css?v=1879',
  './combat-status-atlas.css?v=1880',
  './assets/atlases/combat-status.webp',
  './pve-cinema.css?v=1931',
  './boss-identity.css?v=1931',
  './assets/ui/visual210/symbols/idol.webp',
  './assets/ui/main-menu/v2/swords-crossed.png',
  './assets/ui/visual210/symbols/fireball.webp',
  './assets/ui/visual210/symbols/lightning.webp',
  './assets/ui/visual210/symbols/nature.webp',
  './pve-perspective.css?v=1830',
  './assets/ui/pve-perspective-hud/hud-wing.webp',
  './assets/ui/pve-perspective-hud/hud-medallion.webp',
  './assets/ui/pve-perspective-hud/draw-deck.webp',
  './assets/ui/pve-perspective-hud/discard-deck.webp',
  './assets/characters/rear/male-assassin.webp',
  './assets/characters/rear/male-destroyer.webp',
  './assets/characters/rear/male-dragonkin.webp',
  './assets/characters/rear/male-bishop.webp',
  './assets/characters/rear/male-duelist.webp',
  './assets/characters/rear/male-elemental.webp',
  './assets/characters/rear/male-shaman.webp',
  './assets/characters/rear/female-assassin.webp',
  './assets/characters/rear/female-bishop.webp',
  './assets/characters/rear/female-destroyer.webp',
  './assets/characters/rear/female-dragonkin.webp',
  './assets/characters/rear/female-duelist.webp',
  './assets/characters/rear/female-elemental.webp',
  './assets/characters/rear/female-shaman.webp',
  './aaa-card-art.js?v=1704',
  './lira-voice-manifest.js?v=1738',
  './lira-chat-voice-manifest.js?v=1752',
  './aaa-speech.js?v=1906',
  './visual-audit-character.css?v=1908',
  './visual-audit-combat.css?v=1908',
  './visual-audit-shop-account.css?v=1908',
  './visual-audit-map-world.css?v=1908',
  './visual-audit-community.css?v=1908',
  './visual-audit-cycle1-character.css?v=1909',
  './visual-audit-cycle1-combat.css?v=1909',
  './visual-audit-cycle1-shop-account.css?v=1909',
  './visual-cycle1-community.css?v=1909',
  './visual-audit-cycle1-map-world.css?v=1909',
  './visual-audit-cycle2-character.css?v=1910',
  './visual-audit-cycle2-combat.css?v=1910',
  './visual-cycle2-community.css?v=1910',
  './visual-audit-cycle2-lira.css?v=1910',
  './visual-audit-cycle2-map-world.css?v=1910',
  './visual-audit-cycle2-shop-account.css?v=1910',
  './visual-audit-cycle3-character.css?v=1911',
  './visual-cycle3-community.css?v=1911',
  './visual-audit-cycle3-map-world.css?v=1911',
  './visual-audit-cycle3-shop-account.css?v=1911',
  './visual-audit-cycle4-character.css?v=1912',
  './visual-audit-cycle4-combat.css?v=1912',
  './visual-cycle4-community.css?v=1912',
  './visual-audit-cycle4-map-world.css?v=1912',
  './visual-audit-cycle4-shop-account.css?v=1912',
  './visual-audit-cycle4-lira.css?v=1912',
  './visual-audit-cycle5-character.css?v=1913',
  './visual-audit-cycle5-combat.css?v=1913',
  './visual-cycle5-community.css?v=1913',
  './visual-audit-cycle5-map-world.css?v=1913',
  './visual-audit-cycle5-shop-account.css?v=1913',
  './visual-battle-cycle1-pve.css?v=1914',
  './visual-audit-battle-cycle1-bosses.css?v=1914',
  './visual-audit-battle-cycle1-training.css?v=1914',
  './visual-battle-cycle1-arena.css?v=1914',
  './visual-battle-cycle2-pve.css?v=1915',
  './visual-audit-battle-cycle2-bosses.css?v=1915',
  './visual-audit-battle-cycle2-training.css?v=1915',
  './visual-battle-cycle3-pve.css?v=1916',
  './visual-audit-battle-cycle3-bosses.css?v=1916',
  './visual-audit-battle-cycle3-training.css?v=1916',
  './visual-audit-battle-cycle3-portal.css?v=1916',
  './combat-reference-redesign.css?v=1917',
  './combat-hand-modes.css?v=1920',
  './combat-reference-arena.css?v=1918',
  './arena-redesign-bosses.css?v=1917',
  './combat-redesign-pass1-pve.css?v=1918',
  './combat-redesign-pass2-pve.css?v=1920',
  './assets/ui/arena-redesign/cost-diamond.webp',
  './assets/ui/arena-redesign/end-turn.webp',
  './assets/ui/arena-redesign/energy-medallion.webp',
  './assets/ui/arena-redesign/floor-plaque.webp',
  './assets/ui/arena-redesign/icon-frame.webp',
  './assets/ui/arena-redesign/intent-attack.webp',
  './assets/ui/arena-redesign/intent-guard.webp',
  './assets/ui/arena-redesign/objective-plaque.webp',
  './assets/ui/arena-redesign/selected-ring.webp',
  './aaa-beta.js?v=1704',
  './aaa-quality.js?v=1704',
  './aaa-quality.css?v=1704',
  './aaa-score.js?v=1704',
  './aaa-score-v2.js?v=1736',
  './character-voice-manifest.js?v=1751',
  './aaa-character-voice.js?v=1848',
  './aaa-lira-gameplay-voice.js?v=1848',
  './assets/audio/gameplay/pcm-1.js?v=1749',
  './assets/audio/gameplay/pcm-2.js?v=1749',
  './assets/audio/gameplay/pcm-3.js?v=1749',
  './assets/audio/gameplay/pcm-4.js?v=1749',
  './assets/audio/gameplay/combat-extra-1.js?v=1754',
  './assets/audio/gameplay/combat-extra-2.js?v=1754',
  './assets/audio/gameplay/combat-extra-3.js?v=1754',
  './assets/audio/gameplay/world-extra-1.js?v=1754',
  './assets/audio/gameplay/world-extra-2.js?v=1754',
  './assets/audio/gameplay/world-extra-3.js?v=1754',
  './assets/audio/gameplay/enemy-extra-1.js?v=1754',
  './assets/audio/gameplay/enemy-extra-2.js?v=1754',
  './assets/audio/gameplay/enemy-extra-3.js?v=1754',
  './assets/audio/gameplay/enemy-extra-4.js?v=1754',
  './assets/audio/gameplay/enemy-extra-5.js?v=1754',
  './assets/audio/gameplay/enemy-extra-6.js?v=1754',
  './assets/audio/gameplay/enemy-extra-7.js?v=1754',
  './assets/audio/gameplay/enemy-extra-8.js?v=1754',
  './assets/audio/gameplay/enemy-extra-9.js?v=1754',
  './assets/audio/gameplay/enemy-sfx-resolver.js?v=1754',
  './aaa-tower-ambience.js?v=1754',
  './aaa-gameplay-sfx.js?v=1879',
  './world-events.css?v=1865', './world-events.js?v=1865', './build-tools.css?v=1870', './build-tools.js?v=1870', './refuge-ngplus.css?v=1872', './day-chain.css?v=1891', './player-insights.js?v=1880', './player-insights.css?v=1873', './familiar-life.js?v=1892', './rpg-rework-ui.js?v=1932',
  './approved-interface.css?v=1724',
  './approved-interface.js?v=1768',
  './approved-audit.css?v=1697',
  './approved-audit.js?v=1918',
  './talent-schools.css?v=1852',
  './pve-gestures.css?v=1803',
  './community-astral.css?v=1702',
  './portrait-fit.css?v=1',
  './battle-stage.css?v=13',
  './towerbound-polish.js?v=1790',
  './combat-visuals.js?v=1689',
  './combat-animations.js?v=1880',
  './enemy-rigs.js?v=1690',
  './assassin-2d-rig.js?v=1684',
  './class-2d-rigs.js?v=1684',
  './assets/vfx/physical-slash.svg',
  './progression-24.js?v=1894',
  './social-endgame.js?v=1874',
  './citadel.css?v=1760',
  './citadel-night-shell.css?v=1766',
  './citadel-guild-friends.css?v=1893',
  './citadel-pass-rating.css?v=1790',
  './citadel-endgame-tower.css?v=1770',
  './arena-page-redesign.css?v=1827',
  './map-gates-redesign.css?v=1830',
  './equipment-forge-exact.css?v=1886',
  './development-workshop-ref.css?v=1795',
  './hero-hall.css?v=1882',
  './lore-exact.css?v=1790',
  './progress-exact.css?v=1773',
  './discovery-book-ref.css?v=1790',
  './character-deck-reference.css?v=1859',
  './assets/ui/citadel.webp',
  './towerbound-friends.js?v=1821',
  './endgame-systems.js?v=1916',
  './juice-pwa.js?v=1821',
  './supabase-config.js?v=1',
  './towerbound-cloud.js?v=1894', './towerbound-player-market.js?v=1912', './towerbound-player-market.css?v=1876', './towerbound-inventory-undo.js?v=1875', './towerbound-inventory-undo.css?v=1875',
  './towerbound-online.js?v=1854',
  './towerbound-guild.css?v=8',
  './fortress.css?v=1',
  './towerbound-guild.js?v=1908', './guild-league-season-vote.js?v=1893', './guild-league-season-vote.css?v=1874',
  './towerbound-chat.css?v=1882',
  './towerbound-chat.js?v=1911',
  './configs/talents_tree.json',
  './configs/balance/paragon.json',
  './configs/balance/bundle.json?v=1888',
  './manifest.json',
  './tower-dialog.css?v=1882',
  './tower-dialog.js?v=1911',
  './tome-shop.css?v=1818',
  './tome-shop.js?v=1859',
  './rebirth.css?v=1',
  './tower-planning.css?v=4',
  './juice-pwa.css',
  './native-pwa.css',
  './towerbound-diagnostics.js',
  './utils.js',
  './rpg-rework-v2.js',
  './styles.css',
  './rpg-rework-ui.js',
  './deck-synergy.js',
  './rpg-rework-ui.css.js',
  './towerbound-polish.js',
  './towerbound-engine.js',
  './combat-visuals.js',
  './combat-animations.js',
  './progression-24.js',
  './social-endgame.js',
  './towerbound-friends.js',
  './supabase-config.js',
  './towerbound-cloud.js',
  './towerbound-online.js',
  './towerbound-guild.js',
  './towerbound-guild.css',
  './towerbound-chat.js',
  './towerbound-chat.css',
  './rpg-2000h.css',
  './card-codex.css',
  './assets/ui/logo.jpeg',
  "./assets/relics/guardian.png",
  "./assets/relics/cinder.png",
  "./assets/relics/rune.png",
  "./assets/relics/riftsigil.png",
  "./assets/relics/stormglass.png",
  "./assets/relics/oracle.png",
  "./assets/relics/starfall.png",
  "./assets/relics/echo.png",
  "./assets/relics/heart.png",
  "./assets/relics/phoenix.png",
  "./assets/relics/laststand.png",
  "./assets/relics/luckycoin.png",
  "./assets/relics/moon.png",
  "./assets/relics/meteor.png",

  './assets/ui/art-sprites.css',
  "./assets/characters/bosses/void-hunter-boss.png",
  "./assets/characters/bosses/soul-devourer.png",
  "./assets/characters/bosses/root-titan.png",
  "./assets/characters/bosses/bone-colossus.png",
  "./assets/characters/bosses/abyss-queen.png",
  "./assets/characters/heroes/warden.png",
  "./assets/characters/heroes/reaper.png",
  "./assets/characters/heroes/ranger.png",
  "./assets/characters/heroes/arcanist.png",
  "./assets/skills/image_17.png",
  "./assets/relics/image 19.png",
  "./assets/relics/image 17.png",
  "./assets/relics/image 16.png",
  "./assets/relics/image_15.png",
  "./assets/relics/image 13.png",
  "./assets/relics/image 11.png",
  "./assets/characters/heroes/image-Photoroom.png",
  "./assets/characters/heroes/image_2-Photoroom(1).png",
  "./assets/characters/heroes/image_3-Photoroom.png",
  "./assets/characters/heroes/image_4-Photoroom.png",
  "./assets/characters/heroes/image_5-Photoroom.png",
  "./assets/characters/heroes/image_6-Photoroom.png",
  "./assets/characters/heroes/image_7-Photoroom.png",
  "./assets/characters/enemies/image_2.png",
  "./assets/characters/enemies/image_3.png",
  "./assets/characters/enemies/image_4.png",
  "./assets/characters/enemies/image_5.png",
  "./assets/characters/enemies/image_6.png",
  "./assets/characters/enemies/image_7.png",
  "./assets/characters/enemies/image_8.png",
  "./assets/characters/enemies/image_9.png",
  "./assets/characters/enemies/image_10.png",
  "./assets/characters/enemies/image_11.png",
  "./assets/characters/enemies/image_12.png",
  "./assets/characters/enemies/image_13.png",
  "./assets/characters/enemies/image_14.png",
  "./assets/characters/enemies/image_15.png",
  "./assets/characters/enemies/image_16.png",
  "./assets/characters/enemies/image_17.png",
  "./assets/characters/enemies/image_18.png",
  "./assets/characters/enemies/image_20.png",
  "./assets/characters/enemies/image.png",
  "./assets/characters/enemies/grave-archer.png",
  "./assets/characters/bosses/mirror-executioner.png",
  "./assets/characters/bosses/image_3.png",
  "./assets/characters/bosses/image_4.png",
  "./assets/characters/bosses/image_11.png",
  "./assets/characters/bosses/image_12.png",
  "./assets/chapters/image_2.jpeg",
  "./assets/chapters/image_3.jpeg",
  "./assets/chapters/image_4.jpeg",
  "./assets/chapters/image_5.jpeg",
  "./assets/chapters/image.jpeg",
  "./assets/relics/image_2.png",
  "./assets/relics/image_3.png",
  "./assets/relics/image_4.png",
  "./assets/relics/image_5.png",
  "./assets/relics/image_6.png",
  "./assets/relics/image_7.png",
  "./assets/relics/image_8.png",
  "./assets/relics/image_9.png",
  "./assets/relics/image_10.png",
  "./assets/relics/image_12.png",
  "./assets/relics/image_14.png",
  "./assets/relics/image_18.png",
  "./assets/icons/image_5.png",
  "./assets/icons/image_11.png",
  "./assets/icons/image_13.png",
  "./assets/icons/image 14.png",
  "./assets/icons/image_15.png",
  "./assets/icons/image_16.png",
  "./assets/icons/image_17.png",
  "./assets/icons/image_19.png",
  "./assets/icons/image.png",
  "./assets/ui/art-manifest.json",
  "./configs/cards/art_manifest.json",
  "./assets/cards/strike.png",
  "./assets/cards/defend.png",
  "./assets/cards/dash.png",
  "./assets/cards/precise_shot.png",
  "./assets/cards/iron_skin.png",
  "./assets/cards/backstab.png",
  "./assets/cards/heavy_blow.png",
  "./assets/cards/focus.png",
  "./assets/cards/ghost_step.png",
  "./assets/cards/x_barrage.png",
  "./assets/cards/vengeance_x.png",
  "./assets/cards/dagger.png",
  "./assets/cards/summon_daggers.png",
  "./assets/cards/inspiration.png",
  "./assets/cards/rampage.png",
  "./assets/cards/gear_sword_cleave.png",
  "./assets/cards/gear_staff_bolt.png",
  "./assets/cards/gear_iron_wall.png",
  "./assets/cards/gear_evasion.png",
  "./assets/cards/gear_power_surge.png",
  "./assets/cards/curse_wound.png",
  "./assets/cards/curse_doubt.png",
  "./assets/cards/status_slime.png",
  "./assets/cards/assassin_poison_blade.png",
  "./assets/cards/assassin_bleed.png",
  "./assets/cards/assassin_shadow.png",
  "./assets/cards/assassin_bleed_edge.png",
  "./assets/cards/assassin_bleed_mastery.png",
  "./assets/cards/assassin_poison_edge.png",
  "./assets/cards/assassin_poison_mastery.png",
  "./assets/cards/assassin_execution_edge.png",
  "./assets/cards/assassin_execution_mastery.png",
  "./assets/cards/assassin_bleed_core.png",
  "./assets/cards/assassin_bleed_utility.png",
  "./assets/cards/assassin_poison_core.png",
  "./assets/cards/assassin_poison_utility.png",
  "./assets/cards/assassin_execution_core.png",
  "./assets/cards/assassin_execution_utility.png",
  "./assets/cards/destroyer_crush.png",
  "./assets/cards/destroyer_warcry.png",
  "./assets/cards/destroyer_fists_edge.png",
  "./assets/cards/destroyer_fists_mastery.png",
  "./assets/cards/destroyer_greatsword_edge.png",
  "./assets/cards/destroyer_greatsword_mastery.png",
  "./assets/cards/destroyer_wand_shield_edge.png",
  "./assets/cards/destroyer_wand_shield_mastery.png",
  "./assets/cards/destroyer_fists_core.png",
  "./assets/cards/destroyer_fists_utility.png",
  "./assets/cards/destroyer_greatsword_core.png",
  "./assets/cards/destroyer_greatsword_utility.png",
  "./assets/cards/destroyer_wand_shield_core.png",
  "./assets/cards/destroyer_wand_shield_utility.png",
  "./assets/cards/bishop_prayer.png",
  "./assets/cards/bishop_divine_shield.png",
  "./assets/cards/bishop_smite.png",
  "./assets/cards/bishop_exorcism_edge.png",
  "./assets/cards/bishop_exorcism_mastery.png",
  "./assets/cards/bishop_healing_edge.png",
  "./assets/cards/bishop_healing_mastery.png",
  "./assets/cards/bishop_buffs_edge.png",
  "./assets/cards/bishop_buffs_mastery.png",
  "./assets/cards/bishop_exorcism_core.png",
  "./assets/cards/bishop_exorcism_utility.png",
  "./assets/cards/bishop_healing_core.png",
  "./assets/cards/bishop_healing_utility.png",
  "./assets/cards/bishop_buffs_core.png",
  "./assets/cards/bishop_buffs_utility.png",
  "./assets/cards/dragonkin_flame.png",
  "./assets/cards/dragonkin_frost.png",
  "./assets/cards/dragonkin_meteor.png",
  "./assets/cards/dragonkin_fire_dragon_edge.png",
  "./assets/cards/dragonkin_fire_dragon_mastery.png",
  "./assets/cards/dragonkin_ice_dragon_edge.png",
  "./assets/cards/dragonkin_ice_dragon_mastery.png",
  "./assets/cards/dragonkin_black_dragon_edge.png",
  "./assets/cards/dragonkin_black_dragon_mastery.png",
  "./assets/cards/dragonkin_fire_dragon_core.png",
  "./assets/cards/dragonkin_fire_dragon_utility.png",
  "./assets/cards/dragonkin_ice_dragon_core.png",
  "./assets/cards/dragonkin_ice_dragon_utility.png",
  "./assets/cards/dragonkin_black_dragon_core.png",
  "./assets/cards/dragonkin_black_dragon_utility.png",
  "./assets/cards/elemental_chain.png",
  "./assets/cards/elemental_storm.png",
  "./assets/cards/elemental_meditation.png",
  "./assets/cards/elemental_darkness_edge.png",
  "./assets/cards/elemental_darkness_mastery.png",
  "./assets/cards/elemental_water_edge.png",
  "./assets/cards/elemental_water_mastery.png",
  "./assets/cards/elemental_earth_edge.png",
  "./assets/cards/elemental_earth_mastery.png",
  "./assets/cards/elemental_darkness_core.png",
  "./assets/cards/elemental_darkness_utility.png",
  "./assets/cards/elemental_water_core.png",
  "./assets/cards/elemental_water_utility.png",
  "./assets/cards/elemental_earth_core.png",
  "./assets/cards/elemental_earth_utility.png",
  "./assets/cards/duelist_parry.png",
  "./assets/cards/duelist_riposte.png",
  "./assets/cards/duelist_dual_swords_edge.png",
  "./assets/cards/duelist_dual_swords_mastery.png",
  "./assets/cards/duelist_sword_shield_edge.png",
  "./assets/cards/duelist_sword_shield_mastery.png",
  "./assets/cards/duelist_rapier_edge.png",
  "./assets/cards/duelist_rapier_mastery.png",
  "./assets/cards/duelist_dual_swords_core.png",
  "./assets/cards/duelist_dual_swords_utility.png",
  "./assets/cards/duelist_sword_shield_core.png",
  "./assets/cards/duelist_sword_shield_utility.png",
  "./assets/cards/duelist_rapier_core.png",
  "./assets/cards/duelist_rapier_utility.png",
  "./assets/cards/shaman_totem.png",
  "./assets/cards/shaman_spirit.png",
  "./assets/cards/shaman_nature.png",
  "./assets/cards/shaman_spirits_edge.png",
  "./assets/cards/shaman_spirits_mastery.png",
  "./assets/cards/shaman_dark_gods_edge.png",
  "./assets/cards/shaman_dark_gods_mastery.png",
  "./assets/cards/shaman_nature_edge.png",
  "./assets/cards/shaman_nature_mastery.png",
  "./assets/cards/shaman_spirits_core.png",
  "./assets/cards/shaman_spirits_utility.png",
  "./assets/cards/shaman_dark_gods_core.png",
  "./assets/cards/shaman_dark_gods_utility.png",
  "./assets/cards/shaman_nature_core.png",
  "./assets/cards/shaman_nature_utility.png",
  './assets/Castoms/image.jpeg',
  './assets/Castoms/image%202.jpeg',
  './assets/Castoms/image%203.jpeg',
  './assets/Castoms/image%204.jpeg',
  './assets/Castoms/image%205.jpeg',
  './assets/Castoms/image%207.jpeg',
  './assets/Castoms/image%2013.jpeg',
  './assets/Castoms/image%2014.jpeg',
  './assets/Castoms/image%2015.jpeg',
  './assets/Castoms/image%2016.jpeg',
  './assets/Castoms/image%2017.jpeg',
  './assets/Castoms/image%2018.jpeg',
  './assets/Castoms/image%2019.jpeg',
  './assets/Castoms/image%2020.jpeg',
  './assets/Castoms/image%2021.jpeg',
  './assets/Castoms/image%2022.jpeg',
  './endgame-systems.js',
  './assets/pwa/icon-192.png',
  './assets/pwa/icon-512.png',
  // Shop product art (cached for offline shop browsing)

  './assets/ui/sections/community/friends-tavern.webp',
  './assets/ui/sections/community/guild-fellowship.webp',
  './assets/ui/sections/community/battle-pass-book.webp',
  './assets/ui/sections/community/leaderboard-champion.webp',
  './assets/ui/sections/community/endgame-infinity.webp',
  './assets/ui/sections/community/tower-cathedral.webp',
  './assets/ui/equipment-sheet/frames/frame_01_gray.png',
  './assets/ui/equipment-sheet/frames/frame_02_bronze.png',
  './assets/ui/equipment-sheet/frames/frame_03_gold.png',
  './assets/ui/equipment-sheet/frames/frame_04_blue.png',
  './assets/ui/equipment-sheet/frames/frame_05_purple.png',
  './assets/ui/equipment-sheet/frames/frame_06_legendary.png',
  './assets/ui/equipment-sheet/frames/frame_07_dark.png',
  './assets/ui/equipment-sheet/frames/frame_08_dark_small.png',
  './assets/ui/equipment-sheet/buttons/enter_tower.png',
  './assets/ui/equipment-sheet/buttons/equip.png',
  './assets/ui/equipment-sheet/buttons/dismantle.png',
  './assets/ui/equipment-sheet/buttons/sell.png',
  './assets/ui/equipment-sheet/buttons/add.png',
  './assets/ui/equipment-sheet/buttons/buy_pass.png',
  './assets/ui/equipment-sheet/cards/card_frame_01_bronze.png',
  './assets/ui/equipment-sheet/cards/card_frame_02_silver.png',
  './assets/ui/equipment-sheet/cards/card_frame_03_purple.png',
  './assets/ui/equipment-sheet/cards/card_frame_04_gold.png',
  './assets/ui/equipment-sheet/badges/level_45.png',
  './assets/ui/equipment-sheet/badges/badge_small.png',
  './assets/ui/equipment-sheet/badges/star_badge.png',
  './assets/ui/equipment-sheet/badges/crossed_swords.png',
  './assets/ui/equipment-sheet/resources/gold_coin.png',
  './assets/ui/equipment-sheet/resources/blue_crystal.png',
  './assets/ui/equipment-sheet/resources/purple_shard.png',
  './assets/ui/equipment-sheet/resources/coin_stack.png',
  './assets/ui/equipment-sheet/resources/metal_ingot.png',
  './assets/ui/equipment-sheet/resources/leather.png',
  './assets/ui/equipment-sheet/resources/bones.png',
  './assets/ui/equipment-sheet/resources/feather.png',
  './assets/ui/equipment-sheet/navigation/home.png',
  './assets/ui/equipment-sheet/navigation/map.png',
  './assets/ui/equipment-sheet/navigation/character.png',
  './assets/ui/equipment-sheet/navigation/inventory.png',
  './assets/ui/equipment-sheet/navigation/quests.png',
  './assets/ui/equipment-sheet/navigation/shop.png',
  './assets/ui/equipment-sheet/navigation/achievements.png',
  './assets/ui/equipment-sheet/navigation/settings.png',
];

// Only the app code is downloaded at install time. Images and other media (tens of MB)
// are cached on first use by the cache-first handler below.
const CORE = SHELL.filter(path => path === './' || /\.(?:html|js|css|json)(?:\?|$)/i.test(path));

self.addEventListener('message', event => {
  if (event.data && event.data.type === 'TB_SKIP_WAITING') {
    event.waitUntil(self.skipWaiting());
  }
});

self.addEventListener('install', event => {
  event.waitUntil(
    caches.open(CACHE)
      .then(cache => cache.addAll(CORE.map(path => new Request(path, { cache: 'reload' }))))
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => /^towerbound-v\d+$/.test(key) && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET' || request.headers.has('range') || request.headers.has('authorization')) return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const identity = mediaIdentity(request, url);
  if (identity) { serveMedia(event, identity); return; }

  const path = url.pathname.toLowerCase();
  const isHtml = request.mode === "navigate" || path.endsWith("/") || path.endsWith("/index.html");
  const isCode = /\.(?:js|mjs|css|json|webmanifest)$/.test(path);
  const mustRevalidate = isHtml || isCode || url.search.length > 0;

  // Always revalidate the app shell and executable/style/data files against GitHub Pages.
  // cache:'no-store' bypasses Safari's HTTP cache; Cache Storage is retained only as an offline fallback.
  if (mustRevalidate && (isHtml || isCode)) {
    let write;
    const responseTask = (async () => {
      const fallback = async () => {
        try {
          const cache = await caches.open(CACHE);
          const cached = await cache.match(request);
          if (cached && cached.ok) return cached;
          // A navigation query (e.g. ?v=...) may not have been cached yet.
          // Never substitute a different version of JavaScript/CSS or data.
          if (isHtml) {
            const shell = await cache.match('./index.html');
            if (shell && shell.ok) return shell;
          }
        } catch (_) { /* Storage may be unavailable on mobile. */ }
        return null;
      };
      try {
        const freshRequest = new Request(request, { cache: 'no-store' });
        const response = await fetch(freshRequest);
        if (response && response.ok) {
          // Clone before delivery. Slow mobile storage must not delay script parsing.
          try {
            const copy = response.clone();
            write = caches.open(CACHE).then(cache => cache.put(request, copy)).catch(() => {});
          } catch (_) { /* preserve the successful network response */ }
        } else if (response && ([408, 425, 429].includes(response.status) || response.status >= 500)) {
          // A CDN overload or transient server outage is just as recoverable
          // as an offline fetch, provided the exact release is already cached.
          const cached = await fallback();
          if (cached) return cached;
        }
        return response;
      } catch (_) {
        return await fallback() || Response.error();
      }
    })();
    event.respondWith(responseTask);
    event.waitUntil(responseTask.then(() => write).catch(() => {}));
    return;
  }

  // Large media files stay cache-first through the verified media handler above.
  if (!isHtml && !isCode) {
    // Unknown/non-image requests are never entered into the shared media cache;
    // do not persist arbitrary same-origin responses in the release cache either.
    event.respondWith(fetch(request).catch(() => caches.match(request).then(cached => cached || Response.error()).catch(() => Response.error())));
    return;
  }

});


/* Web Push: show every delivered push immediately, including for Home Screen apps on iOS. */
self.addEventListener('push', event => {
  let payload = {};
  if (event.data) {
    const raw = event.data.text();
    try { payload = JSON.parse(raw); }
    catch (_) { payload = { body: raw }; }
  }
  const title = String(payload.title || 'TowerBound Relic Arena');
  const body = String(payload.body || 'Новое событие в Башне.');
  const options = {
    body,
    icon: './assets/icons/image.png',
    badge: './assets/icons/image.png',
    tag: String(payload.tag || 'towerbound-notification'),
    data: { url: String(payload.url || './') }
  };
  event.waitUntil(self.registration.showNotification(title, options));
});

self.addEventListener('notificationclick', event => {
  event.notification.close();
  event.waitUntil((async () => {
    const appBase = new URL(self.registration.scope);
    // GitHub Pages may host multiple games on the same origin. A TowerBound
    // notification must neither navigate nor focus another game's window.
    const inScope = value => {
      try {
        const url = new URL(value, appBase);
        return url.origin === appBase.origin && url.pathname.startsWith(appBase.pathname);
      } catch (_) { return false; }
    };
    let destination = new URL('./', appBase);
    const requested = event.notification.data?.url || './';
    if (inScope(requested)) destination = new URL(requested, appBase);
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (!client.url || !inScope(client.url)) continue;
      try {
        const navigated = typeof client.navigate === 'function' ? await client.navigate(destination.href) : null;
        const target = navigated && typeof navigated.focus === 'function' ? navigated : client;
        if (typeof target.focus === 'function') return await target.focus();
      } catch (_) { /* A closed or replaced window cannot block the next one. */ }
    }
    return self.clients.openWindow(destination.href);
  })());
});
