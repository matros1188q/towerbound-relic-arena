/* TowerBound: deterministic, branching, fog-aware expedition maps. */
(function (root) {
  "use strict";

  const VERSION = 4;
  const EVENT_MIN = 3;
  const EVENT_MAX = 8;
  const NODE_TYPES = Object.freeze({
    passage:  { label: "Тихий проход", risk: 0, xp: 0, loot: 0, weight: 10 },
    battle:   { label: "Сражение", risk: 2, xp: 1, loot: 1, weight: 34 },
    elite:    { label: "Элита", risk: 4, xp: 2, loot: 3, weight: 9 },
    treasure: { label: "Сокровище", risk: 0, xp: 0, loot: 3, weight: 12 },
    rest:     { label: "Привал", risk: 0, xp: 0, loot: 0, weight: 10 },
    event:    { label: "Событие", risk: 1, xp: 1, loot: 1, weight: 16 },
    merchant: { label: "Торговец", risk: 0, xp: 0, loot: 0, weight: 8 },
    cache:    { label: "Тайник", risk: 1, xp: 0, loot: 2, weight: 10 }
  });

  const BIOMES = Object.freeze([
    { id: "forgotten_forest", label: "Забытый лес", subtitle: "Заросшие тропы и древние руины", terrain: ["forest", "ruins", "marsh", "ridge"] },
    { id: "ashen_depths", label: "Пепельные глубины", subtitle: "Выжженные земли и расколотый камень", terrain: ["ash", "ridge", "ruins"] },
    { id: "frostbound_keep", label: "Ледяная цитадель", subtitle: "Замёрзшие перевалы и забытые крепости", terrain: ["ridge", "ruins", "frost"] },
    { id: "sunken_hollows", label: "Затонувшие пустоты", subtitle: "Болота, затопленные залы и тайники", terrain: ["marsh", "ruins", "forest"] },
    { id: "cinder_forge", label: "Пепельная кузня", subtitle: "Лавовые разломы и древние мастерские", terrain: ["ash", "ridge", "ruins"] },
    { id: "cursed_necropolis", label: "Проклятый некрополь", subtitle: "Склепы и мёртвые святилища", terrain: ["ruins", "ash", "marsh"] },
    { id: "storm_peaks", label: "Грозовые пики", subtitle: "Высокие мосты и штормовые уступы", terrain: ["ridge", "ash", "forest"] },
    { id: "throne_of_ashes", label: "Трон пепла", subtitle: "Последние владения хранителей башни", terrain: ["ash", "ruins", "ridge"] }
  ]);

  function hashSeed(value) {
    const text = String(value == null ? "towerbound" : value);
    let h = 2166136261;
    for (let i = 0; i < text.length; i++) {
      h ^= text.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function randomFrom(seed) {
    let state = hashSeed(seed) || 0x6d2b79f5;
    return function () {
      state += 0x6d2b79f5;
      let t = state;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function getBiomeForStage(stage) {
    const safeStage = Math.max(1, Math.min(250, Math.floor(Number(stage) || 1)));
    return BIOMES[Math.min(BIOMES.length - 1, Math.floor((safeStage - 1) / 32))];
  }

  function pickWeighted(random, stage, layer, previousType) {
    const entries = Object.entries(NODE_TYPES).filter(([id]) => {
      if (id === "elite" && (stage < 5 || layer === 0)) return false;
      if (id === "merchant" && layer === 0) return false;
      if (id === previousType) return false;
      return true;
    });
    const total = entries.reduce((sum, [, item]) => sum + item.weight, 0);
    let cursor = random() * total;
    for (const [id, item] of entries) {
      cursor -= item.weight;
      if (cursor <= 0) return id;
    }
    return "battle";
  }

  function createMap(stage, seed, options) {
    stage = Math.max(1, Math.min(250, Math.floor(Number(stage) || 1)));
    options = options || {};
    const actualSeed = String(seed == null ? "towerbound-floor-" + stage : seed);
    const random = randomFrom(actualSeed);
    const biome = getBiomeForStage(stage);
    const longest = Math.max(7, Math.min(8, Math.floor(Number(options.eventCount) || (7 + Math.floor(random() * 2)))));
    const bossEvery = Math.max(1, Math.floor(Number(options.bossEvery) || 10));
    const middle = Math.max(5, Math.min(6, Math.round(longest * 0.72)));
    const routes = [
      { id: "swift", label: "Быстрый путь", length: 3 },
      { id: "standard", label: "Обычный путь", length: middle },
      { id: "danger", label: "Опасный путь", length: longest }
    ];
    const layers = Array.from({ length: longest }, () => []);
    const nodes = [];
    const routeFirst = [];
    const centers = { swift: 0.18, standard: 0.5, danger: 0.82 };
    let serial = 0;

    routes.forEach(route => {
      let previous = null;
      let previousType = null;
      let previousX = centers[route.id];
      const phase = random() * Math.PI * 2;
      for (let layer = 0; layer < route.length; layer++) {
        const id = "n" + (++serial);
        let type;
        if (route.id === "swift") {
          const safe = ["passage", "passage", "rest", "merchant"];
          type = safe[Math.floor(random() * safe.length)];
        } else if (route.id === "danger") {
          const risky = ["battle", "elite", "elite", "cache", "event", "treasure"];
          type = risky[Math.floor(random() * risky.length)];
          if (stage < 5 && type === "elite") type = "battle";
          if (type === previousType) type = type === "elite" ? "battle" : "event";
        } else {
          type = pickWeighted(random, stage, layer, previousType);
        }
        const def = NODE_TYPES[type];
        const wave = Math.sin((layer + 1) * 0.82 + phase) * 0.035;
        let x = centers[route.id] + wave + (random() - 0.5) * 0.13;
        x = Math.max(0.10, Math.min(0.90, x));
        if (layer && Math.abs(x - previousX) < 0.018) x += x < 0.5 ? -0.035 : 0.035;
        x = Math.max(0.10, Math.min(0.90, x));
        const y = Math.max(0.09, Math.min(0.91, 0.105 + (layer / Math.max(1, longest - 1)) * 0.79 + (random() - 0.5) * 0.025));
        const node = {
          id, layer, slot: layers[layer].length, type, label: def.label,
          routeId: route.id, routeLabel: route.label,
          terrain: biome.terrain[Math.floor(random() * biome.terrain.length)],
          position: { x: Number(x.toFixed(4)), y: Number(y.toFixed(4)) },
          risk: Math.min(5, def.risk + (stage >= 100 && type === "elite" ? 1 : 0)),
          reward: { xp: def.xp, loot: def.loot },
          status: "locked", next: []
        };
        nodes.push(node);
        layers[layer].push(node);
        if (!previous) routeFirst.push(node.id);
        else previous.next.push(node.id);
        previous = node;
        previousType = type;
        previousX = x;
      }
      previous.next.push("boss");
    });

    // A guaranteed mid-journey fork lets the player leave the ordinary trail for the dangerous one.
    const standardFork = layers[1].find(node => node.routeId === "standard");
    const dangerFork = layers[2].find(node => node.routeId === "danger");
    if (standardFork && dangerFork && !standardFork.next.includes(dangerFork.id)) standardFork.next.push(dangerFork.id);
    // A second optional crossing makes the graph less predictable without creating a dead end.
    if (random() < 0.58 && layers[2] && layers[3]) {
      const standardCrossing = layers[2].find(node => node.routeId === "standard");
      const dangerCrossing = layers[3].find(node => node.routeId === "danger");
      if (standardCrossing && dangerCrossing && !standardCrossing.next.includes(dangerCrossing.id)) {
        standardCrossing.next.push(dangerCrossing.id);
      }
    }

    const startNode = {
      id: "start", layer: -1, slot: 0, type: "start", label: "Вход",
      position: { x: 0.5, y: 0.045 },
      risk: 0, reward: { xp: 0, loot: 0 }, status: "cleared",
      next: routeFirst
    };
    const bossNode = {
      id: "boss", layer: longest, slot: 0, type: "boss",
      label: stage % bossEvery === 0 ? "Хранитель этажа" : "Финальное сражение",
      position: { x: 0.5, y: 0.955 },
      risk: 5, reward: { xp: 3, loot: 3 }, status: "locked", next: []
    };
    return {
      version: VERSION, stage, seed: actualSeed, attempt: Math.max(0, Number(options.attempt) || 0),
      biome: { id: biome.id, label: biome.label, subtitle: biome.subtitle },
      fogOfWar: true, discovered: ["start"].concat(routeFirst),
      eventCount: longest, routeLengths: Object.fromEntries(routes.map(route => [route.id, route.length])),
      currentNodeId: "start", selectedRouteId: null, completed: false,
      start: startNode, layers, nodes, boss: bossNode
    };
  }

  function getNode(map, id) {
    if (!map) return null;
    if (id === "start") return map.start;
    if (id === "boss") return map.boss;
    return (map.nodes || []).find(node => node.id === id) || null;
  }

  function availableNodes(map) {
    const current = getNode(map, map && map.currentNodeId);
    if (!current || map.completed) return [];
    return (current.next || []).map(id => getNode(map, id)).filter(node => node && node.status !== "cleared");
  }

  function selectNode(map, id) {
    const node = getNode(map, id);
    if (!node || !availableNodes(map).some(candidate => candidate.id === id)) {
      throw new Error("Эта точка маршрута пока недоступна");
    }
    node.status = "current";
    const previous = getNode(map, map.currentNodeId);
    if (previous && previous.type !== "start") previous.status = "cleared";
    map.currentNodeId = node.id;
    map.discovered = Array.from(new Set([...(map.discovered || ["start"]), node.id, ...(node.next || [])]));
    if (node.type === "boss") map.completed = true;
    return node;
  }

  function completeCurrentNode(map) {
    const node = getNode(map, map && map.currentNodeId);
    if (!node || node.type === "start" || node.type === "boss") return null;
    node.status = "cleared";
    return node;
  }

  function snapshot(map) {
    return JSON.parse(JSON.stringify(map));
  }

  root.TowerboundExpeditionMap = Object.freeze({
    VERSION, EVENT_MIN, EVENT_MAX, NODE_TYPES, BIOMES,
    getBiomeForStage, createMap, getNode, availableNodes, selectNode,
    completeCurrentNode, snapshot
  });
})(typeof window !== "undefined" ? window : globalThis);
