/**
 * DND 图谱地图 - 图操作模块
 * 图连通性、道路名称生成、规范化
 */

const MapDataGraph = (() => {
  const { slugId } = window.AppUtils;
  const { MAX_STRING_LENGTH, VALID_NODE_TYPES, COORD_RANGE } = window.AppConfig;
  
  // 有效的地形类型
  const VALID_TERRAIN_TYPES = ['road', 'trail', 'wilderness', 'river', 'sea', 'underground', 'portal'];
  
  /**
   * 道路名称词池
   */
  const TRANSITION_PHRASES = {
    generic: [
      '旅人路', '商队道', '古老小径', '无名土路', '行者之道',
      '风尘古道', '羊肠小路', '石子路', '林荫道', '尘土路',
      '蜿蜒小道', '狭窄山路', '废弃古道', '隐秘小径', '荒芜路'
    ],
    
    fromType: {
      forest: ['林间小径', '猎人路', '伐木道', '橡树路', '精灵古道', '落叶径', '野兽小道', '树影路'],
      mountain: ['山脊道', '峭壁路', '岩石小径', '高山古道', '矮人路', '云端径', '巨人阶梯', '雪线路'],
      swamp: ['沼泽栈道', '苇荡路', '湿地径', '泥沼浮桥', '蛙鸣路', '烂泥道', '枯木桥', '迷雾径'],
      dungeon: ['地牢出口', '暗影通道', '逃生路', '地下密道', '囚徒径', '黑暗阶梯', '石门路'],
      ruins: ['废墟古道', '断壁路', '遗迹径', '荒芜古道', '残垣路', '忘却之径', '荒废大道'],
      cave: ['洞穴通道', '石室小径', '岩洞路', '幽暗道', '地底径', '钟乳石路', '蝙蝠洞道'],
      mine: ['矿道', '矿车轨路', '采掘径', '矿工路', '深坑阶梯', '矿石小道', '塌方路'],
      desert: ['沙漠商道', '驼队路', '绿洲径', '沙丘路', '干涸河床', '流沙道', '烈日路'],
      lake: ['湖畔小径', '水边路', '垂柳道', '渔人路', '波光径', '芦苇路', '码头道'],
      ocean: ['海滨路', '沙滩道', '礁石径', '渔村路', '海风道', '潮汐路', '贝壳径'],
      port: ['码头路', '栈桥道', '海港大道', '水手路', '船坞径', '货运道', '灯塔路'],
      temple: ['朝圣路', '神殿大道', '祭司径', '圣地路', '祈祷道', '钟楼路', '香火径'],
      cemetery: ['墓园路', '亡者径', '送葬道', '石碑路', '幽冥径', '枯叶道', '哀悼路'],
      tower: ['塔楼阶梯', '法师路', '观星径', '塔门道', '尖塔路', '巫师径', '守望道'],
      castle: ['城堡大道', '骑士路', '城门径', '护城道', '城墙路', '领主径', '卫兵道'],
      wilderness: ['荒野小道', '莽原路', '草原径', '灌丛道', '野径', '蛮荒路', '兽道']
    },
    
    toType: {
      city: ['城门大道', '市井路', '繁华街', '商业道', '城郭路', '都城大道', '王都径'],
      town: ['镇门路', '集市道', '小镇径', '街巷路', '市镇道', '中心路', '钟楼街'],
      village: ['村道', '田园路', '乡间小径', '村口道', '农舍路', '麦田径', '牧场道'],
      tavern: ['酒馆路', '客栈道', '歇脚径', '旅店街', '醉仙路', '篝火道', '驿路'],
      shop: ['商铺街', '市集道', '店铺路', '商行径', '货栈道', '铺面路', '交易街'],
      camp: ['营地路', '帐篷道', '扎营径', '营火路', '军帐道', '哨站径', '露营道'],
      waystation: ['驿站路', '中途站道', '客舍径', '歇马道', '换马路', '补给站径'],
      temple: ['神殿路', '圣地道', '庙宇径', '祭坛路', '圣堂道', '祈福径', '神迹路'],
      port: ['港口大道', '码头路', '海港街', '渔港道', '船坞径', '航海路', '水手道'],
      faction: ['据点路', '会所道', '公会径', '堂口路', '基地道', '秘密径', '盟会路']
    },
    
    byTerrain: {
      road: ['官道', '王道', '商道', '大道', '石板路', '铺砖道', '驿道', '御道', '通衢大道'],
      trail: ['小径', '土路', '羊肠道', '泥路', '草径', '乡道', '便道', '捷径', '田埂路'],
      wilderness: ['荒野道', '无人路', '兽径', '猎人道', '蛮荒路', '草原径', '野外道'],
      river: ['河畔路', '溪边道', '渡口径', '浮桥路', '水边道', '沿河路', '渔舟道'],
      sea: ['航道', '海路', '远洋航线', '近海道', '商船路', '海上通道', '航海径'],
      underground: ['地道', '暗道', '密道', '地下通道', '隧道', '矮人路', '暗影径'],
      portal: ['传送门', '传送阵道', '跃迁路', '魔法门径', '次元道', '瞬移径', '法阵路']
    }
  };
  
  // 生成道路名称
  function generateTransitionLabel(sourceNode, targetNode, terrain) {
    const sourceType = sourceNode?.type || 'poi';
    const targetType = targetNode?.type || 'poi';
    const candidates = [];
    
    if (terrain && TRANSITION_PHRASES.byTerrain[terrain]) {
      candidates.push(...TRANSITION_PHRASES.byTerrain[terrain]);
    }
    if (TRANSITION_PHRASES.fromType[sourceType]) {
      candidates.push(...TRANSITION_PHRASES.fromType[sourceType]);
    }
    if (TRANSITION_PHRASES.toType[targetType]) {
      candidates.push(...TRANSITION_PHRASES.toType[targetType]);
    }
    if (candidates.length === 0) {
      candidates.push(...TRANSITION_PHRASES.generic);
    }
    
    return candidates[Math.floor(Math.random() * candidates.length)];
  }
  
  // 根据节点类型推断地形
  function inferTerrainFromNodes(sourceType, targetType) {
    const undergroundTypes = ['dungeon', 'mine', 'cave', 'ruins'];
    if (undergroundTypes.includes(sourceType) || undergroundTypes.includes(targetType)) {
      return 'underground';
    }
    const urbanTypes = ['city', 'town', 'village', 'castle'];
    if (urbanTypes.includes(sourceType) && urbanTypes.includes(targetType)) {
      return 'road';
    }
    if (urbanTypes.includes(sourceType) || urbanTypes.includes(targetType)) {
      return 'trail';
    }
    const wildTypes = ['forest', 'mountain', 'swamp', 'desert', 'wilderness'];
    if (wildTypes.includes(sourceType) || wildTypes.includes(targetType)) {
      return 'wilderness';
    }
    return 'trail';
  }
  
  // 确保图连通性
  function ensureGraphConnectivity(nodes, edges) {
    if (!Array.isArray(nodes) || !nodes.length || !Array.isArray(edges)) return;
    
    const MAX_DEGREE_BY_TYPE = {
      city: 6, town: 5, port: 5, waystation: 5,
      village: 4, camp: 3, tavern: 3, shop: 3,
      forest: 4, mountain: 3, swamp: 3, desert: 3, wilderness: 4,
      castle: 4, temple: 4, tower: 3, dungeon: 3, ruins: 3, mine: 3, cemetery: 3,
      portal: 3, faction: 4, poi: 3, lake: 3, ocean: 3, plains: 4
    };
    const DEFAULT_MAX_DEGREE = 4;
    
    const idSet = new Set(nodes.map(n => n.id));
    const nodeById = new Map(nodes.map(n => [n.id, n]));
    const adj = new Map();
    for (const n of nodes) adj.set(n.id, new Set());
    for (const e of edges) {
      if (!e || !idSet.has(e.source) || !idSet.has(e.target)) continue;
      adj.get(e.source).add(e.target);
      adj.get(e.target).add(e.source);
    }
    
    function getNodeDegree(nodeId) {
      return adj.get(nodeId)?.size || 0;
    }
    
    function getMaxDegree(nodeId) {
      const node = nodeById.get(nodeId);
      return MAX_DEGREE_BY_TYPE[node?.type] || DEFAULT_MAX_DEGREE;
    }
    
    function canAcceptConnection(nodeId) {
      return getNodeDegree(nodeId) < getMaxDegree(nodeId);
    }
    
    const endKeywords = ['end', 'boss', 'final', '终点', '终局', '结局'];
    const isEndNode = (id) => {
      const lower = id.toLowerCase();
      return endKeywords.some(kw => lower.includes(kw));
    };
    const endNodeIds = new Set(nodes.filter(n => isEndNode(n.id) || n._isEnd).map(n => n.id));
    
    const root = idSet.has('start') ? 'start' : nodes[0].id;
    const seen = new Set([root]);
    const q = [root];
    while (q.length) {
      const cur = q.shift();
      for (const nb of (adj.get(cur) || [])) {
        if (!seen.has(nb)) {
          seen.add(nb);
          q.push(nb);
        }
      }
    }
    
    const posMap = new Map(nodes.map(n => [n.id, { x: n.x || 0, y: n.y || 0 }]));
    
    const edgeKey = new Set();
    for (const e of edges) {
      edgeKey.add(`${e.source}|${e.target}`);
      edgeKey.add(`${e.target}|${e.source}`);
    }
    let idx = 0;
    
    function findBestConnectionTarget(nodeId, candidates) {
      const nPos = posMap.get(nodeId);
      if (!nPos) return null;
      
      const scored = [];
      for (const candidateId of candidates) {
        if (candidateId === nodeId) continue;
        if (endNodeIds.has(candidateId) && !endNodeIds.has(nodeId)) continue;
        if (!canAcceptConnection(candidateId)) continue;
        
        const cPos = posMap.get(candidateId);
        if (!cPos) continue;
        
        const dx = nPos.x - cPos.x;
        const dy = nPos.y - cPos.y;
        const dist = Math.sqrt(dx*dx + dy*dy) || 1;
        
        const currentDegree = getNodeDegree(candidateId);
        const maxDegree = getMaxDegree(candidateId);
        const degreeRatio = currentDegree / maxDegree;
        
        const distScore = 1000 / (dist + 50);
        const degreeScore = (1 - degreeRatio) * 10;
        const totalScore = distScore * 0.6 + degreeScore * 0.4;
        
        scored.push({ id: candidateId, dist, score: totalScore });
      }
      
      if (scored.length === 0) {
        let minDegree = Infinity;
        let fallback = null;
        for (const candidateId of candidates) {
          if (candidateId === nodeId) continue;
          if (endNodeIds.has(candidateId) && !endNodeIds.has(nodeId)) continue;
          const degree = getNodeDegree(candidateId);
          if (degree < minDegree) {
            minDegree = degree;
            fallback = candidateId;
          }
        }
        return fallback;
      }
      
      scored.sort((a, b) => b.score - a.score);
      return scored[0].id;
    }
    
    const unconnected = nodes.filter(n => !seen.has(n.id));
    for (const n of unconnected) {
      const nearest = findBestConnectionTarget(n.id, seen) || root;
      
      const k1 = `${nearest}|${n.id}`;
      const k2 = `${n.id}|${nearest}`;
      if (!edgeKey.has(k1) && !edgeKey.has(k2)) {
        const sourceNode = endNodeIds.has(nearest) ? nodeById.get(n.id) : nodeById.get(nearest);
        const targetNode = endNodeIds.has(nearest) ? nodeById.get(nearest) : nodeById.get(n.id);
        const terrain = inferTerrainFromNodes(sourceNode?.type, targetNode?.type);
        const transitionLabel = generateTransitionLabel(sourceNode, targetNode, terrain);
        
        let estimatedDistance;
        if (window.GenUtils && typeof window.GenUtils.estimateRealisticDistance === 'function') {
          estimatedDistance = window.GenUtils.estimateRealisticDistance(
            sourceNode?.type || 'poi',
            targetNode?.type || 'poi',
            terrain
          );
        } else {
          const nPos = posMap.get(n.id);
          const nearPos = posMap.get(nearest);
          const dx = nPos.x - nearPos.x;
          const dy = nPos.y - nearPos.y;
          const pixelDist = Math.sqrt(dx*dx + dy*dy);
          estimatedDistance = Math.max(5, Math.round(pixelDist / 15));
        }
        
        if (endNodeIds.has(nearest)) {
          edges.push({
            id: `e_${n.id}_${nearest}_${idx++}`,
            source: n.id,
            target: nearest,
            label: transitionLabel,
            distance: estimatedDistance,
            terrain: terrain
          });
        } else {
          edges.push({
            id: `e_${nearest}_${n.id}_${idx++}`,
            source: nearest,
            target: n.id,
            label: transitionLabel,
            distance: estimatedDistance,
            terrain: terrain
          });
        }
        edgeKey.add(k1);
      }
      
      adj.get(nearest)?.add(n.id);
      adj.get(n.id)?.add(nearest);
      seen.add(n.id);
    }
    
    const deg = new Map(nodes.map(n => [n.id, 0]));
    for (const e of edges) {
      if (!deg.has(e.source) || !deg.has(e.target)) continue;
      deg.set(e.source, deg.get(e.source)+1);
      deg.set(e.target, deg.get(e.target)+1);
    }
    
    for (const n of nodes) {
      if ((deg.get(n.id) || 0) > 0) continue;
      
      const allNodeIds = nodes.map(x => x.id).filter(id => id !== n.id);
      const nearest = findBestConnectionTarget(n.id, allNodeIds) || root;
      
      const sourceNode = endNodeIds.has(nearest) ? nodeById.get(n.id) : nodeById.get(nearest);
      const targetNode = endNodeIds.has(nearest) ? nodeById.get(nearest) : nodeById.get(n.id);
      const terrain = inferTerrainFromNodes(sourceNode?.type, targetNode?.type);
      const transitionLabel = generateTransitionLabel(sourceNode, targetNode, terrain);
      
      let estimatedDistance;
      if (window.GenUtils && typeof window.GenUtils.estimateRealisticDistance === 'function') {
        estimatedDistance = window.GenUtils.estimateRealisticDistance(
          sourceNode?.type || 'poi',
          targetNode?.type || 'poi',
          terrain
        );
      } else {
        const nPos = posMap.get(n.id);
        const nearPos = posMap.get(nearest);
        const dx = nPos.x - nearPos.x;
        const dy = nPos.y - nearPos.y;
        const pixelDist = Math.sqrt(dx*dx + dy*dy);
        estimatedDistance = Math.max(5, Math.round(pixelDist / 15));
      }
      
      if (endNodeIds.has(nearest)) {
        edges.push({
          id: `e_${n.id}_${nearest}_deg0`,
          source: n.id,
          target: nearest,
          label: transitionLabel,
          distance: estimatedDistance,
          terrain: terrain
        });
      } else {
        edges.push({
          id: `e_${nearest}_${n.id}_deg0`,
          source: nearest,
          target: n.id,
          label: transitionLabel,
          distance: estimatedDistance,
          terrain: terrain
        });
      }
      
      adj.get(nearest)?.add(n.id);
      adj.get(n.id)?.add(nearest);
    }
    
    const validEdges = edges.filter(e => !endNodeIds.has(e.source));
    edges.length = 0;
    edges.push(...validEdges);
  }
  
  // 规范化边的距离信息
  function normalizeEdgeDistance(raw, sourceNode = null, targetNode = null) {
    if (window.GenUtils && typeof window.GenUtils.normalizeEdgeDistance === 'function') {
      return window.GenUtils.normalizeEdgeDistance(raw, sourceNode, targetNode);
    }
    
    let distance = raw.distance;
    let terrain = raw.terrain;
    
    if (!VALID_TERRAIN_TYPES.includes(terrain)) {
      terrain = 'trail';
    }
    
    if (typeof distance !== 'number' || !Number.isFinite(distance) || distance < 0) {
      const defaultDistances = {
        'road': 8, 'trail': 10, 'wilderness': 15, 'river': 12,
        'sea': 30, 'underground': 5, 'portal': 0
      };
      distance = defaultDistances[terrain] || 10;
    }
    
    distance = Math.max(0, Math.min(1000, distance));
    
    return { distance, terrain };
  }
  
  // 规范化图JSON
  function normalizeGraphJson(obj) {
    const state = window.MapDataState;
    
    if (!obj || typeof obj !== "object") return null;
    if (!Array.isArray(obj.nodes) || obj.nodes.length === 0) return null;
    if (!Array.isArray(obj.edges)) return null;
    
    const seen = new Set();
    const nodes = [];
    
    for (const raw of obj.nodes) {
      if (!raw || typeof raw !== "object") continue;
      let nid = slugId(raw.id);
      if (!nid || seen.has(nid)) continue;
      seen.add(nid);
      
      const type = VALID_NODE_TYPES.includes(raw.type) ? raw.type : "poi";
      const x = Number(raw.x);
      const y = Number(raw.y);
      
      nodes.push({
        id: nid,
        name: String(raw.name || nid).trim().slice(0, MAX_STRING_LENGTH.name),
        type,
        x: Number.isFinite(x) ? x : (Math.random() * COORD_RANGE * 2 - COORD_RANGE),
        y: Number.isFinite(y) ? y : (Math.random() * COORD_RANGE * 2 - COORD_RANGE),
        discovered: !!raw.discovered,
        summary: String(raw.summary || "").trim(),
        secrets: String(raw.secrets || "").trim(),
        detailMap: ""
      });
    }
    
    const idSet = new Set(nodes.map(n => n.id));
    const nodeById = new Map(nodes.map(n => [n.id, n]));
    const edges = [];
    
    for (const raw of obj.edges) {
      if (!raw || typeof raw !== "object") continue;
      const s = slugId(raw.source);
      const t = slugId(raw.target);
      if (!idSet.has(s) || !idSet.has(t) || s === t) continue;
      
      const sourceNode = nodeById.get(s);
      const targetNode = nodeById.get(t);
      const distInfo = normalizeEdgeDistance(raw, sourceNode, targetNode);
      
      edges.push({
        id: "e_" + s + "_" + t + "_" + Math.random().toString(16).slice(2,6),
        source: s,
        target: t,
        label: String(raw.label || "").trim().slice(0, MAX_STRING_LENGTH.label),
        distance: distInfo.distance,
        terrain: distInfo.terrain
      });
    }
    
    ensureGraphConnectivity(nodes, edges);
    
    return {
      title: String(obj.title || state.mapData.title || "地图").trim().slice(0, MAX_STRING_LENGTH.name),
      nodes,
      edges
    };
  }
  
  return {
    TRANSITION_PHRASES,
    VALID_TERRAIN_TYPES,
    generateTransitionLabel,
    inferTerrainFromNodes,
    ensureGraphConnectivity,
    normalizeEdgeDistance,
    normalizeGraphJson
  };
})();

window.MapDataGraph = MapDataGraph;