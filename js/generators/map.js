/**
 * DND 图谱地图 - 地图生成模块
 * 处理传统地图生成和节点扩展
 */

const GenMap = (() => {
  const { $, slugId, safeJsonParseFromText, showToast } = window.AppUtils;
  const { VALID_NODE_TYPES, MAX_STRING_LENGTH } = window.AppConfig;
  const { buildSystemPromptForGraph } = window.AppPrompts;
  const { callChatCompletions } = window.AIService;
  
  /**
   * 传统地图生成
   */
  async function generateNewMap() {
    const { MapData, FlowEngine } = window;
    
    const btnLegacyGen = $('btnLegacyGen');
    const btnExpand = $('btnExpand');
    const style = $('style');
    const scope = $('scope');
    const density = $('density');
    const campaign = $('campaign');
    const prompt = $('prompt');
    
    if (btnLegacyGen) btnLegacyGen.disabled = true;
    if (btnExpand) btnExpand.disabled = true;
    
    try {
      const user = `Task: Generate a DND interactive travel/plot map as JSON.
style=${style?.value || 'dark'}, scope=${scope?.value || 'region'}, targetNodes=18, density=${density?.value || 'mid'}

Campaign:
${campaign?.value?.trim() || ''}

Extra:
${prompt?.value?.trim() || ''}`;
      
      const resp = await callChatCompletions([
        { role:"system", content: buildSystemPromptForGraph() }, 
        { role:"user", content: user }
      ]);
      
      const text = resp?.choices?.[0]?.message?.content ?? "";
      const obj = safeJsonParseFromText(text);
      const norm = MapData.normalizeGraphJson(obj);
      
      if (!norm) throw new Error("AI 返回 JSON 不符合 schema");
      
      MapData.mapData = { 
        version: 3, 
        title: norm.title, 
        style: style?.value || 'dark', 
        scope: scope?.value || 'region', 
        createdAt: new Date().toISOString(), 
        nodes: norm.nodes, 
        edges: norm.edges 
      };
      
      MapData.selectedNodeId = null;
      MapData.clearSelection();
      if (window.NodeMiniState) window.NodeMiniState.close();
      
      // 渲染地图和边
      FlowEngine.render();
      FlowEngine.updateEdges();
      FlowEngine.autoLayout();
      FlowEngine.updateEdges();
      FlowEngine.updateMinimap();
      
      // 聚焦到起点并放大
      FlowEngine.focusOnStart(1.2);
      
      MapData.saveImmediate();
      
      showToast(`地图生成成功：${norm.nodes.length}个节点`, "success");
    } catch(e) { 
      showToast(String(e.message || e), "error"); 
    } finally { 
      if (btnLegacyGen) btnLegacyGen.disabled = false; 
      if (btnExpand) btnExpand.disabled = false; 
    }
  }
  
  /**
   * 扩展选中节点
   */
  async function expandSelected() {
    const { MapData, FlowEngine, NodeMiniState, GenUtils } = window;
    const { normalizeEdgeDistance } = GenUtils;
    
    if (!MapData.selectedNodeId) { 
      showToast("请先选中一个节点", "warning"); 
      return; 
    }
    
    const btnExpand = $('btnExpand');
    if (btnExpand) btnExpand.disabled = true;
    
    try {
      const style = $('style');
      const scope = $('scope');
      const density = $('density');
      const campaign = $('campaign');
      const prompt = $('prompt');
      
      const selected = MapData.mapData.nodes.find(n => n.id === MapData.selectedNodeId);
      const nodesCompact = MapData.mapData.nodes.map(n => ({ 
        id:n.id, name:n.name, type:n.type, discovered:!!n.discovered, summary:n.summary 
      }));
      const edgesCompact = MapData.mapData.edges.map(e => ({ 
        source:e.source, target:e.target, label:e.label 
      }));
      
      const user = `Task: Expand around the selected node "${selected.name}" (id: ${selected.id}). You MUST add 2-8 NEW nodes that connect to the selected node.
IMPORTANT: Each new node MUST have at least one edge connecting it to the selected node (id: "${selected.id}") or to another new node that connects to it.
In the edges array, you MUST include edges that connect the NEW nodes to the selected node "${selected.id}".

EDGE FORMAT - Each edge MUST include distance and terrain:
{
  "source": "node_id",
  "target": "node_id",
  "label": "path description",
  "distance": 10,  // distance in leagues (1 league ≈ 5km), range 1-100
  "terrain": "trail"  // one of: road, trail, wilderness, river, sea, underground, portal
}

Terrain types and their meaning:
- road: well-maintained road, fastest travel
- trail: dirt path or small road
- wilderness: cross-country, forest, hills - slower travel
- river: travel by river or along riverbank
- sea: ocean or lake travel by boat
- underground: cave, dungeon, underground passage
- portal: magical teleportation (distance can be 0)

style=${style?.value || 'dark'}, scope=${scope?.value || 'region'}, density=${density?.value || 'mid'}
Selected: ${JSON.stringify(selected, null, 2)}

Existing nodes (DO NOT include these in your response, only add NEW nodes):
${JSON.stringify(nodesCompact, null, 2)}
Existing edges:
${JSON.stringify(edgesCompact, null, 2)}

Campaign:
${campaign?.value?.trim() || ''}

Extra:
${prompt?.value?.trim() || ''}`;
      
      const resp = await callChatCompletions([
        { role:"system", content: buildSystemPromptForGraph() }, 
        { role:"user", content: user }
      ]);
      
      const text = resp?.choices?.[0]?.message?.content ?? "";
      const obj = safeJsonParseFromText(text);
      
      if (!obj || !Array.isArray(obj.nodes)) throw new Error("AI 返回 JSON 不符合 schema");
      
      const existingNodeIds = new Set(MapData.mapData.nodes.map(n => n.id));
      const newNodeIds = [];
      let addedCount = 0;
      
      for (const raw of obj.nodes) {
        if (!raw || typeof raw !== 'object') continue;
        let nid = slugId(raw.id);
        if (!nid || existingNodeIds.has(nid)) continue;
        
        const type = VALID_NODE_TYPES.includes(raw.type) ? raw.type : "poi";
        const newNode = {
          id: nid,
          name: String(raw.name || nid).trim().slice(0, MAX_STRING_LENGTH.name),
          type,
          x: 0,
          y: 0,
          discovered: !!raw.discovered,
          summary: String(raw.summary || "").trim(),
          secrets: String(raw.secrets || "").trim(),
          detailMap: ""
        };
        
        MapData.mapData.nodes.push(newNode);
        existingNodeIds.add(nid);
        newNodeIds.push(nid);
        addedCount++;
      }
      
      const edgeKeys = new Set(MapData.mapData.edges.map(e => `${e.source}::${e.target}`));
      const rawEdges = Array.isArray(obj.edges) ? obj.edges : [];
      
      // 构建节点映射以便查找节点信息
      const allNodeById = new Map(MapData.mapData.nodes.map(n => [n.id, n]));
      
      for (const raw of rawEdges) {
        if (!raw || typeof raw !== 'object') continue;
        const s = slugId(raw.source);
        const t = slugId(raw.target);
        if (!existingNodeIds.has(s) || !existingNodeIds.has(t) || s === t) continue;
        
        const k = `${s}::${t}`;
        const kReverse = `${t}::${s}`;
        if (!edgeKeys.has(k) && !edgeKeys.has(kReverse)) {
          // 传递节点信息以获得更真实的距离估算
          const sourceNode = allNodeById.get(s);
          const targetNode = allNodeById.get(t);
          const distInfo = normalizeEdgeDistance({
            distance: raw.distance || raw.d,
            terrain: raw.terrain || raw.t
          }, sourceNode, targetNode);
          
          MapData.mapData.edges.push({
            id: "e_" + s + "_" + t + "_" + Math.random().toString(16).slice(2,6),
            source: s,
            target: t,
            label: String(raw.label || "").trim().slice(0, MAX_STRING_LENGTH.label),
            distance: distInfo.distance,
            terrain: distInfo.terrain
          });
          edgeKeys.add(k);
        }
      }
      
      // 确保新节点连通
      const connectedToSelected = new Set();
      connectedToSelected.add(MapData.selectedNodeId);
      
      let changed = true;
      while (changed) {
        changed = false;
        for (const e of MapData.mapData.edges) {
          if (connectedToSelected.has(e.source) && !connectedToSelected.has(e.target)) {
            connectedToSelected.add(e.target);
            changed = true;
          }
          if (connectedToSelected.has(e.target) && !connectedToSelected.has(e.source)) {
            connectedToSelected.add(e.source);
            changed = true;
          }
        }
      }
      
      for (const nid of newNodeIds) {
        if (!connectedToSelected.has(nid)) {
          const targetNode = MapData.mapData.nodes.find(n => n.id === nid);
          const sourceNode = MapData.mapData.nodes.find(n => n.id === MapData.selectedNodeId);
          const nodeType = targetNode?.type || 'poi';
          const sourceType = sourceNode?.type || 'poi';
          
          // 使用 GenUtils 推断地形
          let terrain;
          if (window.GenUtils && typeof window.GenUtils.inferTerrainFromNodes === 'function') {
            terrain = window.GenUtils.inferTerrainFromNodes(sourceType, nodeType);
          } else {
            terrain = 'trail';
            if (['dungeon', 'mine', 'ruins'].includes(nodeType)) {
              terrain = 'underground';
            } else if (['port', 'lake', 'ocean'].includes(nodeType)) {
              terrain = 'sea';
            } else if (['city', 'town', 'village'].includes(nodeType)) {
              terrain = 'road';
            } else if (['forest', 'swamp', 'mountain', 'wilderness'].includes(nodeType)) {
              terrain = 'wilderness';
            }
          }
          
          // 传递节点信息以获得更真实的距离估算
          const distInfo = normalizeEdgeDistance({ terrain, distance: null }, sourceNode, targetNode);
          
          // 使用 GenUtils 生成转场描述
          let label = "路径";
          if (window.GenUtils && typeof window.GenUtils.generateTransitionLabel === 'function') {
            label = window.GenUtils.generateTransitionLabel(sourceNode, targetNode, terrain);
          }
          
          const newEdge = {
            id: `e_${MapData.selectedNodeId}_${nid}_exp`,
            source: MapData.selectedNodeId,
            target: nid,
            label: label,
            distance: distInfo.distance,
            terrain: distInfo.terrain
          };
          MapData.mapData.edges.push(newEdge);
          edgeKeys.add(`${MapData.selectedNodeId}::${nid}`);
          connectedToSelected.add(nid);
        }
      }
      
      // 计算新节点位置
      if (newNodeIds.length > 0) {
        const baseX = selected.x || 0;
        const baseY = selected.y || 0;
        const targetEdgeLength = 260;
        const minNodeSpacing = 200;
        
        let radius;
        if (newNodeIds.length <= 2) {
          radius = targetEdgeLength;
        } else {
          const circumference = newNodeIds.length * minNodeSpacing;
          radius = Math.max(targetEdgeLength, circumference / (2 * Math.PI));
        }
        
        const angleStep = (2 * Math.PI) / newNodeIds.length;
        let startAngle = Math.random() * Math.PI * 2;
        
        const existingAngles = [];
        for (const existing of MapData.mapData.nodes) {
          if (existing.id === selected.id) continue;
          const dx = existing.x - baseX;
          const dy = existing.y - baseY;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < radius * 1.5) {
            existingAngles.push(Math.atan2(dy, dx));
          }
        }
        
        if (existingAngles.length > 0) {
          existingAngles.sort((a, b) => a - b);
          let maxGap = 0, bestAngle = startAngle;
          for (let i = 0; i < existingAngles.length; i++) {
            const nextIdx = (i + 1) % existingAngles.length;
            let gap = existingAngles[nextIdx] - existingAngles[i];
            if (nextIdx === 0) gap += 2 * Math.PI;
            if (gap > maxGap) {
              maxGap = gap;
              bestAngle = existingAngles[i] + gap / 2;
            }
          }
          startAngle = bestAngle;
        }
        
        newNodeIds.forEach((nid, i) => {
          const n = MapData.mapData.nodes.find(x => x.id === nid);
          if (n) {
            const angle = startAngle + i * angleStep;
            let newX = baseX + Math.cos(angle) * radius;
            let newY = baseY + Math.sin(angle) * radius;
            
            let attempts = 0;
            while (attempts < 15) {
              let hasCollision = false;
              let closestDist = Infinity;
              let pushDirX = 0, pushDirY = 0;
              
              for (const existing of MapData.mapData.nodes) {
                if (existing.id === nid) continue;
                const dx = newX - existing.x;
                const dy = newY - existing.y;
                const dist = Math.sqrt(dx*dx + dy*dy);
                if (dist < minNodeSpacing && dist < closestDist) {
                  closestDist = dist;
                  if (dist > 0) {
                    pushDirX = dx / dist;
                    pushDirY = dy / dist;
                  } else {
                    const randAngle = Math.random() * Math.PI * 2;
                    pushDirX = Math.cos(randAngle);
                    pushDirY = Math.sin(randAngle);
                  }
                  hasCollision = true;
                }
              }
              
              if (!hasCollision) break;
              
              const pushDist = minNodeSpacing - closestDist + 30;
              newX += pushDirX * pushDist;
              newY += pushDirY * pushDist;
              attempts++;
            }
            
            n.x = newX;
            n.y = newY;
          }
        });
      }
      
      MapData.mapData.title = obj.title || MapData.mapData.title;
      
      FlowEngine.render();
      FlowEngine.updateMinimap();
      MapData.saveAll();
      
      if (NodeMiniState?.open && NodeMiniState?.nodeId) {
        window.UIHandlers?.openNodeMiniFor(NodeMiniState.nodeId, true);
      }
      
      showToast(`扩展成功：新增${addedCount}个节点`, "success");
    } catch(e) { 
      showToast(String(e.message || e), "error"); 
    } finally { 
      if (btnExpand) btnExpand.disabled = false; 
    }
  }
  
  /**
   * 重新生成地图（保留设定）
   */
  async function regenerateMap() {
    const { MapData, GenQuestline } = window;
    
    if (!confirm("重新生成将清除当前地图的所有节点和连接，但保留战役设定和AI配置。\n\n确定要继续吗？")) {
      return;
    }
    
    const isQuestFirst = $('genModeQuestFirst')?.checked;
    
    if (isQuestFirst) {
      await GenQuestline.generateQuestlines();
      if (MapData.currentQuestlines) {
        await GenQuestline.generateMapFromQuestlines();
      }
    } else {
      await GenQuestline.generateNodesFirst();
      const tempData = GenQuestline.getTempData();
      if (tempData.tempGeneratedNodes && tempData.tempGeneratedNodes.length > 0) {
        await GenQuestline.generateQuestsFromNodes();
        await GenQuestline.applyQuestsToNodes();
      }
    }
    
    showToast("地图已重新生成", "success");
  }
  
  return {
    generateNewMap,
    expandSelected,
    regenerateMap
  };
})();

window.GenMap = GenMap;