# 大地图生成流程细分重构指南

> 可直接发送给AI进行实施的完整指南

---

## 📋 问题背景

当前大地图生成存在以下核心问题：

| 问题 | 影响 | 涉及函数 |
|------|------|---------|
| 节点+边一次性输出量过大 | 5500+字符，容易截断或后半部分质量下降 | `generateNodesFirst()`, `generateMapFromQuestlines()` |
| 任务线框架输出量较大 | 包含所有阶段的完整objectives和secrets | `generateQuestlines()` |
| 中途失败无法恢复 | 任何步骤失败需要从头开始 | 全局问题 |

**根因**：最初设计假设AI能一次输出完整地图，没有考虑token限制和注意力衰减。

**解决方案**：参考已成功的 `generateDetailedQuestChains()` 分步模式，将大地图生成拆分为多个小步骤。

---

## 🎯 重构目标

1. 每步AI输出控制在 **800-1200字符**
2. 保持两种生成模式（任务优先/地图优先）的特色
3. 支持断点恢复和单步重试
4. 保持节点间叙事连贯性

---

## 📐 新流程设计

### 模式A：任务优先（Quest-First）

```
步骤1: 任务线骨架（精简版）
  ↓ 只输出 {stages: [{id, name}]}，约400字符
步骤2: 节点骨架（任务锚定）
  ↓ 只输出 {nodes: [{id, name, type, questStageId}]}，约600字符
步骤3: 边网络生成
  ↓ 只输出 {edges: [{source, target, terrain, distance}]}，约500字符
步骤4: 节点详情（逐批，每批5个）
  ↓ 为每批节点补充 summary, secrets，约800字符/批
步骤5: NPC生成（已有）
步骤6: 任务链详情（已有）
```

### 模式B：地图优先（Map-First）

```
步骤1: 节点骨架（地理自由）
  ↓ 纯地理逻辑，无任务锚定
步骤2: 边网络生成
步骤3: 节点详情（逐批）
步骤4: 任务线骨架（反推）
  ↓ 根据节点编织任务线
步骤5: NPC生成
步骤6: 任务链详情
```

---

## 🔧 实施任务

### Phase 1: 新增Prompt函数

在 `js/prompts/prompt-quest.js` 中新增以下函数：

#### 1.1 精简任务线骨架Prompt

```javascript
/**
 * 构建精简任务线骨架Prompt（只输出id和name）
 */
function buildQuestlineSkeletonPrompt(ruleSystem, levelMin, levelMax, style) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;
  
  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMin, levelMax);
  
  return `${rule.name}任务线骨架生成器。只输出严格JSON。

【任务】生成任务线的基本框架，只需要ID和名称，不需要详细内容。

【规则系统】${rule.name}
- 难度层级：${tier.level}（${tier.desc}）

【输出格式 - 必须精简】
{
  "title": "战役标题",
  "mainQuest": {
    "name": "主线名称",
    "stages": [
      {"id": "main_1", "name": "阶段1名称"},
      {"id": "main_2", "name": "阶段2名称"}
    ]
  },
  "sideQuests": [
    {
      "id": "side_1",
      "name": "支线1名称",
      "stages": [{"id": "side1_1", "name": "阶段名称"}]
    }
  ]
}

【重要】
- 只输出id和name，不需要description、objectives、secrets
- 保持JSON精简，避免输出被截断`;
}
```

#### 1.2 节点骨架Prompt（任务锚定版）

```javascript
/**
 * 构建节点骨架Prompt（任务锚定版，只输出基本框架）
 */
function buildNodeSkeletonPrompt(ruleSystem, style, scope, questlineSkeleton) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  
  const scopeDescriptions = {
    "region": "区域地图，包含城镇、村庄、荒野、地下城",
    "city": "城市地图，不同区域：贫民窟、贵族区、港口等",
    "dungeon": "地下城地图：入口、走廊、房间、Boss巢穴",
    "world": "世界地图，跨越多个国家或大陆"
  };
  
  return `${rule.name}地图节点骨架生成器。只输出严格JSON。

【任务】根据任务线骨架生成对应的地图节点框架。

【任务线骨架】
${JSON.stringify(questlineSkeleton, null, 2)}

【地图范围】
${scopeDescriptions[scope] || scopeDescriptions["region"]}

