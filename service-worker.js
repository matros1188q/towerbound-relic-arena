'use strict';

const CACHE = 'towerbound-v1082';
/* Tower map, unified mobile navigation, card battle arena and post-battle loot layout */
const SHELL = [
  './combat-tactics.js?v=2',
  './combat-combos.js?v=1',
  './cards-expansion.js?v=2',
  './cards-battle-mods.js?v=1',
  './combat-objectives.js?v=2',
  './tower-expedition-map.js?v=5',
  './expedition-atlas.css?v=12',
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
  './assets/Fon/image_25.jpeg',
  './assets/Fon/image_26.jpeg',
  './assets/Fon/image_27.jpeg',
  './assets/Fon/image_28.jpeg',
  './assets/Fon/image_29.jpeg',
  './assets/Fon/image_30.jpeg',
  './assets/Fon/image_31.jpeg',
  './assets/Fon/image_32.jpeg',
  './assets/Fon/image_33.jpeg',
  './assets/Fon/image_34.jpeg',
  './assets/Fon/image_35.jpeg',
  './assets/Fon/image_36.jpeg',
  './assets/Fon/image_37.jpeg',
  './assets/Fon/image_38.jpeg',
  './assets/Fon/image_39.jpeg',
  './assets/Fon/image_40.jpeg',
  './assets/Fon/image_42.jpeg',
  './assets/Fon/image_43.jpeg',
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
  './native-pwa.css?v=17',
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
  './towerbound-engine.js?v=combat-choreography-stage5-assets-1-russian-hit-text-2',
  './rpg-rework-v2.js?v=46',
  './utils.js?v=2',
  './styles.css?v=1152',
  './premium-dark-fantasy.css?v=9',
  './towerbound-ui-fixes.css?v=7',
  './towerbound-screens-reforge.css?v=8',
  './battle-aaa-rebuild.css?v=34',
  './battle-arena-v2.css?v=4',
  './art-runtime-overrides.css?v=1',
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
  './towerbound-stage4-6-polish.css?v=4',
  './inventory-shop-equipment-polish.css?v=1',
  './assets/ui/sections/talents-crystal-tree.jpg',
  './assets/ui/sections/reward-treasure-chest.jpg',
  './specialization-panel.css?v=1',
  './talent-tree-mobile.css?v=4',
  './rpg-rework-ui.css.js?v=1013',
  './rpg-rework-ui.js?v=1323',
  './towerbound-polish.js?v=8',
  './combat-visuals.js?v=10',
  './combat-animations.js?v=4',
  './progression-24.js?v=29',
  './social-endgame.js?v=18',
  './towerbound-friends.js?v=7',
  './endgame-systems.js?v=229',
  './juice-pwa.js?v=5',
  './supabase-config.js?v=1',
  './towerbound-cloud.js?v=45',
  './towerbound-online.js?v=2',
  './towerbound-guild.css?v=6',
  './towerbound-guild.js?v=22',
  './configs/talents_tree.json',
  './configs/balance/paragon.json',
  './manifest.json',
  './juice-pwa.css',
  './native-pwa.css',
  './juice-pwa.js',
  './utils.js',
  './rpg-rework-v2.js',
  './styles.css',
  './rpg-rework-ui.js',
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
  './rpg-2000h.css',
  './card-codex.css',
  './assets/ui/logo.jpeg',
  "./assets/relics/guardian.png",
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
  './art-inbox/09-consumables/01-potions/C11_08_stimulant.png',
  './art-inbox/09-consumables/01-potions/C11_09_elixir.png',
  './art-inbox/09-consumables/01-potions/C11_10_rainbow_elixir.png',
  './art-inbox/09-consumables/02-scrolls-mana-stones/C12_09_magic_hourglass.png',
  './art-inbox/09-consumables/01-potions/C11_01_small_healing_potion.png',
  './art-inbox/09-consumables/01-potions/C11_02_healing_potion.png',
  './art-inbox/09-consumables/01-potions/C11_03_large_healing_potion.png',
  './art-inbox/10-materials/07-currency-treasures/C22_04_copper_coin.png',
  './art-inbox/10-materials/07-currency-treasures/C22_03_silver_coin.png',
  './art-inbox/10-materials/07-currency-treasures/C22_01_gold_coin.png',
  './art-inbox/10-materials/07-currency-treasures/C22_02_pile_of_gold_coins.png',
  './art-inbox/08-equipment/01-weapons/C02_06_smith_s_hammer.png',
  './art-inbox/08-equipment/05-jewelry/C09_07_amulet.png',
  './art-inbox/10-materials/06-documents/C21_02_old_book.png',
  './art-inbox/08-equipment/06-boots-cloaks-belts-gloves/C10_10_belt_with_pouches.png',
  './art-inbox/10-materials/05-tools/C20_14_whetstone.png',
  './art-inbox/10-materials/03-crystals/C18_08_white_crystal.png',
  './art-inbox/09-consumables/02-scrolls-mana-stones/C12_10_ward_charm.png',
  './art-inbox/10-materials/04-keys-chests/C19_10_golden_chest.png',
  './art-inbox/10-materials/01-ores-gems/C15_14_diamond.png',
  './art-inbox/09-consumables/02-scrolls-mana-stones/C12_15_star_fragment.png',
  './art-inbox/10-materials/04-keys-chests/C19_07_seal_key.png',
  './art-inbox/08-equipment/03-headwear/C07_07_hood.png',
  './art-inbox/08-equipment/03-headwear/C07_16_prism_circlet.png',
  './art-inbox/08-equipment/03-headwear/C07_08_crown.png',
  './art-inbox/08-equipment/03-headwear/C07_02_iron_helmet.png',
  './art-inbox/08-equipment/01-weapons/C05_03_poison_dagger.png',
  './art-inbox/08-equipment/01-weapons/C01_16_ash_sword.png',
  './art-inbox/08-equipment/01-weapons/C01_10_frost_sword.png',
  './art-inbox/08-equipment/01-weapons/C01_13_cursed_blade.png',
  './art-inbox/10-materials/03-crystals/C18_01_red_crystal.png',
  './art-inbox/10-materials/03-crystals/C18_07_violet_crystal.png',
  './art-inbox/08-equipment/01-weapons/C04_07_healing_staff.png',
  './art-inbox/08-equipment/01-weapons/C01_09_flame_sword.png',
  './art-inbox/08-equipment/01-weapons/C02_07_war_hammer.png',
  './art-inbox/08-equipment/01-weapons/C04_08_shadow_staff.png',
  './art-inbox/08-equipment/01-weapons/C01_07_rapier.png',
  './art-inbox/08-equipment/01-weapons/C04_13_green_grimoire.png',
  './art-inbox/09-consumables/02-scrolls-mana-stones/C12_08_remove_curse_scroll.png',

  './assets/ui/sections/community/friends-tavern.webp',
  './assets/ui/sections/community/guild-fellowship.webp',
  './assets/ui/sections/community/battle-pass-book.webp',
  './assets/ui/sections/community/leaderboard-champion.webp',
  './assets/ui/sections/community/endgame-infinity.webp',
  './assets/ui/sections/community/tower-cathedral.webp',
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
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', event => {
  event.waitUntil(
    caches.keys()
      .then(keys => Promise.all(
        keys.filter(key => key.startsWith('towerbound-') && key !== CACHE)
          .map(key => caches.delete(key))
      ))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;

  const path = url.pathname.toLowerCase();
  const isHtml = request.mode === "navigate" || path.endsWith("/") || path.endsWith("/index.html");
  const isCode = /\.(?:js|mjs|css|json|webmanifest)$/.test(path);
  const mustRevalidate = isHtml || isCode || url.search.length > 0;

  // Always revalidate the app shell and executable/style/data files against GitHub Pages.
  // cache:'no-store' bypasses Safari's HTTP cache; Cache Storage is retained only as an offline fallback.
  if (mustRevalidate) {
    event.respondWith((async () => {
      try {
        const freshRequest = new Request(request, { cache: 'no-store' });
        const response = await fetch(freshRequest);
        if (response && response.ok) {
          const cache = await caches.open(CACHE);
          await cache.put(request, response.clone());
        }
        return response;
      } catch (error) {
        const cached = await caches.match(request);
        if (cached) return cached;
        if (isHtml) return await caches.match('./index.html') || Response.error();
        return Response.error();
      }
    })());
    return;
  }

  // Large media files stay cache-first for fast repeat launches and offline play.
  event.respondWith(caches.match(request).then(cached => {
    if (cached) return cached;
    return fetch(request).then(response => {
      if (response && response.ok) caches.open(CACHE).then(cache => cache.put(request, response.clone()));
      return response;
    }).catch(() => Response.error());
  }));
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
    const appBase = self.registration.scope;
    let destination = new URL('./', appBase);
    try {
      const requested = new URL(event.notification.data?.url || './', appBase);
      if (requested.origin === self.location.origin) destination = requested;
    } catch (_) {}
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      if (!client.url || !client.url.startsWith(self.location.origin)) continue;
      if (typeof client.navigate === 'function') await client.navigate(destination.href);
      if (typeof client.focus === 'function') return client.focus();
    }
    return self.clients.openWindow(destination.href);
  })());
});
