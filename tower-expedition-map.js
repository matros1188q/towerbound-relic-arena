/* TowerBound: deterministic branching expedition maps for every floor. */
(function (root) {
  "use strict";

  const VERSION = 1;
  const EVENT_MIN = 3;
  const EVENT_MAX = 8;
  const NODE_TYPES = Object.freeze({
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
    const eventCount = Math.max(EVENT_MIN, Math.min(EVENT_MAX,
      Math.floor(Number(options.eventCount) || (EVENT_MIN + Math.floor(random() * (EVENT_MAX - EVENT_MIN + 1))))));
    const layerCount = eventCount;
    const layers = [];
    const nodes = [];
    let serial = 0;
    let previousTypes = [];

    for (let layer = 0; layer < layerCount; layer++) {
      const remaining = layerCount - layer;
      const width = layer === 0 || layer === layerCount - 1 ? 1 : 1 + Math.floor(random() * 3);
      const current = [];
      for (let slot = 0; slot < width; slot++) {
        const id = "n" + (++serial);
        const type = pickWeighted(random, stage, layer, previousTypes[slot] || previousTypes[0]);
        const def = NODE_TYPES[type];
        const node = {
          id, layer, slot, type, label: def.label,
          risk: Math.min(5, def.risk + (stage >= 100 && type === "elite" ? 1 : 0)),
          reward: { xp: def.xp, loot: def.loot },
          status: "locked",
          next: []
        };
        current.push(node);
        nodes.push(node);
      }
      layers.push(current);
      previousTypes = current.map(node => node.type);
    }

    for (let layer = 0; layer < layers.length - 1; layer++) {
      const current = layers[layer], next = layers[layer + 1];
      current.forEach((node, index) => {
        const primary = Math.min(next.length - 1, Math.floor((index + 0.5) * next.length / current.length));
        node.next.push(next[primary].id);
        if (next.length > 1 && random() > 0.42) {
          const alternate = (primary + (random() > 0.5 ? 1 : next.length - 1)) % next.length;
          if (!node.next.includes(next[alternate].id)) node.next.push(next[alternate].id);
        }
      });
    }

    const start = { id: "start", layer: -1, slot: 0, type: "start", label: "Вход", risk: 0, reward: { xp: 0, loot: 0 }, status: "cleared", next: layers[0].map(node => node.id) };
    const boss = { id: "boss", layer: layerCount, slot: 0, type: "boss", label: stage % 10 === 0 ? "Хранитель этажа" : "Финальное сражение", risk: 5, reward: { xp: 3, loot: 3 }, status: "locked", next: [] };
    layers[layers.length - 1].forEach(node => node.next.push("boss"));

    return {
      version: VERSION, stage, seed: String(seed == null ? "towerbound-floor-" + stage : seed),
      eventCount, currentNodeId: "start", completed: false,
      start, layers, nodes, boss,
      createdAt: Date.now()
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