【要求】
- 为每个任务阶段生成1-2个对应节点
- 只输出基本框架：id, name, type, questStageId
- 不需要summary和secrets（后续步骤补充）
- 必须有start节点和end节点

【输出格式 - 必须精简】
{
  "nodes": [
    {"id": "start", "name": "起点名称", "type": "tavern", "questStageId": ""},
    {"id": "main1_village", "name": "节点名称", "type": "village", "questStageId": "main_1"},
    {"id": "end", "name": "终点名称", "type": "dungeon", "questStageId": "main_5"}
  ]
}

type可选：city/town/village/port/camp/forest/mountain/swamp/desert/plains/wilderness/lake/ocean/castle/temple/tower/dungeon/ruins/mine/cemetery/tavern/shop/waystation/portal/faction/poi`;
}
```

#### 1.3 边网络Prompt

```javascript
/**
 * 构建边网络生成Prompt
 */
function buildEdgeNetworkPrompt(nodes, scope) {
  const nodeIds = nodes.map(n => n.id);
  const nodesSummary = nodes.map(n => ({id: n.id, name: n.name, type: n.type}));
  
  return `地图路径网络生成器。只输出严格JSON。

【任务】为以下节点生成连接路径。

【可用节点ID - 边的source和target只能从这里选】
${nodeIds.join(', ')}

【节点信息】
${JSON.stringify(nodesSummary, null, 2)}

【连接规则】
1. 每个节点2-4条边，禁止超过6条
2. 保持网络连通，从start可达所有节点
3. end节点只能作为target（不能有出边）
4. 禁止星形辐射结构（一个节点连接所有其他节点）

【输出格式】
{
  "edges": [
    {"source": "start", "target": "village_river", "label": "乡间小路", "distance": 8, "terrain": "trail"}
  ]
}

terrain可选：road/trail/wilderness/river/sea/underground/portal

【距离参考】
- 城镇内：0.5-2里格
- 相邻村庄：5-15里格
- 到荒野：10-30里格
- 跨区域：30-100里格`;
}
```

#### 1.4 节点详情批次Prompt

```javascript
/**
 * 构建节点详情批次Prompt
 */
function buildNodeDetailBatchPrompt(campaign, style, currentBatchNodes, neighborSummaries) {
  const styleDescriptions = {
    "parchment": "古典奇幻风格：骑士精神、魔法神秘、善恶分明",
    "dark": "黑暗奇幻风格：道德灰色、危险阴谋、阴森氛围",
    "bright": "英雄史诗风格：光明正义、英勇冒险、正义必胜",
    "nautical": "航海冒险风格：海盗传奇、神秘岛屿、海上生存",
    "sci-fi": "科幻魔法风格：科技魔法融合、外星威胁"
  };
  
  return `地图节点详情丰富器。只输出严格JSON。

【任务】为以下节点生成详细的summary和secrets。

【战役背景】
${campaign}

【风格】
${styleDescriptions[style] || styleDescriptions["dark"]}

【相邻节点摘要（保持叙事连贯）】
${neighborSummaries || "无"}

【待丰富的节点】
${JSON.stringify(currentBatchNodes, null, 2)}

【要求】
- summary：玩家可见的环境描述，80-150字
  ✓ 外观、氛围、感官细节
  ✗ 禁止包含DC检定、技能检定、隐藏危险
- secrets：GM专属信息，80-150字
  ✓ DC检定、陷阱、伏击、隐藏线索
- 保持与相邻节点的叙事关联（如线索传递）

【输出格式】
{
  "nodeDetails": [
    {
      "id": "节点ID",
      "summary": "表面描述（80-150字）",
      "secrets": "秘密信息（80-150字）"
    }
  ]
}`;
}
```

### Phase 2: 重构生成函数

在 `js/generators/questline.js` 中重构以下函数：

#### 2.1 重构 generateMapFromQuestlines()

