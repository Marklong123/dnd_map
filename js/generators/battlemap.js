/**
 * DND 图谱地图 - 战斗地图生成模块
 * 处理节点战斗地图的AI生成
 */

const GenBattleMap = (() => {
  const { $, clampNum, safeJsonParseFromText, showToast } = window.AppUtils;
  const { callChatCompletions } = window.AIService;
  const { buildSystemPromptForBattleMap } = window.AppPrompts;
  
  // 实体有效类型
  const BM_ENT_KINDS = ['entrance', 'exit', 'npc', 'enemy', 'player', 'item', 'treasure', 'trap', 'poi', 'furniture', 'wall'];
  
  /**
   * 规范化战斗地图JSON（网格战斗地图）
   * @param {Object} obj - 原始JSON对象
   * @returns {Object|null} 规范化后的战斗地图数据
   */
  function normalizeBattleMapJson(obj) {
    if (!obj || typeof obj !== 'object') return null;
    
    const gridPx = clampNum(obj.gridPx, 48);
    const worldMeters = clampNum(obj.worldMeters, 18);
    const subdiv = clampNum(obj.subdiv, 2);
    
    const out = {
      cellMeters: 1.5,
      gridPx: Math.max(32, Math.min(80, Math.round(gridPx))),
      subdiv: Math.max(1, Math.min(4, Math.round(subdiv))),
      worldMeters: Math.max(8, Math.min(30, Math.round(worldMeters))),
      nodes: [],
      ents: []
    };
    
    const entsArr = Array.isArray(obj.ents) ? obj.ents : [];
    const seen = new Set();
    
    for (const raw of entsArr) {
      if (!raw || typeof raw !== 'object') continue;
      
      let id = String(raw.id || `ent_${Math.random().toString(16).slice(2,8)}`);
      if (seen.has(id)) id = id + '_' + Math.random().toString(16).slice(2,4);
      seen.add(id);
      
      const kind = BM_ENT_KINDS.includes(raw.kind) ? raw.kind : 'poi';
      
      out.ents.push({
        id,
        kind,
        name: String(raw.name || '').trim().slice(0, 50) || kind,
        desc: String(raw.desc || '').trim().slice(0, 300),
        xM: Math.max(0.5, Math.min(out.worldMeters - 0.5, clampNum(raw.xM, 1))),
        yM: Math.max(0.5, Math.min(out.worldMeters - 0.5, clampNum(raw.yM, 1))),
        wM: Math.max(0.5, Math.min(5, clampNum(raw.wM, 1))),
        hM: Math.max(0.5, Math.min(5, clampNum(raw.hM, 1))),
        drag: true,
        click: true
      });
    }
    
    // 确保至少有入口
    if (!out.ents.some(e => e.kind === 'entrance')) {
      out.ents.unshift({
        id: 'entrance_1',
        kind: 'entrance',
        name: '入口',
        desc: '场景入口',
        xM: 1,
        yM: out.worldMeters / 2,
        wM: 1,
        hM: 1,
        drag: true,
        click: true
      });
    }
    
    if (!out.ents.length) return null;
    return out;
  }
  
  /**
   * 确保NPC出现在小地图上（防止重复添加）
   * @param {Object} battleMap - 战斗地图数据
   * @param {Array} npcs - 节点关联的NPC列表
   * @returns {Object} 更新后的战斗地图
   */
  function ensureNPCsInBattleMap(battleMap, npcs) {
    if (!npcs || npcs.length === 0) return battleMap;
    
    // 收集已存在的NPC信息（通过npcId或name匹配）
    const existingNpcIds = new Set();
    const existingNpcNames = new Set();
    
    for (const ent of battleMap.ents) {
      if (ent.kind === 'npc') {
        if (ent.npcId) {
          existingNpcIds.add(ent.npcId);
        }
        if (ent.name) {
          existingNpcNames.add(ent.name.toLowerCase().trim());
        }
      }
    }
    
    // 为AI生成的NPC实体补充npcId字段（通过名称匹配）
    for (const ent of battleMap.ents) {
      if (ent.kind === 'npc' && !ent.npcId && ent.name) {
        const matchingNpc = npcs.find(npc =>
          npc.name.toLowerCase().trim() === ent.name.toLowerCase().trim()
        );
        if (matchingNpc) {
          ent.npcId = matchingNpc.id;
          existingNpcIds.add(matchingNpc.id);
        }
      }
    }
    
    let yOffset = 2;
    for (const npc of npcs) {
      // 检查是否已存在（通过ID或名称）
      const npcNameLower = npc.name.toLowerCase().trim();
      if (existingNpcIds.has(npc.id) || existingNpcNames.has(npcNameLower)) {
        continue;
      }
      
      // 为缺失的NPC创建实体
      battleMap.ents.push({
        id: `npc_${npc.id}`,
        kind: 'npc',
        name: npc.name,
        desc: `${npc.title || npc.class || ''} - ${npc.race || ''}`,
        xM: 3 + (yOffset % 3) * 2,
        yM: yOffset,
        wM: 1,
        hM: 1,
        drag: true,
        click: true,
        npcId: npc.id  // 关联到NPC数据
      });
      yOffset += 2;
    }
    
    return battleMap;
  }
  
  /**
   * 关联任务步骤到小地图实体
   * @param {Object} battleMap - 战斗地图数据
   * @param {Array} quests - 相关任务列表
   * @param {string} nodeId - 节点ID
   * @returns {Object} 更新后的战斗地图
   */
  function linkQuestStepsToEntities(battleMap, quests, nodeId) {
    if (!quests || quests.length === 0) return battleMap;
    
    // 为每个任务目标创建或标记POI
    let poiCount = 0;
    for (const quest of quests) {
      const existingPoi = battleMap.ents.find(e =>
        e.name?.includes(quest.stepName) || e.desc?.includes(quest.objective)
      );
      
      if (!existingPoi && poiCount < 3) { // 限制自动创建的POI数量
        battleMap.ents.push({
          id: `quest_poi_${poiCount}`,
          kind: 'poi',
          name: quest.stepName || '任务目标',
          desc: quest.objective || quest.chainName,
          xM: 8 + poiCount * 2,
          yM: 5,
          wM: 1,
          hM: 1,
          drag: true,
          click: true,
          questChainName: quest.chainName,
          questStepName: quest.stepName
        });
        poiCount++;
      } else if (existingPoi) {
        // 标记现有实体与任务的关联
        existingPoi.questChainName = quest.chainName;
        existingPoi.questStepName = quest.stepName;
      }
    }
    
    return battleMap;
  }
  
  /**
   * 生成节点战斗地图
   */
  async function generateNodeBattleMap() {
    const { MapData, BattleMap } = window;
    const nid = window.NodeMiniState?.nodeId || MapData.selectedNodeId;
    
    if (!nid) {
      showToast("请先点击一个节点打开小窗", "warning");
      return;
    }
    
    const n = MapData.mapData.nodes.find(x => x.id === nid);
    if (!n) return;
    
    const btnNodeMiniGenBM = $('btnNodeMiniGenBM');
    if (btnNodeMiniGenBM) btnNodeMiniGenBM.disabled = true;
    
    try {
      const style = $('style');
      const scope = $('scope');
      const campaign = $('campaign');
      
      // 获取该节点关联的NPC
      const nodeNpcs = (MapData.mapData.npcs || []).filter(npc => npc.location === nid);
      const npcInfo = nodeNpcs.length > 0
        ? `\nNPCs at this location: ${JSON.stringify(nodeNpcs.map(npc => ({id: npc.id, name: npc.name, title: npc.title || npc.class})), null, 2)}`
        : '';
      
      // 获取该节点关联的任务步骤
      const questChains = MapData.mapData.detailedQuestChains || [];
      const relatedQuests = [];
      for (const chain of questChains) {
        for (const step of (chain.steps || [])) {
          if (step.locationId === nid || step.location?.includes(n.name)) {
            relatedQuests.push({ chainName: chain.name, stepName: step.name, objective: step.objective });
          }
        }
      }
      const questInfo = relatedQuests.length > 0
        ? `\nQuest objectives here: ${JSON.stringify(relatedQuests, null, 2)}`
        : '';
      
      const user = `Task: Generate a small playable battle map as JSON for this node.
Style: ${style?.value || 'dark'}
Scope: ${scope?.value || 'region'}
Campaign: ${campaign?.value?.trim() || ''}
Node: ${JSON.stringify({id:n.id, name:n.name, type:n.type, summary:n.summary, secrets:n.secrets, intel:n.intel||''}, null, 2)}
${npcInfo}
${questInfo}

IMPORTANT:
- If there are NPCs at this location, you MUST include them as entities (kind: "npc") in the battle map.
- If there are quest objectives, create appropriate entities (like items, treasures, or poi) for them.
- Each NPC entity should have a "npcId" field matching the NPC's id for cross-reference.

Output strict JSON only.`;
      
      const resp = await callChatCompletions([
        { role: "system", content: buildSystemPromptForBattleMap() },
        { role: "user", content: user }
      ], "node");
      
      const text = resp?.choices?.[0]?.message?.content ?? "";
      const obj = safeJsonParseFromText(text);
      let battleMap = normalizeBattleMapJson(obj);
      
      if (!battleMap) throw new Error("AI 输出不符合 battleMap JSON 结构");
      
      // 确保NPC出现在小地图上（即使AI没有生成）
      battleMap = ensureNPCsInBattleMap(battleMap, nodeNpcs);
      
      // 关联任务步骤到实体
      battleMap = linkQuestStepsToEntities(battleMap, relatedQuests, nid);
      
      n.battleMap = battleMap;
      BattleMap.load(n.id);
      MapData.saveImmediate();
      showToast(`小地图生成成功，包含 ${nodeNpcs.length} 个NPC`, "success");
    } catch(e) {
      showToast(String(e.message || e), "error");
    } finally {
      if (btnNodeMiniGenBM) btnNodeMiniGenBM.disabled = false;
    }
  }
  
  /**
   * 生成单个节点的战斗地图（内部函数）
   * @param {Object} node - 节点对象
   * @param {string} apiEndpoint - API端点
   */
  async function generateSingleNodeBattleMap(node, apiEndpoint = 'node') {
    const { MapData } = window;
    
    const style = $('style');
    const scope = $('scope');
    const campaign = $('campaign');
    
    // 获取该节点关联的NPC
    const nodeNpcs = (MapData.mapData.npcs || []).filter(npc => npc.location === node.id);
    const npcInfo = nodeNpcs.length > 0
      ? `\nNPCs at this location: ${JSON.stringify(nodeNpcs.map(npc => ({id: npc.id, name: npc.name, title: npc.title || npc.class})), null, 2)}`
      : '';
    
    // 获取该节点关联的任务步骤
    const questChains = MapData.mapData.detailedQuestChains || [];
    const relatedQuests = [];
    for (const chain of questChains) {
      for (const step of (chain.steps || [])) {
        if (step.locationId === node.id || step.location?.includes(node.name)) {
          relatedQuests.push({ chainName: chain.name, stepName: step.name, objective: step.objective });
        }
      }
    }
    const questInfo = relatedQuests.length > 0
      ? `\nQuest objectives here: ${JSON.stringify(relatedQuests, null, 2)}`
      : '';
    
    const user = `Task: Generate a small playable battle map as JSON for this node.
Style: ${style?.value || 'dark'}
Scope: ${scope?.value || 'region'}
Campaign: ${campaign?.value?.trim() || ''}
Node: ${JSON.stringify({id: node.id, name: node.name, type: node.type, summary: node.summary, secrets: node.secrets, intel: node.intel || ''}, null, 2)}
${npcInfo}
${questInfo}

IMPORTANT:
- If there are NPCs at this location, you MUST include them as entities (kind: "npc") in the battle map.
- If there are quest objectives, create appropriate entities (like items, treasures, or poi) for them.
- Each NPC entity should have a "npcId" field matching the NPC's id for cross-reference.

Output strict JSON only.`;
    
    const resp = await callChatCompletions([
      { role: "system", content: buildSystemPromptForBattleMap() },
      { role: "user", content: user }
    ], apiEndpoint);
    
    const text = resp?.choices?.[0]?.message?.content ?? "";
    const obj = safeJsonParseFromText(text);
    let battleMap = normalizeBattleMapJson(obj);
    
    if (!battleMap) throw new Error("AI 输出不符合 battleMap JSON 结构");
    
    // 确保NPC出现在小地图上（即使AI没有生成）
    battleMap = ensureNPCsInBattleMap(battleMap, nodeNpcs);
    
    // 关联任务步骤到实体
    battleMap = linkQuestStepsToEntities(battleMap, relatedQuests, node.id);
    
    node.battleMap = battleMap;
  }
  
  /**
   * 批量生成所有节点的战斗地图（支持并发选择）
   */
  async function generateAllBattleMaps() {
    const { MapData, AIService, GenProgress } = window;
    const { getConcurrencySettings, asyncPool } = window.GenUtils;
    
    const nodes = MapData.mapData.nodes || [];
    
    if (nodes.length === 0) {
      showToast("没有可用的节点", "warning");
      return;
    }
    
    const btnGenAllBattleMaps = $("btnGenAllBattleMaps");
    if (btnGenAllBattleMaps) btnGenAllBattleMaps.disabled = true;
    
    // 获取并发设置
    const concurrencySettings = getConcurrencySettings();
    const useConcurrency = concurrencySettings.enableBattleMap && concurrencySettings.concurrencyLimit > 1;
    const { concurrencyLimit, apiEndpoint, respectRpm } = concurrencySettings;
    
    const total = nodes.length;
    const apiName = apiEndpoint === 'main' ? '主API' : '子API';
    const modeLabel = useConcurrency ? '并发生成战斗地图' : '顺序生成战斗地图';
    
    GenProgress.show(modeLabel, {
      total: total,
      cancellable: true,
      onCancel: () => {}
    });
    
    const modeDesc = useConcurrency
      ? `${total}个节点 × ${concurrencyLimit}并发 | ${apiName}${respectRpm ? ' [遵循RPM]' : ''}`
      : `${total}个节点 × 顺序执行 | ${apiName}`;
    GenProgress.setSubStage(modeDesc);
    
    let successCount = 0;
    let failedCount = 0;
    
    try {
      const effectiveConcurrency = useConcurrency ? concurrencyLimit : 1;
      
      await asyncPool(effectiveConcurrency, nodes, async (node, index) => {
        // 检查是否取消
        if (GenProgress.isCancelled()) {
          return;
        }
        
        // 如果需要遵循RPM限制，在请求前等待
        if (respectRpm) {
          await AIService.RateLimiter.waitForSlot(apiEndpoint);
        }
        
        try {
          await generateSingleNodeBattleMap(node, apiEndpoint);
          successCount++;
          GenProgress.updateBatch(successCount + failedCount, failedCount, `✓ ${node.name}`);
        } catch (e) {
          console.warn(`生成 ${node.name} 战斗地图失败:`, e);
          failedCount++;
          
          const parsed = AIService.parseError ? AIService.parseError(e) : { title: String(e) };
          GenProgress.setSubStage(`⚠ ${node.name}: ${parsed.title}`);
        }
        
        // 定期保存
        if ((successCount + failedCount) % 3 === 0) {
          MapData.saveImmediate();
        }
      });
      
      // 检查是否被取消
      if (GenProgress.isCancelled()) {
        GenProgress.error('用户取消了操作');
        return;
      }
      
      // 最终保存
      MapData.saveImmediate();
      
      const concurrencyDesc = useConcurrency ? `${apiName}×${concurrencyLimit}并发` : '顺序执行';
      GenProgress.success(`战斗地图生成完成！成功 ${successCount} 个，失败 ${failedCount} 个（${concurrencyDesc}）`);
      showToast(`战斗地图生成完成：${successCount}/${total}（${concurrencyDesc}）`, "success");
      
      // 更新战斗地图计数
      updateBattleMapCount();
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
    } finally {
      if (btnGenAllBattleMaps) btnGenAllBattleMaps.disabled = false;
    }
  }
  
  /**
   * 更新战斗地图计数
   * @returns {number} 战斗地图数量
   */
  function updateBattleMapCount() {
    const { MapData } = window;
    const nodes = MapData.mapData?.nodes || [];
    const count = nodes.filter(n => n.battleMap && n.battleMap.ents && n.battleMap.ents.length > 0).length;
    
    const badge = $('battleMapCountBadge');
    if (badge) badge.textContent = count.toString();
    
    return count;
  }
  
  return {
    normalizeBattleMapJson,
    ensureNPCsInBattleMap,
    linkQuestStepsToEntities,
    generateNodeBattleMap,
    generateSingleNodeBattleMap,
    generateAllBattleMaps,
    updateBattleMapCount
  };
})();

window.GenBattleMap = GenBattleMap;