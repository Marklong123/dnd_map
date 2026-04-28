/**
 * DND 图谱地图 - 任务线生成模块
 * 处理任务线框架和详细任务链的AI生成
 */

const GenQuestline = (() => {
  const { $, safeJsonParseFromText, showToast, slugId } = window.AppUtils;
  const { VALID_NODE_TYPES, MAX_STRING_LENGTH } = window.AppConfig;
  const { buildQuestlineSysPrompt, buildMapFromQuestsPrompt, buildNodesFirstPrompt, buildQuestsFromNodesPrompt, buildDetailedQuestChainPrompt, buildRuleSystemContext } = window.AppPrompts;
  const { callChatCompletions } = window.AIService;
  
  // 临时存储先生成的节点（用于"先节点后任务"模式）
  let tempGeneratedNodes = null;
  let tempGeneratedEdges = null;
  let tempMapTitle = "";
  
  /**
   * 生成任务线
   */
  async function generateQuestlines() {
    const { GenProgress } = window;
    
    const campaign = $('campaign');
    const campaignText = campaign?.value?.trim();
    
    if (!campaignText) {
      showToast("请先输入战役/世界文本", "warning");
      return;
    }
    
    const mainQuestCount = $('mainQuestCount');
    const sideQuestCount = $('sideQuestCount');
    const allowNestedSide = $('allowNestedSide');
    const nestedSideDepth = $('nestedSideDepth');
    const style = $('style');
    const scope = $('scope');
    
    const mainCount = parseInt(mainQuestCount?.value || "5", 10);
    const sideCount = parseInt(sideQuestCount?.value || "3", 10);
    const allowNested = allowNestedSide?.checked || false;
    const depth = parseInt(nestedSideDepth?.value || "1", 10);
    
    const btnGenQuestlines = $('btnGenQuestlines');
    if (btnGenQuestlines) btnGenQuestlines.disabled = true;
    
    GenProgress.show('正在生成任务线...');
    GenProgress.update(10, '发送AI请求...');
    
    try {
      const nestedInstruction = allowNested
        ? `- 允许支线嵌套子支线，最大嵌套深度为 ${depth} 层
- 每条支线可以有0-2条子支线，子支线也可以继续嵌套（不超过深度限制）
- 子支线应该从父支线的某个阶段自然分叉出来`
        : `- 不生成子支线（subSideQuests数组留空）`;
      
      const ruleContext = buildRuleSystemContext();
      const userPrompt = `请为以下战役设定生成任务线结构。

${ruleContext}

【战役设定】
${campaignText}

【要求】
- 主线任务包含 ${mainCount} 个阶段
- 生成 ${sideCount} 条支线任务，每条支线1-3个阶段
${nestedInstruction}
- 风格：${style?.value || "dark"}
- 范围：${scope?.value || "region"}

请严格按照JSON格式输出。`;

      const resp = await callChatCompletions([
        { role: "system", content: buildQuestlineSysPrompt() },
        { role: "user", content: userPrompt }
      ]);
      
      const text = resp?.choices?.[0]?.message?.content ?? "";
      
      // 调试：记录AI返回的原始内容
      console.log('[generateQuestlines] AI返回内容长度:', text.length);
      console.log('[generateQuestlines] AI返回内容前500字符:', text.slice(0, 500));
      
      const questlines = safeJsonParseFromText(text);
      
      if (!questlines) {
        console.error('[generateQuestlines] JSON解析失败，原始内容:', text);
        throw new Error("AI返回的内容无法解析为JSON，请检查API配置或重试。");
      }
      
      if (!questlines.mainQuest) {
        console.error('[generateQuestlines] 返回的对象缺少mainQuest:', questlines);
        throw new Error("AI返回的任务线结构无效，缺少主线任务(mainQuest)。\n返回的数据结构: " + Object.keys(questlines).join(', '));
      }
      
      GenProgress.update(80, '解析任务线结构...');
      
      window.MapData.currentQuestlines = questlines;
      renderQuestlinePreview(questlines);
      
      const genStep1 = $('genStep1');
      const genStep2A = $('genStep2A');
      if (genStep1) genStep1.style.display = "none";
      if (genStep2A) genStep2A.style.display = "block";
      
      // 更新步骤指示器：步骤1完成，步骤2活跃
      GenProgress.updateStepIndicator(2, [1]);
      
      GenProgress.success(`任务线生成成功！\n主线: ${questlines.mainQuest?.stages?.length || 0}阶段\n支线: ${questlines.sideQuests?.length || 0}条`);
      showToast("任务线生成成功！请检查后生成地图", "success");
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
      showToast("生成任务线失败：" + String(e.message || e), "error");
    } finally {
      if (btnGenQuestlines) btnGenQuestlines.disabled = false;
    }
  }
  
  /**
   * 渲染任务线预览
   * @param {Object} questlines - 任务线数据
   * @param {string} containerId - 容器ID
   */
  function renderQuestlinePreview(questlines, containerId = 'questlinePreview') {
    const questlinePreview = $(containerId);
    if (!questlinePreview) return;
    
    let html = `<div style="font-weight:700;color:#3d2914;margin-bottom:8px;">📜 ${questlines.title || "战役任务线"}</div>`;
    
    if (questlines.mainQuest) {
      html += `<div style="margin-bottom:10px;">
        <div style="font-weight:600;color:#2d8a2d;">▶ 主线：${questlines.mainQuest.name}</div>
        <div class="tiny" style="margin-left:12px;color:#4a3728;">${questlines.mainQuest.description || ""}</div>
        <div style="margin-left:12px;margin-top:4px;">`;
      
      for (const stage of (questlines.mainQuest.stages || [])) {
        const nodeInfo = stage.nodeIds ? ` → ${stage.nodeIds.join(', ')}` : (stage.location ? ` [${stage.location}]` : '');
        html += `<div style="display:flex;align-items:center;gap:6px;margin:2px 0;">
          <span style="color:#60a5fa;">●</span>
          <span style="font-size:12px;color:#3d2914;">${stage.name}</span>
          <span class="tiny mono" style="color:#8b7355;">${nodeInfo}</span>
        </div>`;
      }
      html += `</div></div>`;
    }
    
    function renderSideQuest(sq, depth = 0) {
      const indent = 12 + depth * 16;
      const colors = ['#fbbf24', '#f472b6', '#a78bfa', '#22d3ee'];
      const color = colors[Math.min(depth, colors.length - 1)];
      const prefix = depth === 0 ? '◇' : '◆';
      const label = depth === 0 ? '支线' : `子支线(L${depth})`;
      
      let sqHtml = `<div style="margin-bottom:8px;margin-left:${depth * 8}px;">
        <div style="font-weight:600;color:${color};">${prefix} ${label}：${sq.name}</div>
        <div class="tiny" style="margin-left:${indent}px;color:#4a3728;">${sq.description || ""}</div>
        <div style="margin-left:${indent}px;margin-top:4px;">`;
      
      for (const stage of (sq.stages || [])) {
        const nodeInfo = stage.nodeIds ? ` → ${stage.nodeIds.join(', ')}` : (stage.location ? ` [${stage.location}]` : '');
        sqHtml += `<div style="display:flex;align-items:center;gap:6px;margin:2px 0;">
          <span style="color:${color};">○</span>
          <span style="font-size:12px;color:#3d2914;">${stage.name}</span>
          <span class="tiny mono" style="color:#8b7355;">${nodeInfo}</span>
        </div>`;
      }
      sqHtml += `</div>`;
      
      if (sq.subSideQuests && sq.subSideQuests.length > 0) {
        for (const subSq of sq.subSideQuests) {
          sqHtml += renderSideQuest(subSq, depth + 1);
        }
      }
      
      sqHtml += `</div>`;
      return sqHtml;
    }
    
    if (questlines.sideQuests && questlines.sideQuests.length > 0) {
      html += `<div style="margin-top:8px;">`;
      for (const sq of questlines.sideQuests) {
        html += renderSideQuest(sq, 0);
      }
      html += `</div>`;
    }
    
    questlinePreview.innerHTML = html;
  }
  
  /**
   * 根据任务线生成地图
   */
  async function generateMapFromQuestlines() {
    const { MapData, FlowEngine, GenProgress } = window;
    const { normalizeEdgeDistance, inferTerrainFromNodes, generateTransitionLabel } = window.GenUtils;
    
    const currentQuestlines = MapData.currentQuestlines;
    
    if (!currentQuestlines) {
      showToast("请先生成任务线", "warning");
      return;
    }
    
    const mainNodesPerStage = $('mainNodesPerStage');
    const sideNodesPerQuest = $('sideNodesPerQuest');
    const style = $('style');
    const scope = $('scope');
    const prompt = $('prompt');
    const campaign = $('campaign');
    
    const mainNPS = parseInt(mainNodesPerStage?.value || "2", 10);
    const sideNPQ = parseInt(sideNodesPerQuest?.value || "2", 10);
    const mainStageCount = currentQuestlines.mainQuest?.stages?.length || 5;
    
    const btnGenMapFromQuests = $('btnGenMapFromQuests');
    if (btnGenMapFromQuests) btnGenMapFromQuests.disabled = true;
    
    GenProgress.show('正在生成地图...');
    GenProgress.update(10, '根据任务线构建地图请求...');
    
    try {
      const stages = currentQuestlines.mainQuest?.stages?.map(s => s.id).join(',') || '';
      const sides = (currentQuestlines.sideQuests || []).map(sq =>
        sq.name + ':' + (sq.stages?.map(s => s.id).join('-') || '')
      ).join(';');
      
      const campaignBrief = (campaign?.value?.trim() || "").slice(0, 200);
      const userPrompt = `${currentQuestlines.title}
主线:${stages}(${mainStageCount}阶段,每阶段${mainNPS}节点)
支线:${sides}(每条${sideNPQ}节点)
战役背景:${campaignBrief}
${prompt?.value?.trim()||""}`;

      GenProgress.update(30, '等待AI响应...');
      
      const resp = await callChatCompletions([
        { role: "system", content: buildMapFromQuestsPrompt() },
        { role: "user", content: userPrompt }
      ]);
      
      GenProgress.update(70, '解析地图数据...');
      
      const text = resp?.choices?.[0]?.message?.content ?? "";
      const obj = safeJsonParseFromText(text);
      
      GenProgress.update(85, '构建节点和边...');
      
      const expanded = expandCompactMapJson(obj, currentQuestlines);
      if (!expanded) throw new Error("AI返回的地图JSON不符合schema");
      
      GenProgress.update(95, '应用自动布局...');
      
      MapData.mapData = {
        version: 3,
        title: expanded.title || currentQuestlines.title || "任务地图",
        style: style?.value || "dark",
        scope: scope?.value || "region",
        createdAt: new Date().toISOString(),
        nodes: expanded.nodes,
        edges: expanded.edges,
        questlines: currentQuestlines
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
      
      // 更新步骤指示器：所有步骤完成
      GenProgress.updateStepIndicator(3, [1, 2, 3]);
      
      GenProgress.success(`地图生成完成！\n节点: ${expanded.nodes.length}个\n连接: ${expanded.edges.length}条`);
      showToast(`地图生成成功：${expanded.nodes.length}个节点`, "success");
      
      if (window.UIHandlers) {
        window.UIHandlers.closeAllPanels();
      }
      
      // 重置步骤显示
      const genStep1 = $('genStep1');
      const genStep2A = $('genStep2A');
      if (genStep1) genStep1.style.display = "block";
      if (genStep2A) genStep2A.style.display = "none";
      
      // 3秒后重置步骤指示器
      setTimeout(() => GenProgress.updateStepIndicator(1, []), 3000);
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
      showToast("生成地图失败：" + String(e.message || e), "error");
    } finally {
      if (btnGenMapFromQuests) btnGenMapFromQuests.disabled = false;
    }
  }
  
  /**
   * 扩展精简格式地图JSON
   */
  function expandCompactMapJson(obj, questlines) {
    const { MapData } = window;
    const { normalizeEdgeDistance, inferTerrainFromNodes, generateTransitionLabel } = window.GenUtils;
    
    if (!obj || typeof obj !== 'object') return null;
    
    const isCompact = obj.t !== undefined || obj.n !== undefined;
    
    if (!isCompact) {
      return MapData.normalizeGraphJson(obj);
    }
    
    const title = obj.t || obj.title || "地图";
    const rawNodes = obj.n || [];
    const rawEdges = obj.e || [];
    
    if (!Array.isArray(rawNodes) || rawNodes.length === 0) return null;
    
    const stageDescMap = new Map();
    if (questlines?.mainQuest?.stages) {
      for (const s of questlines.mainQuest.stages) {
        stageDescMap.set(s.id, { desc: s.description || '', secrets: s.secrets || '', location: s.location || '' });
      }
    }
    if (questlines?.sideQuests) {
      for (const sq of questlines.sideQuests) {
        for (const s of (sq.stages || [])) {
          stageDescMap.set(s.id, { desc: s.description || '', secrets: s.secrets || '', location: s.location || '' });
        }
        for (const sub of (sq.subSideQuests || [])) {
          for (const s of (sub.stages || [])) {
            stageDescMap.set(s.id, { desc: s.description || '', secrets: s.secrets || '', location: s.location || '' });
          }
        }
      }
    }
    
    const nodes = [];
    const seen = new Set();
    
    for (const raw of rawNodes) {
      let id, name, type, quest, aiSummary;
      
      if (Array.isArray(raw)) {
        [id, name, type, quest, aiSummary] = raw;
      } else if (typeof raw === 'object') {
        id = raw.id || raw.i;
        name = raw.name || raw.n;
        type = raw.type || raw.t || 'poi';
        quest = raw.quest || raw.q;
        aiSummary = raw.summary || raw.s || '';
      } else {
        continue;
      }
      
      id = slugId(id);
      if (!id || seen.has(id)) continue;
      seen.add(id);
      
      type = VALID_NODE_TYPES.includes(type) ? type : 'poi';
      
      const stageInfo = stageDescMap.get(quest) || {};
      
      nodes.push({
        id,
        name: String(name || id).trim().slice(0, MAX_STRING_LENGTH.name),
        type,
        x: 0,
        y: 0,
        discovered: id === 'start',
        summary: aiSummary || stageInfo.desc || stageInfo.location || '',
        secrets: stageInfo.secrets || '',
        detailMap: '',
        questStageId: quest || ''
      });
    }
    
    const edges = [];
    const idSet = new Set(nodes.map(n => n.id));
    const edgeKey = new Set();
    
    for (const raw of rawEdges) {
      let source, target, label, distance, terrain;
      
      if (Array.isArray(raw)) {
        [source, target, label, distance, terrain] = raw;
      } else if (typeof raw === 'object') {
        source = raw.source || raw.s;
        target = raw.target || raw.t;
        label = raw.label || raw.l || '';
        distance = raw.distance || raw.d;
        terrain = raw.terrain;
      } else {
        continue;
      }
      
      source = slugId(source);
      target = slugId(target);
      
      if (!idSet.has(source) || !idSet.has(target) || source === target) continue;
      
      const k = `${source}::${target}`;
      if (edgeKey.has(k)) continue;
      edgeKey.add(k);
      
      const distInfo = normalizeEdgeDistance({ distance, terrain });
      
      edges.push({
        id: `e_${source}_${target}_${Math.random().toString(16).slice(2,6)}`,
        source,
        target,
        label: String(label || '').trim().slice(0, MAX_STRING_LENGTH.label),
        distance: distInfo.distance,
        terrain: distInfo.terrain
      });
    }
    
    MapData.ensureGraphConnectivity(nodes, edges);
    enforceEndNodeRules(nodes, edges);
    enforceSideQuestMergeBack(nodes, edges, questlines);
    
    return { title: String(title).trim(), nodes, edges };
  }
  
  /**
   * 强制执行终点规则
   */
  function enforceEndNodeRules(nodes, edges) {
    const endKeywords = ['end', 'boss', 'final', '终点', '终局', '结局', '目标', '巢穴', '王座'];
    const endCandidates = [];
    
    for (const n of nodes) {
      const id = (n.id || '').toLowerCase();
      const name = (n.name || '').toLowerCase();
      if (endKeywords.some(kw => id.includes(kw) || name.includes(kw))) {
        endCandidates.push(n);
      }
    }
    
    if (endCandidates.length === 0) {
      const degree = new Map(nodes.map(n => [n.id, 0]));
      for (const e of edges) {
        degree.set(e.source, (degree.get(e.source) || 0) + 1);
        degree.set(e.target, (degree.get(e.target) || 0) + 1);
      }
      
      let maxX = -Infinity;
      let endCandidate = null;
      for (const n of nodes) {
        if (n.id === 'start') continue;
        if ((degree.get(n.id) || 0) <= 2 && n.x > maxX) {
          maxX = n.x;
          endCandidate = n;
        }
      }
      if (endCandidate) {
        endCandidates.push(endCandidate);
      }
    }
    
    let finalEndNode = null;
    if (endCandidates.length > 0) {
      finalEndNode = endCandidates.find(n => n.id === 'end');
      if (!finalEndNode) {
        finalEndNode = endCandidates.reduce((best, cur) =>
          (cur.x || 0) > (best.x || 0) ? cur : best
        );
      }
    }
    
    for (const n of nodes) {
      n._isEnd = false;
    }
    
    const endNodeIds = new Set();
    if (finalEndNode) {
      finalEndNode._isEnd = true;
      endNodeIds.add(finalEndNode.id);
    }
    
    const validEdges = edges.filter(e => !endNodeIds.has(e.source));
    edges.length = 0;
    edges.push(...validEdges);
    
    if (finalEndNode) {
      const endId = finalEndNode.id;
      const hasInEdge = edges.some(e => e.target === endId);
      if (!hasInEdge) {
        let nearest = null;
        let minDist = Infinity;
        for (const n of nodes) {
          if (n.id === endId) continue;
          const dx = finalEndNode.x - n.x;
          const dy = finalEndNode.y - n.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          if (dist < minDist) {
            minDist = dist;
            nearest = n.id;
          }
        }
        
        if (nearest) {
          edges.push({
            id: `e_${nearest}_${endId}_fix`,
            source: nearest,
            target: endId,
            label: ''
          });
        }
      }
    }
  }
  
  /**
   * 强制支线回归主线
   */
  function enforceSideQuestMergeBack(nodes, edges, questlines) {
    const { generateTransitionLabel, inferTerrainFromNodes } = window.GenUtils;
    
    if (!questlines || !questlines.mainQuest) return;
    
    const outEdges = new Map();
    const inEdges = new Map();
    for (const n of nodes) {
      outEdges.set(n.id, []);
      inEdges.set(n.id, []);
    }
    for (const e of edges) {
      if (outEdges.has(e.source)) outEdges.get(e.source).push(e.target);
      if (inEdges.has(e.target)) inEdges.get(e.target).push(e.source);
    }
    
    const mainStageIds = new Set();
    if (questlines.mainQuest.stages) {
      for (const s of questlines.mainQuest.stages) {
        mainStageIds.add(s.id);
      }
    }
    
    const mainNodeIds = new Set();
    mainNodeIds.add('start');
    for (const n of nodes) {
      if (n.questStageId && mainStageIds.has(n.questStageId)) {
        mainNodeIds.add(n.id);
      }
      if (n.id.startsWith('main') || n.id === 'start') {
        mainNodeIds.add(n.id);
      }
    }
    
    const endKeywords = ['end', 'boss', 'final', '终点', '终局', '结局'];
    const endNodeIds = new Set();
    for (const n of nodes) {
      const id = (n.id || '').toLowerCase();
      const name = (n.name || '').toLowerCase();
      if (endKeywords.some(kw => id.includes(kw) || name.includes(kw)) || n._isEnd) {
        endNodeIds.add(n.id);
      }
    }
    
    const sideNodeIds = new Set();
    for (const n of nodes) {
      if (!mainNodeIds.has(n.id) && !endNodeIds.has(n.id)) {
        sideNodeIds.add(n.id);
      }
    }
    
    const sideLeafNodes = [];
    for (const sid of sideNodeIds) {
      const outs = outEdges.get(sid) || [];
      const outsToMain = outs.filter(t => mainNodeIds.has(t) && !endNodeIds.has(t));
      if (outsToMain.length === 0) {
        sideLeafNodes.push(sid);
      }
    }
    
    const edgeKeys = new Set(edges.map(e => `${e.source}::${e.target}`));
    
    for (const leafId of sideLeafNodes) {
      const leafNode = nodes.find(n => n.id === leafId);
      if (!leafNode) continue;
      
      let bestTarget = null;
      let bestScore = -Infinity;
      
      for (const mainId of mainNodeIds) {
        if (endNodeIds.has(mainId)) continue;
        if (mainId === 'start') continue;
        
        const mainNode = nodes.find(n => n.id === mainId);
        if (!mainNode) continue;
        
        const k1 = `${leafId}::${mainId}`;
        const k2 = `${mainId}::${leafId}`;
        if (edgeKeys.has(k1) || edgeKeys.has(k2)) continue;
        
        const dx = mainNode.x - leafNode.x;
        const dy = mainNode.y - leafNode.y;
        const dist = Math.sqrt(dx*dx + dy*dy);
        
        let score = -dist;
        if (dx > 0) score += 200;
        if (dx > 100) score += 100;
        
        if (score > bestScore) {
          bestScore = score;
          bestTarget = mainId;
        }
      }
      
      if (!bestTarget) {
        let minDist = Infinity;
        for (const mainId of mainNodeIds) {
          if (endNodeIds.has(mainId)) continue;
          if (mainId === 'start') continue;
          
          const mainNode = nodes.find(n => n.id === mainId);
          if (!mainNode) continue;
          
          const k1 = `${leafId}::${mainId}`;
          const k2 = `${mainId}::${leafId}`;
          if (edgeKeys.has(k1) || edgeKeys.has(k2)) continue;
          
          const dx = mainNode.x - leafNode.x;
          const dy = mainNode.y - leafNode.y;
          const dist = Math.sqrt(dx*dx + dy*dy);
          
          if (dist < minDist) {
            minDist = dist;
            bestTarget = mainId;
          }
        }
      }
      
      if (bestTarget) {
        const sourceNode = nodes.find(n => n.id === leafId);
        const targetNode = nodes.find(n => n.id === bestTarget);
        const terrain = inferTerrainFromNodes(sourceNode?.type, targetNode?.type);
        const transitionLabel = generateTransitionLabel(sourceNode, targetNode, terrain);
        
        const newEdge = {
          id: `e_${leafId}_${bestTarget}_merge`,
          source: leafId,
          target: bestTarget,
          label: transitionLabel,
          terrain: terrain,
          distance: 10
        };
        edges.push(newEdge);
        edgeKeys.add(`${leafId}::${bestTarget}`);
        
        if (outEdges.has(leafId)) outEdges.get(leafId).push(bestTarget);
      }
    }
  }
  
  /**
   * 【先节点后任务模式】第一步：生成节点
   */
  async function generateNodesFirst() {
    const { MapData, GenProgress } = window;
    
    const campaign = $('campaign');
    const campaignText = campaign?.value?.trim();
    
    if (!campaignText) {
      showToast("请先输入战役/世界文本", "warning");
      return;
    }
    
    const style = $('style');
    const scope = $('scope');
    const ruleSystem = $('ruleSystem');
    const levelMin = $('levelMin');
    const levelMax = $('levelMax');
    const mainNodesPerStage = $('mainNodesPerStage');
    const sideNodesPerQuest = $('sideNodesPerQuest');
    const mainQuestCount = $('mainQuestCount');
    const sideQuestCount = $('sideQuestCount');
    
    const mainCount = parseInt(mainQuestCount?.value || "5", 10);
    const sideCount = parseInt(sideQuestCount?.value || "3", 10);
    const mainNPS = parseInt(mainNodesPerStage?.value || "2", 10);
    const sideNPQ = parseInt(sideNodesPerQuest?.value || "2", 10);
    const totalNodes = mainCount * mainNPS + sideCount * sideNPQ + 2;
    
    const btnGenNodesFirst = $('btnGenNodesFirst');
    if (btnGenNodesFirst) btnGenNodesFirst.disabled = true;
    
    GenProgress.show('正在生成地图节点...');
    GenProgress.update(10, '发送AI请求...');
    
    try {
      const userPrompt = `请为以下战役背景生成地图节点网络。

【战役背景】
${campaignText}

【要求】
- 生成约 ${totalNodes} 个节点（包含起点start和终点end）
- 风格：${style?.value || "dark"}
- 范围：${scope?.value || "region"}
- 节点之间用边连接，形成可探索的网络
- 每个节点都要有summary（表面描述）和secrets（秘密信息）

请严格按照JSON格式输出。`;

      const resp = await callChatCompletions([
        { role: "system", content: buildNodesFirstPrompt(
          ruleSystem?.value || "dnd5e",
          parseInt(levelMin?.value) || 1,
          parseInt(levelMax?.value) || 10,
          style?.value || "dark",
          scope?.value || "region"
        ) },
        { role: "user", content: userPrompt }
      ]);
      
      GenProgress.update(70, '解析节点数据...');
      
      const text = resp?.choices?.[0]?.message?.content ?? "";
      const obj = safeJsonParseFromText(text);
      
      if (!obj) {
        throw new Error("AI返回的内容无法解析为JSON，请检查API配置或重试。");
      }
      
      if (!Array.isArray(obj.nodes)) {
        if (Array.isArray(obj.n)) {
          obj.nodes = obj.n;
        } else {
          throw new Error("AI返回的节点数据格式不正确，缺少nodes数组。");
        }
      }
      
      if (obj.nodes.length === 0) {
        throw new Error("AI返回了空的节点数组，请检查战役设定或重试。");
      }
      
      GenProgress.update(85, '规范化节点...');
      
      const normalized = MapData.normalizeGraphJson(obj);
      if (!normalized) {
        throw new Error("节点数据规范化失败");
      }
      
      tempGeneratedNodes = normalized.nodes;
      tempGeneratedEdges = normalized.edges;
      tempMapTitle = normalized.title || "冒险地图";
      
      GenProgress.update(95, '渲染预览...');
      
      renderNodePreview(normalized.nodes, normalized.edges);
      
      const genStep1 = $('genStep1');
      const genStep2B = $('genStep2B');
      if (genStep1) genStep1.style.display = "none";
      if (genStep2B) genStep2B.style.display = "block";
      
      GenProgress.updateStepIndicator(2, [1]);
      
      GenProgress.success(`节点生成成功！\n共 ${normalized.nodes.length} 个节点，${normalized.edges.length} 条连接`);
      showToast(`地图节点生成成功：${normalized.nodes.length} 个节点`, "success");
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
      showToast("生成节点失败：" + String(e.message || e), "error");
    } finally {
      if (btnGenNodesFirst) btnGenNodesFirst.disabled = false;
    }
  }
  
  /**
   * 渲染节点预览
   */
  function renderNodePreview(nodes, edges) {
    const nodePreview = $('nodePreview');
    if (!nodePreview) return;
    
    const typeMap = {
      city: "🏙️城市", town: "🏘️城镇", village: "🏡村庄", port: "⚓港口", camp: "⛺营地",
      forest: "🌲森林", mountain: "⛰️山脉", swamp: "🌿沼泽", desert: "🏜️沙漠",
      plains: "🌾平原", wilderness: "🌳荒野", lake: "💧湖泊", ocean: "🌊海洋",
      castle: "🏰城堡", temple: "⛩️神殿", tower: "🗼塔楼", dungeon: "🕳️地下城",
      ruins: "🏚️废墟", mine: "⛏️矿洞", cemetery: "⚰️墓地",
      tavern: "🍺酒馆", shop: "🏪商铺", waystation: "🛖驿站", portal: "🌀传送门",
      faction: "⚔️势力", poi: "📍兴趣点"
    };
    
    let html = `<div style="font-weight:700;color:#3d2914;margin-bottom:8px;">🗺️ ${tempMapTitle} (${nodes.length}个节点)</div>`;
    html += `<div style="display:flex;flex-wrap:wrap;gap:6px;">`;
    
    for (const n of nodes) {
      const typeLabel = typeMap[n.type] || `📍${n.type}`;
      const isStart = n.id === 'start';
      const isEnd = n.id === 'end' || n.id.includes('end');
      const bgColor = isStart ? 'rgba(45,138,45,0.15)' : (isEnd ? 'rgba(220,53,69,0.15)' : 'rgba(0,0,0,0.05)');
      const borderColor = isStart ? '#2d8a2d' : (isEnd ? '#dc3545' : '#8b7355');
      
      html += `<div style="background:${bgColor};border:1px solid ${borderColor};border-radius:6px;padding:4px 8px;font-size:12px;">
        <span style="font-weight:600;">${n.name}</span>
        <span class="tiny" style="color:#6d5a45;margin-left:4px;">${typeLabel}</span>
      </div>`;
    }
    
    html += `</div>`;
    html += `<div class="tiny" style="margin-top:8px;color:#8b7355;">连接数: ${edges.length} 条路径</div>`;
    
    nodePreview.innerHTML = html;
  }
  
  /**
   * 【先节点后任务模式】第二步：根据节点生成任务线
   */
  async function generateQuestsFromNodes() {
    const { MapData, GenProgress } = window;
    
    if (!tempGeneratedNodes || tempGeneratedNodes.length === 0) {
      showToast("没有可用的节点数据，请先生成节点", "warning");
      return;
    }
    
    const campaign = $('campaign');
    const style = $('style');
    const ruleSystem = $('ruleSystem');
    const levelMin = $('levelMin');
    const levelMax = $('levelMax');
    const mainQuestCount = $('mainQuestCount');
    const sideQuestCount = $('sideQuestCount');
    
    const btnGenQuestsFromNodes = $('btnGenQuestsFromNodes');
    if (btnGenQuestsFromNodes) btnGenQuestsFromNodes.disabled = true;
    
    GenProgress.show('正在根据地图生成任务线...');
    GenProgress.update(10, '分析节点结构...');
    
    try {
      const nodesSummary = tempGeneratedNodes.map(n => ({
        id: n.id,
        name: n.name,
        type: n.type,
        summary: n.summary?.slice(0, 100) || ""
      }));
      
      const userPrompt = `请根据以下地图节点设计任务线。

【战役背景】
${campaign?.value?.trim() || "一个充满冒险的奇幻世界"}

【地图节点】
${JSON.stringify(nodesSummary, null, 2)}

【要求】
- 设计 ${parseInt(mainQuestCount?.value || "5", 10)} 个主线阶段
- 设计 ${parseInt(sideQuestCount?.value || "3", 10)} 条支线任务
- 每个阶段的nodeIds必须使用上面节点中的有效id
- 主线应该从start开始，到end结束
- 支线可以利用主线未重点涉及的节点

请严格按照JSON格式输出。`;

      GenProgress.update(30, '发送AI请求...');
      
      const resp = await callChatCompletions([
        { role: "system", content: buildQuestsFromNodesPrompt(
          ruleSystem?.value || "dnd5e",
          parseInt(levelMin?.value) || 1,
          parseInt(levelMax?.value) || 10,
          style?.value || "dark"
        ) },
        { role: "user", content: userPrompt }
      ]);
      
      GenProgress.update(70, '解析任务线数据...');
      
      const text = resp?.choices?.[0]?.message?.content ?? "";
      const questlines = safeJsonParseFromText(text);
      
      if (!questlines || !questlines.mainQuest) {
        throw new Error("AI返回的任务线结构无效");
      }
      
      GenProgress.update(90, '渲染预览...');
      
      MapData.currentQuestlines = questlines;
      
      renderQuestlinePreview(questlines, 'questlinePreviewB');
      
      const genStep2B = $('genStep2B');
      const genStep3B = $('genStep3B');
      if (genStep2B) genStep2B.style.display = "none";
      if (genStep3B) genStep3B.style.display = "block";
      
      GenProgress.updateStepIndicator(3, [1, 2]);
      
      GenProgress.success(`任务线生成成功！\n主线: ${questlines.mainQuest?.stages?.length || 0}阶段\n支线: ${questlines.sideQuests?.length || 0}条`);
      showToast("任务线生成成功！", "success");
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
      showToast("生成任务线失败：" + String(e.message || e), "error");
    } finally {
      if (btnGenQuestsFromNodes) btnGenQuestsFromNodes.disabled = false;
    }
  }
  
  /**
   * 【先节点后任务模式】第三步：应用任务线到地图
   */
  async function applyQuestsToNodes() {
    const { MapData, FlowEngine, GenProgress } = window;
    
    if (!tempGeneratedNodes || !tempGeneratedEdges) {
      showToast("没有可用的节点数据", "warning");
      return;
    }
    
    if (!MapData.currentQuestlines) {
      showToast("没有可用的任务线数据", "warning");
      return;
    }
    
    GenProgress.show('正在应用任务线到地图...');
    GenProgress.update(30, '关联节点与任务...');
    
    try {
      const style = $('style');
      const scope = $('scope');
      
      const questlines = MapData.currentQuestlines;
      const nodeIdToStage = new Map();
      
      if (questlines.mainQuest?.stages) {
        for (const stage of questlines.mainQuest.stages) {
          if (stage.nodeIds && Array.isArray(stage.nodeIds)) {
            for (const nodeId of stage.nodeIds) {
              nodeIdToStage.set(nodeId, stage.id);
            }
          }
        }
      }
      
      if (questlines.sideQuests) {
        for (const sq of questlines.sideQuests) {
          if (sq.stages) {
            for (const stage of sq.stages) {
              if (stage.nodeIds && Array.isArray(stage.nodeIds)) {
                for (const nodeId of stage.nodeIds) {
                  if (!nodeIdToStage.has(nodeId)) {
                    nodeIdToStage.set(nodeId, stage.id);
                  }
                }
              }
            }
          }
        }
      }
      
      for (const node of tempGeneratedNodes) {
        if (nodeIdToStage.has(node.id)) {
          node.questStageId = nodeIdToStage.get(node.id);
        }
      }
      
      GenProgress.update(60, '构建地图数据...');
      
      MapData.mapData = {
        version: 3,
        title: tempMapTitle || questlines.title || "冒险地图",
        style: style?.value || "dark",
        scope: scope?.value || "region",
        createdAt: new Date().toISOString(),
        nodes: tempGeneratedNodes,
        edges: tempGeneratedEdges,
        questlines: questlines
      };
      
      MapData.selectedNodeId = null;
      MapData.clearSelection();
      if (window.NodeMiniState) window.NodeMiniState.close();
      
      GenProgress.update(80, '渲染地图...');
      
      FlowEngine.render();
      FlowEngine.updateEdges();
      FlowEngine.autoLayout();
      FlowEngine.updateEdges();
      FlowEngine.updateMinimap();
      
      FlowEngine.focusOnStart(1.2);
      
      MapData.saveImmediate();
      
      // 清理临时数据
      tempGeneratedNodes = null;
      tempGeneratedEdges = null;
      tempMapTitle = "";
      
      GenProgress.updateStepIndicator(3, [1, 2, 3]);
      
      GenProgress.success(`地图生成完成！\n节点: ${MapData.mapData.nodes.length}个\n连接: ${MapData.mapData.edges.length}条`);
      showToast(`地图生成成功：${MapData.mapData.nodes.length}个节点`, "success");
      
      if (window.UIHandlers) {
        window.UIHandlers.closeAllPanels();
      }
      
      const genStep1 = $('genStep1');
      const genStep2B = $('genStep2B');
      const genStep3B = $('genStep3B');
      if (genStep1) genStep1.style.display = "block";
      if (genStep2B) genStep2B.style.display = "none";
      if (genStep3B) genStep3B.style.display = "none";
      
      setTimeout(() => GenProgress.updateStepIndicator(1, []), 3000);
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
      showToast("应用失败：" + String(e.message || e), "error");
    }
  }
  
  /**
   * 生成详细任务链（分步生成模式）
   * 第一步：生成所有任务链的概要
   * 第二步：逐个生成每条任务链的详细步骤
   */
  async function generateDetailedQuestChains() {
    const { MapData, GenProgress, GenDependency } = window;
    const { buildQuestChainOverviewPrompt, buildSingleQuestChainDetailPrompt } = window.AppPrompts;
    
    // 依赖检查
    const depCheck = GenDependency.checkGenerationDependencies('detailedQuestChains');
    if (!depCheck.canProceed) {
      await GenDependency.showDependencyCheckDialog('detailedQuestChains', depCheck);
      return;
    }
    
    if (depCheck.warnings.length > 0) {
      const shouldContinue = await GenDependency.showDependencyCheckDialog('detailedQuestChains', depCheck);
      if (!shouldContinue) {
        return;
      }
    }
    
    const questlines = MapData.currentQuestlines || MapData.mapData.questlines;
    if (!questlines) {
      showToast("请先生成任务线", "warning");
      return;
    }
    
    const campaign = $('campaign');
    const ruleSystem = $('ruleSystem');
    const levelMin = $('levelMin');
    const levelMax = $('levelMax');
    const style = $('style');
    
    const rewardMultiplier = $('rewardMultiplier');
    const magicItemFrequency = $('magicItemFrequency');
    const includeNonMaterialRewards = $('includeNonMaterialRewards');
    
    const rewardSettings = {
      multiplier: rewardMultiplier?.value || "1",
      magicItemFrequency: magicItemFrequency?.value || "uncommon",
      includeNonMaterialRewards: includeNonMaterialRewards?.checked !== false
    };
    
    const btnGenDetailedQuests = $('btnGenDetailedQuests');
    const btnGenQuestChainsPanel = $('btnGenQuestChainsPanel');
    if (btnGenDetailedQuests) btnGenDetailedQuests.disabled = true;
    if (btnGenQuestChainsPanel) btnGenQuestChainsPanel.disabled = true;
    
    GenProgress.show('正在生成详细任务链（分步模式）...');
    GenProgress.update(5, '第一步：生成任务链概要...');
    
    try {
      const nodesSummary = (MapData.mapData.nodes || []).map(n => ({ id: n.id, name: n.name, type: n.type }));
      const npcsSummary = (MapData.mapData.npcs || []).map(npc => ({ id: npc.id, name: npc.name, location: npc.location }));
      
      // ========== 第一步：生成任务链概要 ==========
      const overviewPrompt = `请根据以下任务线框架，生成任务链的概要信息。

【战役背景】
${campaign?.value?.trim() || "一个充满冒险的奇幻世界"}

【任务线框架】
${JSON.stringify(questlines, null, 2)}

【地图节点】
${JSON.stringify(nodesSummary, null, 2)}

【可用NPC】
${JSON.stringify(npcsSummary, null, 2)}

【奖励设置】
- 奖励倍率: ×${rewardSettings.multiplier}
- 魔法物品频率: ${rewardSettings.magicItemFrequency === 'rare' ? '稀有' : rewardSettings.magicItemFrequency === 'common' ? '常见' : '不常见'}

请严格按照JSON格式输出任务链概要。`;

      GenProgress.update(10, '发送概要生成请求...');
      
      const overviewResp = await callChatCompletions([
        { role: "system", content: buildQuestChainOverviewPrompt(
          ruleSystem?.value || "dnd5e",
          parseInt(levelMin?.value) || 1,
          parseInt(levelMax?.value) || 10,
          style?.value || "dark"
        ) },
        { role: "user", content: overviewPrompt }
      ]);
      
      GenProgress.update(20, '解析任务链概要...');
      
      const overviewText = overviewResp?.choices?.[0]?.message?.content ?? "";
      const overviewData = safeJsonParseFromText(overviewText);
      
      if (!overviewData || !Array.isArray(overviewData.questChainOverviews)) {
        console.error('[generateDetailedQuestChains] 概要解析失败，原始内容:', overviewText);
        throw new Error("任务链概要生成失败，请重试");
      }
      
      const overviews = overviewData.questChainOverviews;
      console.log(`[generateDetailedQuestChains] 成功获取 ${overviews.length} 条任务链概要`);
      
      // ========== 第二步：逐个生成详细任务链 ==========
      const detailedQuestChains = [];
      const totalChains = overviews.length;
      
      for (let i = 0; i < totalChains; i++) {
        const overview = overviews[i];
        const progressPercent = 20 + Math.floor((i / totalChains) * 70);
        
        GenProgress.update(progressPercent, `第二步：生成任务链详情 (${i + 1}/${totalChains}) - ${overview.name}`);
        
        try {
          const detailPrompt = `请为以下任务链生成详细的步骤和结局。

【战役背景】
${campaign?.value?.trim() || "一个充满冒险的奇幻世界"}

【地图节点】
${JSON.stringify(nodesSummary, null, 2)}

【可用NPC】
${JSON.stringify(npcsSummary, null, 2)}

【待详细化的任务链概要】
${JSON.stringify(overview, null, 2)}

请严格按照JSON格式输出完整的任务链详情。`;

          const detailResp = await callChatCompletions([
            { role: "system", content: buildSingleQuestChainDetailPrompt(
              ruleSystem?.value || "dnd5e",
              parseInt(levelMin?.value) || 1,
              parseInt(levelMax?.value) || 10,
              style?.value || "dark",
              overview
            ) },
            { role: "user", content: detailPrompt }
          ]);
          
          const detailText = detailResp?.choices?.[0]?.message?.content ?? "";
          const detailData = safeJsonParseFromText(detailText);
          
          if (detailData && detailData.questChainDetail) {
            detailedQuestChains.push(detailData.questChainDetail);
            console.log(`[generateDetailedQuestChains] 成功生成任务链详情: ${overview.name}`);
          } else {
            // 如果详情生成失败，使用概要创建简化版本
            console.warn(`[generateDetailedQuestChains] 任务链详情生成失败: ${overview.name}，使用概要创建简化版本`);
            detailedQuestChains.push(createFallbackQuestChain(overview));
          }
        } catch (detailError) {
          console.error(`[generateDetailedQuestChains] 生成任务链 ${overview.name} 详情时出错:`, detailError);
          // 使用概要创建简化版本
          detailedQuestChains.push(createFallbackQuestChain(overview));
        }
        
        // 短暂延迟，避免API请求过快
        if (i < totalChains - 1) {
          await new Promise(resolve => setTimeout(resolve, 500));
        }
      }
      
      GenProgress.update(95, '保存任务链数据...');
      
      MapData.mapData.detailedQuestChains = detailedQuestChains;
      
      GenDependency.syncAssociations();
      
      const validationReport = GenDependency.validateAssociations();
      if (!validationReport.valid) {
        console.warn('[任务链] 关联验证发现问题:', validationReport.errors);
        const fixResult = GenDependency.autoFixAssociations(validationReport);
        if (fixResult.fixed > 0) {
          console.log(`[任务链] 自动修复了 ${fixResult.fixed} 个问题`);
        }
      }
      
      MapData.saveImmediate();
      
      renderDetailedQuestChainsPreview(detailedQuestChains);
      
      const questChainCountBadge = $('questChainCountBadge');
      if (questChainCountBadge) {
        questChainCountBadge.textContent = `${detailedQuestChains.length}条`;
      }
      
      const btnViewQuestChains = $('btnViewQuestChains');
      if (btnViewQuestChains) {
        btnViewQuestChains.disabled = false;
      }
      
      GenProgress.success(`任务链生成成功！共 ${detailedQuestChains.length} 条任务链（分步模式）`);
      showToast(`详细任务链生成成功：${detailedQuestChains.length} 条`, "success");
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
      showToast("生成任务链失败：" + String(e.message || e), "error");
    } finally {
      if (btnGenDetailedQuests) btnGenDetailedQuests.disabled = false;
      if (btnGenQuestChainsPanel) btnGenQuestChainsPanel.disabled = false;
    }
  }
  
  /**
   * 创建后备任务链（当详情生成失败时使用）
   * @param {Object} overview - 任务链概要
   * @returns {Object} 简化的任务链对象
   */
  function createFallbackQuestChain(overview) {
    return {
      id: overview.id,
      name: overview.name,
      type: overview.type,
      description: overview.description,
      questGiverId: overview.questGiverId,
      questGiverName: overview.questGiverName,
      rewards: {
        gold: parseInt(overview.rewardSummary?.goldRange?.split('-')[1]) || 100,
        xp: overview.rewardSummary?.xpEstimate || 500,
        items: [],
        reputation: "",
        nonMaterial: []
      },
      steps: [
        {
          id: `${overview.id}-step-1`,
          name: "接受任务",
          description: `找到${overview.questGiverName}，了解任务详情并接受委托。`,
          locationId: overview.locationIds?.[0] || "",
          locationName: "",
          objectives: [
            {
              type: "talk",
              target: `与${overview.questGiverName}交谈`,
              count: 1,
              optional: false
            }
          ],
          npcsInvolved: [
            {
              npcId: overview.questGiverId,
              npcName: overview.questGiverName,
              role: "任务给予者"
            }
          ],
          enemies: [],
          skillChecks: [],
          stepRewards: { gold: 0, items: [], note: "" },
          branches: [],
          dialogue: {
            intro: "需要你的帮助...",
            progress: "进展如何？",
            complete: "干得好！"
          }
        },
        {
          id: `${overview.id}-step-2`,
          name: "完成目标",
          description: overview.description,
          locationId: overview.locationIds?.[1] || overview.locationIds?.[0] || "",
          locationName: "",
          objectives: [
            {
              type: "explore",
              target: "完成主要目标",
              count: 1,
              optional: false
            }
          ],
          npcsInvolved: [],
          enemies: [],
          skillChecks: [],
          stepRewards: { gold: 0, items: [], note: "" },
          branches: [],
          dialogue: {
            intro: "",
            progress: "",
            complete: ""
          }
        },
        {
          id: `${overview.id}-step-3`,
          name: "汇报结果",
          description: `返回向${overview.questGiverName}汇报任务完成情况。`,
          locationId: overview.locationIds?.[0] || "",
          locationName: "",
          objectives: [
            {
              type: "talk",
              target: `向${overview.questGiverName}汇报`,
              count: 1,
              optional: false
            }
          ],
          npcsInvolved: [
            {
              npcId: overview.questGiverId,
              npcName: overview.questGiverName,
              role: "任务给予者"
            }
          ],
          enemies: [],
          skillChecks: [],
          stepRewards: { gold: 0, items: [], note: "" },
          branches: [],
          dialogue: {
            intro: "",
            progress: "",
            complete: "非常感谢你的帮助！这是你应得的报酬。"
          }
        }
      ],
      endings: [
        {
          id: `${overview.id}-ending-success`,
          name: "任务完成",
          condition: "完成所有目标",
          description: "成功完成了任务，获得了应有的报酬。",
          affectedNpcs: [],
          bonusRewards: {},
          consequences: []
        }
      ]
    };
  }
  
  /**
   * 渲染详细任务链预览
   */
  function renderDetailedQuestChainsPreview(questChains) {
    const preview = $('questChainPreview');
    if (!preview) return;
    
    let html = `<div style="font-weight:700;color:#3d2914;margin-bottom:8px;">📋 详细任务链 (${questChains.length}条)</div>`;
    
    for (const chain of questChains) {
      const isMain = chain.type === 'main';
      const color = isMain ? '#2d8a2d' : '#fbbf24';
      
      html += `<div style="background:rgba(0,0,0,0.05);border:1px solid ${color};border-radius:6px;padding:8px;margin-bottom:6px;">
        <div style="font-weight:600;color:${color};font-size:12px;">${isMain ? '▶' : '◇'} ${chain.name}</div>
        <div class="tiny" style="color:#6d5a45;">发布者: ${chain.questGiver || "未知"} | ${chain.steps?.length || 0}步骤 | ${chain.endings?.length || 0}结局</div>
        <div class="tiny" style="color:#8b7355;">奖励: ${chain.rewards?.gold || 0}金币, ${chain.rewards?.xp || 0}经验</div>
      </div>`;
    }
    
    preview.innerHTML = html;
  }
  
  // Getter for temp data
  function getTempData() {
    return { tempGeneratedNodes, tempGeneratedEdges, tempMapTitle };
  }
  
  function clearTempData() {
    tempGeneratedNodes = null;
    tempGeneratedEdges = null;
    tempMapTitle = "";
  }
  
  return {
    generateQuestlines,
    renderQuestlinePreview,
    generateMapFromQuestlines,
    expandCompactMapJson,
    generateNodesFirst,
    renderNodePreview,
    generateQuestsFromNodes,
    applyQuestsToNodes,
    generateDetailedQuestChains,
    renderDetailedQuestChainsPreview,
    getTempData,
    clearTempData
  };
})();

window.GenQuestline = GenQuestline;