```javascript
/**
 * 根据任务线生成地图（分步模式）
 */
async function generateMapFromQuestlines() {
  const { MapData, FlowEngine, GenProgress } = window;
  const { 
    buildQuestlineSkeletonPrompt, 
    buildNodeSkeletonPrompt, 
    buildEdgeNetworkPrompt, 
    buildNodeDetailBatchPrompt 
  } = window.AppPrompts;
  
  const currentQuestlines = MapData.currentQuestlines;
  if (!currentQuestlines) {
    showToast("请先生成任务线", "warning");
    return;
  }
  
  const style = $('style')?.value || "dark";
  const scope = $('scope')?.value || "region";
  const campaign = $('campaign')?.value?.trim() || "";
  const ruleSystem = $('ruleSystem')?.value || "dnd5e";
  
  GenProgress.show('正在生成地图（分步模式）...');
  
  try {
    // ========== 步骤1：生成节点骨架 ==========
    GenProgress.update(10, '步骤1/4：生成节点骨架...');
    
    const skeletonResp = await callChatCompletions([
      { role: "system", content: buildNodeSkeletonPrompt(ruleSystem, style, scope, currentQuestlines) },
      { role: "user", content: `根据任务线骨架生成节点框架。\n战役背景：${campaign.slice(0, 200)}` }
    ]);
    
    const skeletonText = skeletonResp?.choices?.[0]?.message?.content ?? "";
    const skeletonData = safeJsonParseFromText(skeletonText);
    
    if (!skeletonData?.nodes || skeletonData.nodes.length === 0) {
      throw new Error("节点骨架生成失败");
    }
    
    const nodeSkeleton = skeletonData.nodes;
    console.log(`[分步生成] 节点骨架完成: ${nodeSkeleton.length}个节点`);
    
    // ========== 步骤2：生成边网络 ==========
    GenProgress.update(30, '步骤2/4：生成边网络...');
    
    const edgeResp = await callChatCompletions([
      { role: "system", content: buildEdgeNetworkPrompt(nodeSkeleton, scope) },
      { role: "user", content: "生成连接这些节点的路径网络。" }
    ]);
    
    const edgeText = edgeResp?.choices?.[0]?.message?.content ?? "";
    const edgeData = safeJsonParseFromText(edgeText);
    
    if (!edgeData?.edges) {
      throw new Error("边网络生成失败");
    }
    
    const edges = edgeData.edges;
    console.log(`[分步生成] 边网络完成: ${edges.length}条边`);
    
    // ========== 步骤3：逐批生成节点详情 ==========
    GenProgress.update(50, '步骤3/4：生成节点详情...');
    
    const BATCH_SIZE = 5;
    const batches = [];
    for (let i = 0; i < nodeSkeleton.length; i += BATCH_SIZE) {
      batches.push(nodeSkeleton.slice(i, i + BATCH_SIZE));
    }
    
    const nodeDetailsMap = new Map();
    
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i];
      const progress = 50 + Math.floor((i / batches.length) * 40);
      GenProgress.update(progress, `步骤3/4：节点详情 (${i + 1}/${batches.length})...`);
      
      // 获取相邻节点摘要（用于保持叙事连贯）
      const neighborSummaries = getNeighborSummaries(batch, nodeSkeleton, edges, nodeDetailsMap);
      
      const detailResp = await callChatCompletions([
        { role: "system", content: buildNodeDetailBatchPrompt(campaign, style, batch, neighborSummaries) },
        { role: "user", content: "为这批节点生成详细描述。" }
      ]);
      
      const detailText = detailResp?.choices?.[0]?.message?.content ?? "";
      const detailData = safeJsonParseFromText(detailText);
      
      if (detailData?.nodeDetails) {
        for (const detail of detailData.nodeDetails) {
          nodeDetailsMap.set(detail.id, detail);
        }
      }
      
      // 短暂延迟避免API过载
      if (i < batches.length - 1) {
        await new Promise(r => setTimeout(r, 300));
      }
    }
    
    // ========== 步骤4：合并数据 ==========
    GenProgress.update(95, '步骤4/4：合并地图数据...');
    
    const finalNodes = nodeSkeleton.map(node => {
      const detail = nodeDetailsMap.get(node.id) || {};
      return {
        id: node.id,
        name: node.name,
        type: node.type,
        x: 0,
        y: 0,
        discovered: node.id === 'start',
        summary: detail.summary || '',
        secrets: detail.secrets || '',
        questStageId: node.questStageId || ''
      };
    });
    
    // 验证和修复边
    const validNodeIds = new Set(finalNodes.map(n => n.id));
    const validEdges = edges.filter(e => 
      validNodeIds.has(e.source) && validNodeIds.has(e.target)
    );
    
    // 确保连通性
    MapData.ensureGraphConnectivity(finalNodes, validEdges);
    
    // 应用到地图
    MapData.mapData = {
      version: 3,
      title: currentQuestlines.title || "任务地图",
      style,
      scope,
      createdAt: new Date().toISOString(),
      nodes: finalNodes,
      edges: validEdges,
      questlines: currentQuestlines
    };
    
    FlowEngine.render();
    FlowEngine.updateEdges();
    FlowEngine.autoLayout();
    FlowEngine.updateEdges();
    FlowEngine.updateMinimap();
    FlowEngine.focusOnStart(1.2);
    
    MapData.saveImmediate();
    
    GenProgress.success(`地图生成完成！\n节点: ${finalNodes.length}个\n连接: ${validEdges.length}条`);
    
  } catch(e) {
    GenProgress.error(String(e.message || e));
    showToast("生成地图失败：" + String(e.message || e), "error");
  }
}

/**
 * 获取相邻节点摘要（用于保持叙事连贯）
 */
function getNeighborSummaries(currentBatch, allNodes, edges, detailsMap) {
  const batchIds = new Set(currentBatch.map(n => n.id));
  const neighborIds = new Set();
  
  for (const edge of edges) {
    if (batchIds.has(edge.source) && !batchIds.has(edge.target)) {
      neighborIds.add(edge.target);
    }
    if (batchIds.has(edge.target) && !batchIds.has(edge.source)) {
      neighborIds.add(edge.source);
    }
  }
  
  const summaries = [];
  for (const id of neighborIds) {
    const detail = detailsMap.get(id);
    if (detail?.summary) {
      const node = allNodes.find(n => n.id === id);
      summaries.push(`${node?.name || id}: ${detail.summary.slice(0, 60)}...`);
    }
  }
  
  return summaries.length > 0 ? summaries.join('\n') : null;
}
```

