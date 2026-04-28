/**
 * FlowEngine 布局模块 - 自动布局算法（应力最小化）
 */

const FlowLayout = (() => {
  const S = window.FlowState;
  
  /**
   * 检查值是否是有效数字
   */
  function isValidNumber(val) {
    return typeof val === 'number' && !isNaN(val) && isFinite(val) && Math.abs(val) < 1e6;
  }
  
  /**
   * 限制数值在合理范围内
   */
  function clampCoord(val, defaultVal = 0) {
    if (typeof val !== 'number' || isNaN(val) || !isFinite(val)) return defaultVal;
    return Math.max(-10000, Math.min(10000, val));
  }
  
  /**
   * 确保节点有有效的坐标
   */
  function ensureValidCoords(node, defaultX = 0, defaultY = 0) {
    node.x = clampCoord(node.x, defaultX);
    node.y = clampCoord(node.y, defaultY);
  }
  
  /**
   * 基于真实距离的应力最小化布局算法
   */
  function autoLayout() {
    const mapData = S.getMapData();
    if (!mapData.nodes.length) return;
    
    const ns = mapData.nodes, es = mapData.edges;
    
    // ========== 配置参数 ==========
    const gridSize = window.MapData?.gridSettings?.size || 48;
    const KM_PER_GRID = window.FlowScale.getKmPerGrid();
    const PIXELS_PER_KM = gridSize / KM_PER_GRID;
    const MIN_NODE_SPACING = gridSize * 2.5; // 增大间距，防止80px图标重叠
    const ITERATIONS = 300;
    const INITIAL_STEP = 100;
    const MIN_STEP = 0.1;
    const DEFAULT_DISTANCE = 50;
    
    // ========== 预处理 ==========
    ns.forEach((n, idx) => {
      ensureValidCoords(n, idx * 100, idx * 50);
    });
    
    // ========== 构建图结构 ==========
    const adj = new Map();
    const nodeById = new Map();
    for (const n of ns) {
      adj.set(n.id, []);
      nodeById.set(n.id, n);
    }
    for (const e of es) {
      const dist = Math.max(1, e.distance || DEFAULT_DISTANCE);
      if (adj.has(e.source)) adj.get(e.source).push({ id: e.target, distance: dist });
      if (adj.has(e.target)) adj.get(e.target).push({ id: e.source, distance: dist });
    }
    
    // ========== 计算最短路径距离矩阵 ==========
    const graphDist = new Map();
    
    for (const n of ns) {
      const distFrom = new Map();
      distFrom.set(n.id, 0);
      
      const queue = [{ id: n.id, d: 0 }];
      const visited = new Set([n.id]);
      
      while (queue.length > 0) {
        queue.sort((a, b) => a.d - b.d);
        const { id: cur, d: curDist } = queue.shift();
        
        for (const neighbor of (adj.get(cur) || [])) {
          const newDist = curDist + neighbor.distance;
          if (!visited.has(neighbor.id) || newDist < (distFrom.get(neighbor.id) || Infinity)) {
            distFrom.set(neighbor.id, newDist);
            if (!visited.has(neighbor.id)) {
              visited.add(neighbor.id);
              queue.push({ id: neighbor.id, d: newDist });
            }
          }
        }
      }
      
      graphDist.set(n.id, distFrom);
    }
    
    // ========== 找起点和终点 ==========
    const startNode = ns.find(n => n.id === 'start') || ns.find(n => n.discovered) || ns[0];
    const endKeywords = ['end', 'boss', 'final', '终点', '终局', '结局', '目标', '巢穴', '王座'];
    let endNode = ns.find(n => {
      const id = (n.id || '').toLowerCase();
      const name = (n.name || '').toLowerCase();
      return endKeywords.some(kw => id.includes(kw) || name.includes(kw));
    });
    
    if (!endNode) {
      let maxDist = 0;
      const startDists = graphDist.get(startNode.id);
      for (const n of ns) {
        const d = startDists?.get(n.id) || 0;
        if (d > maxDist) {
          maxDist = d;
          endNode = n;
        }
      }
    }
    
    // ========== 初始化节点位置 ==========
    {
      const visited = new Set([startNode.id]);
      const layers = [[startNode.id]];
      let queue = [startNode.id];
      
      while (queue.length > 0) {
        const nextQueue = [];
        const nextLayer = [];
        for (const nid of queue) {
          for (const neighbor of (adj.get(nid) || [])) {
            if (!visited.has(neighbor.id)) {
              visited.add(neighbor.id);
              nextLayer.push(neighbor.id);
              nextQueue.push(neighbor.id);
            }
          }
        }
        if (nextLayer.length > 0) layers.push(nextLayer);
        queue = nextQueue;
      }
      
      for (const n of ns) {
        if (!visited.has(n.id)) {
          if (layers.length > 0 && layers[layers.length - 1]) {
            layers[layers.length - 1].push(n.id);
          } else {
            layers.push([n.id]);
          }
          visited.add(n.id);
        }
      }
      
      const avgEdgeDist = es.length > 0
        ? es.reduce((sum, e) => sum + Math.max(1, e.distance || DEFAULT_DISTANCE), 0) / es.length
        : DEFAULT_DISTANCE;
      const layerSpacing = Math.max(MIN_NODE_SPACING, avgEdgeDist * PIXELS_PER_KM);
      
      layers.forEach((layer, li) => {
        const layerHeight = Math.max(0, (layer.length - 1)) * MIN_NODE_SPACING * 1.5;
        layer.forEach((nid, ni) => {
          const node = nodeById.get(nid);
          if (node) {
            node.x = li * layerSpacing;
            node.y = -layerHeight / 2 + ni * MIN_NODE_SPACING * 1.5;
            node.x += (Math.random() - 0.5) * 20;
            node.y += (Math.random() - 0.5) * 20;
            ensureValidCoords(node, li * 100, ni * 100);
          }
        });
      });
    }
    
    // ========== 应力最小化迭代 ==========
    for (let iter = 0; iter < ITERATIONS; iter++) {
      const step = INITIAL_STEP * Math.pow(MIN_STEP / INITIAL_STEP, iter / ITERATIONS);
      let totalStress = 0;
      
      const displacements = new Map();
      for (const n of ns) displacements.set(n.id, { dx: 0, dy: 0, weight: 0 });
      
      for (let i = 0; i < ns.length; i++) {
        for (let j = i + 1; j < ns.length; j++) {
          const ni = ns[i], nj = ns[j];
          
          ensureValidCoords(ni, i * 100, i * 50);
          ensureValidCoords(nj, j * 100, j * 50);
          
          const dx = nj.x - ni.x;
          const dy = nj.y - ni.y;
          const currentDist = Math.sqrt(dx * dx + dy * dy) || 1;
          
          const graphDistance = graphDist.get(ni.id)?.get(nj.id);
          if (graphDistance === undefined || graphDistance === Infinity || graphDistance === 0) continue;
          
          const targetDist = Math.max(MIN_NODE_SPACING, graphDistance * PIXELS_PER_KM);
          
          const weight = 1 / (graphDistance * graphDistance + 1);
          
          const stress = currentDist - targetDist;
          totalStress += weight * stress * stress;
          
          const ratio = (targetDist - currentDist) / currentDist;
          if (!isValidNumber(ratio)) continue;
          
          const moveX = dx * ratio * weight;
          const moveY = dy * ratio * weight;
          
          if (!isValidNumber(moveX) || !isValidNumber(moveY)) continue;
          
          const di = displacements.get(ni.id);
          const dj = displacements.get(nj.id);
          di.dx -= moveX;
          di.dy -= moveY;
          di.weight += weight;
          dj.dx += moveX;
          dj.dy += moveY;
          dj.weight += weight;
        }
      }
      
      const MAX_DISPLACEMENT = 30;
      for (const n of ns) {
        const d = displacements.get(n.id);
        if (d && d.weight > 0) {
          let dispX = (d.dx / d.weight) * step;
          let dispY = (d.dy / d.weight) * step;
          
          const dispMag = Math.sqrt(dispX * dispX + dispY * dispY);
          if (dispMag > MAX_DISPLACEMENT) {
            dispX = (dispX / dispMag) * MAX_DISPLACEMENT;
            dispY = (dispY / dispMag) * MAX_DISPLACEMENT;
          }
          
          if (isValidNumber(dispX) && isValidNumber(dispY)) {
            n.x += dispX;
            n.y += dispY;
          }
        }
        ensureValidCoords(n);
      }
      
      // 碰撞检测
      for (let i = 0; i < ns.length; i++) {
        for (let j = i + 1; j < ns.length; j++) {
          ensureValidCoords(ns[i]);
          ensureValidCoords(ns[j]);
          
          const dx = ns[j].x - ns[i].x;
          const dy = ns[j].y - ns[i].y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < MIN_NODE_SPACING) {
            const overlap = (MIN_NODE_SPACING - d) / 2;
            const pushX = (dx / d) * overlap;
            const pushY = (dy / d) * overlap;
            if (isValidNumber(pushX) && isValidNumber(pushY)) {
              ns[i].x -= pushX;
              ns[i].y -= pushY;
              ns[j].x += pushX;
              ns[j].y += pushY;
            }
          }
        }
      }
      
      if (iter > 50 && totalStress < 0.01) break;
    }
    
    // ========== 后处理 ==========
    if (startNode && endNode) {
      ensureValidCoords(startNode);
      ensureValidCoords(endNode);
      
      const dirX = endNode.x - startNode.x;
      
      if (dirX < 0) {
        const centerX = (startNode.x + endNode.x) / 2;
        for (const n of ns) {
          n.x = 2 * centerX - n.x;
          ensureValidCoords(n);
        }
      }
    }
    
    // 居中处理
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const n of ns) {
      ensureValidCoords(n);
      minX = Math.min(minX, n.x);
      maxX = Math.max(maxX, n.x);
      minY = Math.min(minY, n.y);
      maxY = Math.max(maxY, n.y);
    }
    
    if (!isValidNumber(minX)) minX = 0;
    if (!isValidNumber(maxX)) maxX = 100;
    if (!isValidNumber(minY)) minY = 0;
    if (!isValidNumber(maxY)) maxY = 100;
    
    const centerX = (minX + maxX) / 2;
    const centerY = (minY + maxY) / 2;
    for (const n of ns) {
      n.x -= centerX;
      n.y -= centerY;
      ensureValidCoords(n);
    }
    
    // 最终碰撞修正
    for (let pass = 0; pass < 10; pass++) {
      for (let i = 0; i < ns.length; i++) {
        for (let j = i + 1; j < ns.length; j++) {
          ensureValidCoords(ns[i]);
          ensureValidCoords(ns[j]);
          
          const dx = ns[j].x - ns[i].x;
          const dy = ns[j].y - ns[i].y;
          const d = Math.sqrt(dx * dx + dy * dy) || 1;
          if (d < MIN_NODE_SPACING) {
            const overlap = (MIN_NODE_SPACING - d) / 2;
            const pushX = (dx / d) * overlap;
            const pushY = (dy / d) * overlap;
            if (isValidNumber(pushX) && isValidNumber(pushY)) {
              ns[i].x -= pushX;
              ns[i].y -= pushY;
              ns[j].x += pushX;
              ns[j].y += pushY;
            }
          }
        }
      }
    }
    
    for (const n of ns) {
      ensureValidCoords(n);
    }
    
    startNode._isStart = true;
    if (endNode) endNode._isEnd = true;
    
    // 渲染
    window.FlowNodes.render();
    window.FlowEdges.updateEdges();
    window.FlowViewport.fitView();
    if (S.onSaveAll) S.onSaveAll();
  }
  
  /**
   * 显示距离统计信息
   */
  function logDistanceStats() {
    const mapData = S.getMapData();
    console.group('🗺️ 地图距离统计');
    
    let totalDist = 0;
    const distances = [];
    
    for (const e of mapData.edges) {
      const dist = e.distance || 10;
      distances.push({ edge: `${e.source} → ${e.target}`, distance: dist, terrain: e.terrain || 'unknown' });
      totalDist += dist;
    }
    
    console.table(distances);
    console.log(`总路径距离: ${totalDist} km`);
    console.log(`平均边距离: ${(totalDist / (mapData.edges.length || 1)).toFixed(1)} km`);
    console.groupEnd();
    
    return distances;
  }
  
  return {
    isValidNumber,
    clampCoord,
    ensureValidCoords,
    autoLayout,
    logDistanceStats
  };
})();

window.FlowLayout = FlowLayout;