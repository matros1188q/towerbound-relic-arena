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
    treasure: { label: "Проклятый сундук", risk: 0, xp: 0, loot: 3, weight: 12 },
    rest:     { label: "Привал", risk: 0, xp: 0, loot: 0, weight: 10 },
    event:    { label: "Событие", risk: 1, xp: 1, loot: 1, weight: 16 },
    merchant: { label: "Торговец", risk: 0, xp: 0, loot: 0, weight: 8 },
    cache:    { label: "Тайник", risk: 1, xp: 0, loot: 2, weight: 10 }
  });

  const EVENT_KINDS = Object.freeze([
    { id: "healing", label: "Целебный источник" },
    { id: "trap", label: "Ловушка" },
    { id: "seal_portal", label: "Запечатать портал" },
    { id: "destroy_portal", label: "Разрушить портал" }
  ]);

  const BIOMES = Object.freeze([
    { id: 1, stages: [1, 50], label: "Порог семи печатей", subtitle: "Первые земли башни", background: "assets/chapters/image_2.jpeg", terrain: ["forest", "ruins", "marsh", "ridge"] },
    { id: 2, stages: [51, 100], label: "Пепельные владения", subtitle: "Земля вечного пепла", background: "assets/chapters/image_3.jpeg", terrain: ["ash", "ridge", "ruins"] },
    { id: 3, stages: [101, 150], label: "Затонувший собор", subtitle: "Затопленные залы и древние святыни", background: "assets/chapters/image_4.jpeg", terrain: ["marsh", "ruins", "forest"] },
    { id: 4, stages: [151, 200], label: "Кузни расколотого неба", subtitle: "Кузни, руны и осколки неба", background: "assets/chapters/image_5.jpeg", terrain: ["ridge", "ash", "ruins"] },
    { id: 5, stages: [201, 250], label: "Сердце бездны", subtitle: "Последние владения башни", background: "assets/chapters/image.jpeg", terrain: ["ash", "ruins", "ridge"] }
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

  function getBiomeForStage(stage, chapters) {
    const safeStage = Math.max(1, Math.min(250, Math.floor(Number(stage) || 1)));
    const source = Array.isArray(chapters) && chapters.length ? chapters : BIOMES;
    const chapter = source.find(item => Array.isArray(item.stages) && safeStage >= Number(item.stages[0]) && safeStage <= Number(item.stages[1]));
    const fallback = BIOMES.find(item => safeStage >= item.stages[0] && safeStage <= item.stages[1]) || BIOMES[0];
    const selected = chapter || fallback;
    const id = Number(selected.id) || fallback.id;
    const taglines = {
      1: "Первые земли башни",
      2: "Земля вечного пепла",
      3: "Затопленные залы и древние святыни",
      4: "Кузни, руны и осколки неба",
      5: "Последние владения башни"
    };
    return {
      id: "chapter-" + id, chapterId: id,
      label: String(selected.name || selected.label || fallback.label),
      subtitle: taglines[id] || fallback.subtitle,
      background: String(selected.background || fallback.background || ""),
      lore: String(selected.lore || ""),
      mobs: Array.isArray(selected.mobs) ? selected.mobs.slice() : [],
      terrain: (fallback.terrain || ["ruins", "ridge"]).slice()
    };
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
    const biome = getBiomeForStage(stage, options.chapters);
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
    const centers = { swift: 0.12, standard: 0.5, danger: 0.88 };
    const laneBounds = { swift: [0.09, 0.14], standard: [0.46, 0.54], danger: [0.86, 0.91] };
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
        const eventKind = type === "event" ? EVENT_KINDS[Math.floor(random() * EVENT_KINDS.length)] : null;
        const wave = Math.sin((layer + 1) * 0.82 + phase) * 0.012;
        let x = centers[route.id] + wave + (random() - 0.5) * 0.04;
        if (layer && Math.abs(x - previousX) < 0.01) x += x < centers[route.id] ? -0.018 : 0.018;
        x = Math.max(laneBounds[route.id][0], Math.min(laneBounds[route.id][1], x));
        const y = Math.max(0.12, Math.min(0.88, 0.13 + (layer / Math.max(1, route.length - 1)) * 0.74 + (random() - 0.5) * 0.015));
        const node = {
          id, layer, slot: layers[layer].length, type, label: eventKind ? eventKind.label : def.label, eventKind: eventKind ? eventKind.id : null,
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

    // Optional side-room replaces a single middle route node: no extra walk or
    // change to ordinary graph RNG/IDs. Only new maps opt in; version stays 4.
    if (options.secretFloorAvailable===true && secretFloorEligible(stage) && stage%bossEvery!==0) {
      const parent=layers[2].find(node=>node.routeId==="standard"), ordinary=layers[3].find(node=>node.routeId==="standard"), rejoin=layers[4].find(node=>node.routeId==="standard");
      if(parent&&ordinary&&rejoin&&parent.next.includes(ordinary.id)&&ordinary.next.includes(rejoin.id)){
        const node={id:"secret-"+stage,layer:ordinary.layer,slot:layers[3].length,type:"elite",label:"Тайный этаж · один элитный бой вместо обычного узла",eventKind:null,routeId:"secret",routeLabel:"Тайное ответвление",terrain:"ruins",position:{x:.32,y:ordinary.position.y},risk:Math.min(5,NODE_TYPES.elite.risk+(stage>=100?1:0)),reward:{xp:NODE_TYPES.elite.xp,loot:NODE_TYPES.elite.loot},status:"locked",next:[rejoin.id],secretFloor:true,secretFrom:parent.id,secretRejoin:rejoin.id};
        layers[3].push(node);nodes.push(node);parent.next.push(node.id);
      }
    }

    const startNode = {
      id: "start", layer: -1, slot: 0, type: "start", label: "Вход",
      position: { x: 0.5, y: 0.035 },
      risk: 0, reward: { xp: 0, loot: 0 }, status: "cleared",
      next: routeFirst
    };
    const bossNode = {
      id: "boss", layer: longest, slot: 0, type: "boss",
      label: stage % bossEvery === 0 ? "Хранитель этажа" : "Финальное сражение",
      position: { x: 0.5, y: 0.965 },
      risk: 5, reward: { xp: 3, loot: 3 }, status: "locked", next: []
    };
    return {
      version: VERSION, stage, seed: actualSeed, attempt: Math.max(0, Number(options.attempt) || 0),
      biome: { id: biome.id, chapterId: biome.chapterId, label: biome.label, subtitle: biome.subtitle, background: biome.background, lore: biome.lore, mobs: biome.mobs },
      fogOfWar: true, discovered: ["start"].concat(routeFirst),
      eventCount: longest, routeLengths: Object.fromEntries(routes.map(route => [route.id, route.length])),
      currentNodeId: "start", selectedRouteId: null, completed: false,
      start: startNode, layers, nodes, boss: bossNode
    };
  }

  function secretFloorEligible(stage){return Number.isInteger(stage)&&stage>=17&&stage<=237&&stage%20===17;}
  function validSecretFloorNode(map,node){
    if(!node||node.secretFloor!==true||!secretFloorEligible(Number(map?.stage))||node.id!=="secret-"+map.stage||node.type!=="elite"||node.routeId!=="secret"||node.layer!==3||!Array.isArray(node.next)||node.next.length!==1||node.next[0]!==node.secretRejoin)return false;
    const source=getNode(map,node.secretFrom),rejoin=getNode(map,node.secretRejoin),ordinary=(map.nodes||[]).find(x=>x.routeId==="standard"&&x.layer===3);
    return !!source&&source.routeId==="standard"&&source.layer===2&&!!rejoin&&rejoin.routeId==="standard"&&rejoin.layer===4&&!!ordinary&&source.next?.includes(ordinary.id)&&source.next?.includes(node.id)&&ordinary.next?.includes(rejoin.id);
  }

  // Stable per-node alternative, never rerolled by opening the map or resuming combat.
  function blockadeAvailable(map, node) {
    const floor=Number(map?.stage);
    if (!node || node.type!=="battle" || node.routeId==="swift" || !Number.isInteger(floor) || floor<6 || floor%10===0 || floor%3===0) return false;
    return hashSeed(String(map.seed)+":blockade:"+node.id)%8===0;
  }

  function getNode(map, id) {
    if (!map) return null;
    if (id === "start") return map.start;
    if (id === "boss") return map.boss;
    return (map.nodes || []).find(node => node.id === id) || null;
  }

  function availableNodes(map) {
    const current = getNode(map, map && map.currentNodeId);
    // The current encounter must resolve before its successors become selectable.
    if (!current || map.completed || current.status !== "cleared") return [];
    return (current.next || []).map(id => getNode(map, id)).filter(node => node && node.status !== "cleared" && (!node.secretFloor || validSecretFloorNode(map,node)));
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
    VERSION, EVENT_MIN, EVENT_MAX, NODE_TYPES, EVENT_KINDS, BIOMES,
    getBiomeForStage, createMap, getNode, availableNodes, selectNode, blockadeAvailable, secretFloorEligible, validSecretFloorNode,
    completeCurrentNode, snapshot
  });
})(typeof window !== "undefined" ? window : globalThis);