### Phase 3: 更新导出

在 `js/prompts/prompt-quest.js` 末尾更新导出：

```javascript
window.PromptQuest = {
  // 现有函数
  buildQuestlineSysPrompt,
  buildMapFromQuestsPrompt,
  buildNodesFirstPrompt,
  buildQuestsFromNodesPrompt,
  buildSystemPromptForGraph,
  buildSystemPromptForBattleMap,
  
  // 新增函数
  buildQuestlineSkeletonPrompt,
  buildNodeSkeletonPrompt,
  buildEdgeNetworkPrompt,
  buildNodeDetailBatchPrompt
};
```

在 `js/prompts.js` 中同步更新 `AppPrompts` 聚合。

---

## ✅ 验收标准

1. [ ] 每步AI输出不超过1500字符
2. [ ] 节点骨架生成成功率 > 95%
3. [ ] 边网络生成成功率 > 95%
4. [ ] 节点详情每批生成成功率 > 90%（失败时使用空描述降级）
5. [ ] 最终地图节点数量与预期一致
6. [ ] 节点间叙事保持连贯（相邻节点有线索呼应）
7. [ ] 两种模式功能完整保留

---

## 🔄 连贯性保障

### 上下文传递策略

| 步骤 | 传递的上下文 |
|------|-------------|
| 节点骨架 | 战役背景 + 任务线骨架 |
| 边网络 | 节点ID列表 + 节点类型 |
| 节点详情 | 战役背景 + 风格 + 相邻节点摘要（前60字） |

### 硬性约束

1. **边引用验证**：代码层过滤引用不存在节点的边
2. **连通性检查**：`MapData.ensureGraphConnectivity()` 确保图连通
3. **核心上下文注入**：每步都包含战役背景和风格设定

---

## 📝 实施顺序

```
1. 先在 prompt-quest.js 中添加4个新Prompt函数
2. 在 prompts.js 中更新 AppPrompts 导出
3. 在 questline.js 中添加 getNeighborSummaries() 辅助函数
4. 重构 generateMapFromQuestlines() 为分步模式
5. 测试任务优先模式
6. 类似方式重构 generateNodesFirst() 为分步模式
7. 测试地图优先模式
```

---

*最后更新：2026-01-08*