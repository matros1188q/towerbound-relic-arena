/* TowerBound: deterministic branching expedition maps for every floor. */
(function (root) {
  "use strict";

  const VERSION = 3;
  const EVENT_MIN = 3;
  const EVENT_MAX = 8;
  const NODE_TYPES = Object.freeze({
    passage:  { label: "Тихий проход", risk: 0, xp: 0, loot: 0, weight: 12 },
    battle:   { label: "Сражение", risk: 2, xp: 1, loot: 1, weight: 34 },
    elite:    { label: "Элита", risk: 4, xp: 2, loot: 3, weight: 10 },
    treasure: { label: "Сокровище", risk: 0, xp: 0, loot: 3, weight: 12 },
    rest:     { label: "Привал", risk: 0, xp: 0, loot: 0, weight: 10 },
    event:    { label: "Событие", risk: 1, xp: 1, loot: 1, weight: 16 },
    merchant: { label: "Торговец", risk: 0, xp: 0, loot: 0, weight: 8 },
    cache:    { label: "Тайник", risk: 1, xp: 0, loot: 2, weight: 10 }
  });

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

  function pickWeighted(random, stage, layer, previousType) {
    const entries = Object.entries(NODE_TYPES).filter(([id]) => {
      if (id === "elite" && (stage < 5 || layer === 0)) return false;
      if (id === "rest" && previousType === "rest") return false;
      if (id === "merchant" && layer === 0) return false;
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
    const random = randomFrom(seed == null ? "towerbound-floor-" + stage : seed);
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
    let serial = 0;
    const routeFirst = [];
    routes.forEach(route => {
      let previous = null;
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
        } else {
          type = pickWeighted(random, stage, layer, layer ? nodes[nodes.length - 1]?.type : null);
        }
        const def = NODE_TYPES[type];
        const node = {
          id, layer, slot: layers[layer].length, type, label: def.label,
          routeId: route.id, routeLabel: route.label,
          risk: Math.min(5, def.risk + (stage >= 100 && type === "elite" ? 1 : 0)),
          reward: { xp: def.xp, loot: def.loot },
          status: "locked", next: []
        };
        nodes.push(node);
        layers[layer].push(node);
        if (!previous) routeFirst.push(node.id);
        else previous.next.push(node.id);
        previous = node;
      }
      previous.next.push("boss");
    });

    // Keep the quick lane isolated; standard can branch into the dangerous lane.
    for (let layerIndex = 1; layerIndex < Math.min(middle, longest - 1); layerIndex++) {
      const standardNode = layers[layerIndex].find(node => node.routeId === "standard");
      const dangerNext = layers[layerIndex + 1].find(node => node.routeId === "danger");
      if (!standardNode || !dangerNext || standardNode.next.includes(dangerNext.id)) continue;
      if (layerIndex === 1 || random() < 0.42) standardNode.next.push(dangerNext.id);
    }

    const startNode = {
      id: "start", layer: -1, slot: 0, type: "start", label: "Вход",
      risk: 0, reward: { xp: 0, loot: 0 }, status: "cleared",
      next: routeFirst
    };
    const bossNode = {
      id: "boss", layer: longest, slot: 0, type: "boss",
      label: stage % bossEvery === 0 ? "Хранитель этажа" : "Финальное сражение",
      risk: 5, reward: { xp: 3, loot: 3 }, status: "locked", next: []
    };
    return {
      version: VERSION, stage, seed: String(seed == null ? "towerbound-floor-" + stage : seed),
      eventCount: longest, routeLengths: Object.fromEntries(routes.map(route => [route.id, route.length])),
      currentNodeId: "start", completed: false,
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
    VERSION, EVENT_MIN, EVENT_MAX, NODE_TYPES,
    createMap, getNode, availableNodes, selectNode,
    completeCurrentNode, snapshot
  });
})(typeof window !== "undefined" ? window : globalThis);
