/**
 * DND 图谱地图 - NPC生成模块
 * 处理NPC角色的AI生成及角色卡面板
 */

const GenNPC = (() => {
  const { $, safeJsonParseFromText, showToast } = window.AppUtils;
  const { buildNPCGeneratorPrompt, getRulePromptConfig } = window.AppPrompts;
  const { callChatCompletions } = window.AIService;
  
  /**
   * 根据规则系统生成NPC角色卡面板HTML
   * @param {Object} npc - NPC数据
   * @param {string} ruleSystem - 规则系统
   * @returns {string} 角色卡面板HTML
   */
  function generateNPCSheetHTML(npc, ruleSystem) {
    const stats = npc.stats || {};
    
    switch (ruleSystem) {
      case 'coc7':
      case 'coc6':
        return generateCOCSheet(npc, stats, ruleSystem);
      case 'pf2e':
        return generatePF2eSheet(npc, stats);
      case 'dnd5e':
      default:
        return generateDND5eSheet(npc, stats);
    }
  }
  
  /**
   * 生成D&D 5e风格角色卡
   */
  function generateDND5eSheet(npc, stats) {
    const attitudeColors = { 'friendly': '#2d8a2d', 'neutral': '#a16207', 'hostile': '#dc3545' };
    const attitudeLabels = { 'friendly': '友善', 'neutral': '中立', 'hostile': '敌对' };
    const attColor = attitudeColors[npc.attitude] || attitudeColors['neutral'];
    const attLabel = attitudeLabels[npc.attitude] || '中立';
    
    return `
      <div class="npc-sheet dnd5e">
        <!-- 头部：名称和基本信息 -->
        <div class="sheet-header">
          <div class="sheet-name">${npc.name}</div>
          <div class="sheet-subtitle">${npc.title || npc.class || '未知职业'}</div>
          <div class="sheet-meta">
            <span class="meta-item">${npc.race || '未知种族'}</span>
            <span class="meta-divider">·</span>
            <span class="meta-item">${npc.alignment || 'N'}</span>
            <span class="meta-divider">·</span>
            <span class="meta-item attitude" style="color:${attColor}">${attLabel}</span>
          </div>
        </div>
        
        <!-- 核心属性区 -->
        <div class="sheet-section stats-section">
          <div class="section-title">⚔️ 战斗数据</div>
          <div class="stat-grid dnd">
            <div class="stat-box">
              <div class="stat-label">等级</div>
              <div class="stat-value">${stats.level || 1}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">生命值</div>
              <div class="stat-value hp">${stats.hp || 10}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">护甲等级</div>
              <div class="stat-value ac">${stats.ac || 10}</div>
            </div>
          </div>
          ${stats.abilities ? `
            <div class="abilities-section">
              <div class="abilities-label">特殊能力</div>
              <div class="abilities-content">${stats.abilities}</div>
            </div>
          ` : ''}
        </div>
        
        <!-- 外貌描述 -->
        ${npc.appearance ? `
          <div class="sheet-section">
            <div class="section-title">👤 外貌</div>
            <div class="section-content">${npc.appearance}</div>
          </div>
        ` : ''}
        
        <!-- 性格特点 -->
        ${npc.personality ? `
          <div class="sheet-section">
            <div class="section-title">💭 性格</div>
            <div class="section-content">${npc.personality}</div>
          </div>
        ` : ''}
        
        <!-- 动机目标 -->
        ${npc.motivation ? `
          <div class="sheet-section">
            <div class="section-title">🎯 动机</div>
            <div class="section-content">${npc.motivation}</div>
          </div>
        ` : ''}
        
        <!-- 提供的服务 -->
        ${npc.services && npc.services.length > 0 ? `
          <div class="sheet-section">
            <div class="section-title">🛠️ 服务</div>
            <div class="services-list">
              ${npc.services.map(s => `<span class="service-tag">${s}</span>`).join('')}
            </div>
          </div>
        ` : ''}
        
        <!-- 任务线索 -->
        ${npc.questHooks && npc.questHooks.length > 0 ? `
          <div class="sheet-section">
            <div class="section-title">💡 任务线索</div>
            <div class="quest-hooks-list">
              ${npc.questHooks.map(q => `<div class="quest-hook-item">• ${q}</div>`).join('')}
            </div>
          </div>
        ` : ''}
        
        <!-- GM专属：秘密 -->
        ${npc.secret ? `
          <details class="sheet-section secret-section">
            <summary class="section-title secret-title">🔒 秘密（GM专用）</summary>
            <div class="section-content secret-content">${npc.secret}</div>
          </details>
        ` : ''}
        
        <!-- 位置信息 -->
        <div class="sheet-footer">
          <span class="location-info">📍 ${npc.location || '未知位置'}</span>
        </div>
      </div>
    `;
  }
  
  /**
   * 生成COC风格角色卡
   */
  function generateCOCSheet(npc, stats, ruleSystem) {
    const attitudeColors = { 'friendly': '#2d8a2d', 'neutral': '#a16207', 'hostile': '#dc3545' };
    const attitudeLabels = { 'friendly': '友善', 'neutral': '中立', 'hostile': '敌对' };
    const attColor = attitudeColors[npc.attitude] || attitudeColors['neutral'];
    const attLabel = attitudeLabels[npc.attitude] || '中立';
    
    // COC属性名称
    const cocAttrs = [
      { key: 'str', label: '力量', short: 'STR' },
      { key: 'con', label: '体质', short: 'CON' },
      { key: 'siz', label: '体型', short: 'SIZ' },
      { key: 'dex', label: '敏捷', short: 'DEX' },
      { key: 'app', label: '外貌', short: 'APP' },
      { key: 'int', label: '智力', short: 'INT' },
      { key: 'pow', label: '意志', short: 'POW' },
      { key: 'edu', label: '教育', short: 'EDU' }
    ];
    
    return `
      <div class="npc-sheet coc">
        <!-- 头部 -->
        <div class="sheet-header coc-header">
          <div class="sheet-name">${npc.name}</div>
          <div class="sheet-subtitle">${npc.title || npc.class || '调查员'}</div>
          <div class="sheet-meta">
            <span class="meta-item">${npc.nationality || '未知国籍'}</span>
            <span class="meta-divider">·</span>
            <span class="meta-item">${npc.moralTendency || '理性'}</span>
            <span class="meta-divider">·</span>
            <span class="meta-item attitude" style="color:${attColor}">${attLabel}</span>
          </div>
        </div>
        
        <!-- COC八维属性 -->
        <div class="sheet-section stats-section">
          <div class="section-title">📊 属性</div>
          <div class="stat-grid coc-attrs">
            ${cocAttrs.map(attr => `
              <div class="stat-box coc-attr">
                <div class="stat-label">${attr.short}</div>
                <div class="stat-value">${stats[attr.key] || 50}</div>
                <div class="stat-half">${Math.floor((stats[attr.key] || 50) / 2)}</div>
                <div class="stat-fifth">${Math.floor((stats[attr.key] || 50) / 5)}</div>
              </div>
            `).join('')}
          </div>
        </div>
        
        <!-- 衍生属性 -->
        <div class="sheet-section derived-section">
          <div class="derived-grid">
            <div class="derived-box san-box">
              <div class="derived-label">理智值 SAN</div>
              <div class="derived-value">${stats.san || 50}</div>
            </div>
            <div class="derived-box luck-box">
              <div class="derived-label">幸运</div>
              <div class="derived-value">${stats.luck || 50}</div>
            </div>
            <div class="derived-box hp-box">
              <div class="derived-label">HP</div>
              <div class="derived-value">${stats.hp || Math.floor(((stats.con || 50) + (stats.siz || 50)) / 10)}</div>
            </div>
            <div class="derived-box mp-box">
              <div class="derived-label">MP</div>
              <div class="derived-value">${stats.mp || Math.floor((stats.pow || 50) / 5)}</div>
            </div>
          </div>
        </div>
        
        <!-- 关键技能 -->
        ${stats.keySkills ? `
          <div class="sheet-section">
            <div class="section-title">🎓 关键技能</div>
            <div class="skills-content">${stats.keySkills}</div>
          </div>
        ` : ''}
        
        <!-- 外貌描述 -->
        ${npc.appearance ? `
          <div class="sheet-section">
            <div class="section-title">👤 外貌</div>
            <div class="section-content">${npc.appearance}</div>
          </div>
        ` : ''}
        
        <!-- 性格特点 -->
        ${npc.personality ? `
          <div class="sheet-section">
            <div class="section-title">💭 性格</div>
            <div class="section-content">${npc.personality}</div>
          </div>
        ` : ''}
        
        <!-- 动机目标 -->
        ${npc.motivation ? `
          <div class="sheet-section">
            <div class="section-title">🎯 动机</div>
            <div class="section-content">${npc.motivation}</div>
          </div>
        ` : ''}
        
        <!-- 提供的服务 -->
        ${npc.services && npc.services.length > 0 ? `
          <div class="sheet-section">
            <div class="section-title">🛠️ 提供的帮助</div>
            <div class="services-list">
              ${npc.services.map(s => `<span class="service-tag">${s}</span>`).join('')}
            </div>
          </div>
        ` : ''}
        
        <!-- 线索 -->
        ${npc.questHooks && npc.questHooks.length > 0 ? `
          <div class="sheet-section">
            <div class="section-title">💡 可能提供的线索</div>
            <div class="quest-hooks-list">
              ${npc.questHooks.map(q => `<div class="quest-hook-item">• ${q}</div>`).join('')}
            </div>
          </div>
        ` : ''}
        
        <!-- GM专属：秘密 -->
        ${npc.secret ? `
          <details class="sheet-section secret-section">
            <summary class="section-title secret-title">🔒 秘密（GM专用）</summary>
            <div class="section-content secret-content">${npc.secret}</div>
          </details>
        ` : ''}
        
        <!-- 位置信息 -->
        <div class="sheet-footer">
          <span class="location-info">📍 ${npc.location || '未知位置'}</span>
        </div>
      </div>
    `;
  }
  
  /**
   * 生成PF2e风格角色卡
   */
  function generatePF2eSheet(npc, stats) {
    const attitudeColors = { 'friendly': '#2d8a2d', 'neutral': '#a16207', 'hostile': '#dc3545' };
    const attitudeLabels = { 'friendly': '友善', 'neutral': '中立', 'hostile': '敌对' };
    const attColor = attitudeColors[npc.attitude] || attitudeColors['neutral'];
    const attLabel = attitudeLabels[npc.attitude] || '中立';
    
    return `
      <div class="npc-sheet pf2e">
        <!-- 头部 -->
        <div class="sheet-header pf2e-header">
          <div class="sheet-name">${npc.name}</div>
          <div class="sheet-subtitle">${npc.title || npc.class || '未知职业'}</div>
          <div class="sheet-meta">
            <span class="meta-item">${npc.race || '未知种族'}</span>
            <span class="meta-divider">·</span>
            <span class="meta-item">${npc.alignment || 'N'}</span>
            <span class="meta-divider">·</span>
            <span class="meta-item attitude" style="color:${attColor}">${attLabel}</span>
          </div>
        </div>
        
        <!-- 核心属性区 -->
        <div class="sheet-section stats-section">
          <div class="section-title">⚔️ 战斗数据</div>
          <div class="stat-grid pf2e">
            <div class="stat-box">
              <div class="stat-label">等级</div>
              <div class="stat-value">${stats.level || 1}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">生命值</div>
              <div class="stat-value hp">${stats.hp || 15}</div>
            </div>
            <div class="stat-box">
              <div class="stat-label">护甲等级</div>
              <div class="stat-value ac">${stats.ac || 15}</div>
            </div>
          </div>
          ${stats.abilities ? `
            <div class="abilities-section">
              <div class="abilities-label">特殊能力（三动作系统）</div>
              <div class="abilities-content">${stats.abilities}</div>
            </div>
          ` : ''}
        </div>
        
        <!-- 外貌描述 -->
        ${npc.appearance ? `
          <div class="sheet-section">
            <div class="section-title">👤 外貌</div>
            <div class="section-content">${npc.appearance}</div>
          </div>
        ` : ''}
        
        <!-- 性格特点 -->
        ${npc.personality ? `
          <div class="sheet-section">
            <div class="section-title">💭 性格</div>
            <div class="section-content">${npc.personality}</div>
          </div>
        ` : ''}
        
        <!-- 动机目标 -->
        ${npc.motivation ? `
          <div class="sheet-section">
            <div class="section-title">🎯 动机</div>
            <div class="section-content">${npc.motivation}</div>
          </div>
        ` : ''}
        
        <!-- 提供的服务 -->
        ${npc.services && npc.services.length > 0 ? `
          <div class="sheet-section">
            <div class="section-title">🛠️ 服务</div>
            <div class="services-list">
              ${npc.services.map(s => `<span class="service-tag">${s}</span>`).join('')}
            </div>
          </div>
        ` : ''}
        
        <!-- 任务线索 -->
        ${npc.questHooks && npc.questHooks.length > 0 ? `
          <div class="sheet-section">
            <div class="section-title">💡 任务线索</div>
            <div class="quest-hooks-list">
              ${npc.questHooks.map(q => `<div class="quest-hook-item">• ${q}</div>`).join('')}
            </div>
          </div>
        ` : ''}
        
        <!-- GM专属：秘密 -->
        ${npc.secret ? `
          <details class="sheet-section secret-section">
            <summary class="section-title secret-title">🔒 秘密（GM专用）</summary>
            <div class="section-content secret-content">${npc.secret}</div>
          </details>
        ` : ''}
        
        <!-- 位置信息 -->
        <div class="sheet-footer">
          <span class="location-info">📍 ${npc.location || '未知位置'}</span>
        </div>
      </div>
    `;
  }
  
  /**
   * 为单个节点批次生成NPC
   * @param {Array} nodes - 节点列表
   * @param {string} campaign - 战役背景
   * @param {string} ruleSystem - 规则系统
   * @param {number} levelMin - 最低等级
   * @param {number} levelMax - 最高等级
   * @param {string} questInfo - 任务信息
   * @param {string} apiEndpoint - API端点
   * @param {boolean} respectRpm - 是否遵循RPM限制
   * @returns {Promise<Array>} 生成的NPC列表
   */
  async function generateNPCsForNodeBatch(nodes, campaign, ruleSystem, levelMin, levelMax, questInfo, apiEndpoint = 'node', respectRpm = true) {
    // 如果需要遵循RPM限制，在请求前等待
    if (respectRpm) {
      await window.AIService.RateLimiter.waitForSlot(apiEndpoint);
    }
    
    const nodesSummary = nodes.map(n => ({
      id: n.id,
      name: n.name,
      type: n.type,
      summary: n.summary?.slice(0, 80) || ""
    }));
    
    // 根据节点类型确定NPC数量
    const npcCounts = nodes.map(n => {
      const type = n.type || 'poi';
      if (['city', 'town', 'village', 'port', 'tavern', 'shop'].includes(type)) {
        return { min: 2, max: 4 };
      } else if (['waystation', 'temple', 'camp', 'faction'].includes(type)) {
        return { min: 1, max: 2 };
      } else {
        return { min: 0, max: 1 };
      }
    });
    
    const totalMin = npcCounts.reduce((sum, c) => sum + c.min, 0);
    const totalMax = npcCounts.reduce((sum, c) => sum + c.max, 0);
    
    const userPrompt = `请为以下节点生成NPC角色。

【战役背景】
${campaign || "一个充满冒险的奇幻世界"}
${questInfo}

【节点列表】
${JSON.stringify(nodesSummary, null, 2)}

【要求】
- 为这批节点生成 ${totalMin}-${totalMax} 个NPC
- 每个NPC的location必须对应上面节点列表中的有效节点ID
- NPC类型多样化：任务发布者、商人、守卫、学者、神官、可疑人物等

请严格按照JSON格式输出。`;

    const resp = await callChatCompletions([
      { role: "system", content: buildNPCGeneratorPrompt(ruleSystem, levelMin, levelMax) },
      { role: "user", content: userPrompt }
    ], apiEndpoint);
    
    const text = resp?.choices?.[0]?.message?.content ?? "";
    const npcData = safeJsonParseFromText(text);
    
    if (!npcData || !Array.isArray(npcData.npcs)) {
      return [];
    }
    
    return npcData.npcs;
  }
  
  /**
   * 生成NPC（支持并发选择）
   */
  async function generateNPCs() {
    const { MapData, AIService, GenProgress } = window;
    const { getConcurrencySettings, asyncPool } = window.GenUtils;
    
    if (!MapData.mapData.nodes || MapData.mapData.nodes.length === 0) {
      showToast("请先生成地图节点", "warning");
      return;
    }
    
    const campaign = $('campaign');
    const ruleSystem = $('ruleSystem');
    const levelMin = $('levelMin');
    const levelMax = $('levelMax');
    
    const btnGenNPCs = $('btnGenNPCs');
    if (btnGenNPCs) btnGenNPCs.disabled = true;
    
    // 获取并发设置
    const concurrencySettings = getConcurrencySettings();
    const useConcurrency = concurrencySettings.enableNPC && concurrencySettings.concurrencyLimit > 1;
    const { concurrencyLimit, apiEndpoint, batchSize, respectRpm } = concurrencySettings;
    
    // 将节点分批
    const nodes = MapData.mapData.nodes;
    const batches = [];
    for (let i = 0; i < nodes.length; i += batchSize) {
      batches.push(nodes.slice(i, i + batchSize));
    }
    
    // 使用改进的进度显示
    const apiName = apiEndpoint === 'main' ? '主API' : '子API';
    const modeLabel = useConcurrency ? `并发生成NPC角色` : `顺序生成NPC角色`;
    GenProgress.show(modeLabel, {
      total: batches.length,
      cancellable: true,
      onCancel: () => {}
    });
    
    GenProgress.update(5, '分析地图节点...');
    const modeDesc = useConcurrency
      ? `${batches.length}批 × ${concurrencyLimit}并发 | ${apiName}${respectRpm ? ' [遵循RPM]' : ''}`
      : `${batches.length}批 × 顺序执行 | ${apiName}`;
    GenProgress.setSubStage(modeDesc);
    
    try {
      const questlines = MapData.currentQuestlines || MapData.mapData.questlines;
      let questInfo = "";
      if (questlines) {
        questInfo = `\n【任务线信息】\n主线：${questlines.mainQuest?.name || "无"}\n支线：${(questlines.sideQuests || []).map(sq => sq.name).join(", ") || "无"}`;
      }
      
      const campaignText = campaign?.value?.trim() || "一个充满冒险的奇幻世界";
      const ruleSystemVal = ruleSystem?.value || "dnd5e";
      const levelMinVal = parseInt(levelMin?.value || "1", 10) || 1;
      const levelMaxVal = parseInt(levelMax?.value || "10", 10) || 10;
      
      // 使用并发池或顺序执行
      let completedBatches = 0;
      let failedBatches = 0;
      
      const effectiveConcurrency = useConcurrency ? concurrencyLimit : 1;
      const allNpcs = await asyncPool(effectiveConcurrency, batches, async (batch, index) => {
        // 检查是否取消
        if (GenProgress.isCancelled()) {
          return [];
        }
        
        try {
          const batchNodeNames = batch.map(n => n.name).join(', ');
          GenProgress.setSubStage(`批次 ${index + 1}: ${batchNodeNames.slice(0, 40)}...`);
          
          const npcs = await generateNPCsForNodeBatch(
            batch,
            campaignText,
            ruleSystemVal,
            levelMinVal,
            levelMaxVal,
            questInfo,
            apiEndpoint,
            respectRpm
          );
          
          completedBatches++;
          GenProgress.updateBatch(completedBatches, failedBatches, `批次 ${index + 1} 完成 (${npcs.length}个NPC)`);
          
          return npcs;
        } catch (e) {
          console.warn(`批次 ${index + 1} 生成失败:`, e);
          failedBatches++;
          
          const parsed = AIService.parseError ? AIService.parseError(e) : { title: String(e) };
          GenProgress.setSubStage(`⚠ 批次 ${index + 1}: ${parsed.title}`);
          
          return [];
        }
      });
      
      // 检查是否被取消
      if (GenProgress.isCancelled()) {
        GenProgress.error('用户取消了操作');
        return;
      }
      
      GenProgress.update(80, '合并NPC数据...');
      GenProgress.setSubStage('去重并整理NPC列表...');
      
      // 合并所有NPC，去重
      const mergedNpcs = [];
      const seenIds = new Set();
      
      for (const batchNpcs of allNpcs) {
        for (const npc of batchNpcs) {
          if (!npc.id) {
            npc.id = `npc_${Math.random().toString(16).slice(2, 8)}`;
          }
          if (!seenIds.has(npc.id)) {
            seenIds.add(npc.id);
            mergedNpcs.push(npc);
          }
        }
      }
      
      if (mergedNpcs.length === 0) {
        throw new Error("所有批次都未能生成有效NPC");
      }
      
      GenProgress.update(90, '关联NPC到节点...');
      GenProgress.setSubStage('将NPC分配到对应地点...');
      
      MapData.mapData.npcs = mergedNpcs;
      
      // 构建节点ID和名称的映射
      const nodeIdMap = new Map();
      const nodeNameMap = new Map();
      for (const node of MapData.mapData.nodes) {
        nodeIdMap.set(node.id, node);
        nodeIdMap.set(node.id.toLowerCase(), node);
        if (node.name) {
          nodeNameMap.set(node.name, node);
          nodeNameMap.set(node.name.toLowerCase(), node);
        }
      }
      
      // 将NPC关联到对应的节点
      const nodeNpcMap = new Map();
      for (const npc of mergedNpcs) {
        if (npc.location) {
          let targetNode = nodeIdMap.get(npc.location) || nodeIdMap.get(npc.location.toLowerCase());
          
          if (!targetNode) {
            targetNode = nodeNameMap.get(npc.location) || nodeNameMap.get(npc.location.toLowerCase());
          }
          
          if (targetNode) {
            const nodeId = targetNode.id;
            npc.location = nodeId;
            
            if (!nodeNpcMap.has(nodeId)) {
              nodeNpcMap.set(nodeId, []);
            }
            nodeNpcMap.get(nodeId).push({
              id: npc.id,
              name: npc.name,
              title: npc.title || npc.class,
              attitude: npc.attitude
            });
          } else {
            console.warn(`[NPC] 无法找到位置 "${npc.location}" 对应的节点，NPC: ${npc.name}`);
          }
        }
      }
      
      // 更新节点的NPC列表
      let linkedCount = 0;
      for (const node of MapData.mapData.nodes) {
        if (nodeNpcMap.has(node.id)) {
          node.npcs = nodeNpcMap.get(node.id);
          linkedCount += node.npcs.length;
        } else {
          node.npcs = [];
        }
      }
      
      MapData.saveImmediate();
      
      renderNPCPreview(mergedNpcs);
      
      // 更新NPC计数badge
      const npcCountBadge = $('npcCountBadge');
      if (npcCountBadge) {
        npcCountBadge.textContent = `${mergedNpcs.length}人`;
      }
      
      // 启用查看按钮
      const btnViewNPCs = $('btnViewNPCs');
      if (btnViewNPCs) {
        btnViewNPCs.disabled = false;
      }
      
      const successBatches = allNpcs.filter(b => b.length > 0).length;
      const concurrencyDesc = useConcurrency ? `${apiName}×${concurrencyLimit}并发` : `顺序执行`;
      GenProgress.success(`NPC生成成功！共 ${mergedNpcs.length} 个NPC\n${successBatches}/${batches.length} 批次成功（${concurrencyDesc}）\n已关联到 ${nodeNpcMap.size} 个节点`);
      showToast(`NPC生成成功：${mergedNpcs.length} 个角色（${concurrencyDesc}）`, "success");
      
    } catch(e) {
      GenProgress.error(String(e.message || e));
      showToast("生成NPC失败：" + String(e.message || e), "error");
    } finally {
      if (btnGenNPCs) btnGenNPCs.disabled = false;
    }
  }
  
  /**
   * 渲染NPC预览
   * @param {Array} npcs - NPC列表
   */
  function renderNPCPreview(npcs) {
    const npcPreview = $('npcPreview');
    if (!npcPreview) return;
    
    const attitudeColors = { 'friendly': '#2d8a2d', 'neutral': '#a16207', 'hostile': '#dc3545' };
    const attitudeLabels = { 'friendly': '友善', 'neutral': '中立', 'hostile': '敌对' };
    
    let html = `<div style="font-weight:700;color:#3d2914;margin-bottom:8px;">👥 NPC角色 (${npcs.length}人)</div>`;
    html += `<div style="display:flex;flex-direction:column;gap:6px;max-height:200px;overflow-y:auto;">`;
    
    for (const npc of npcs) {
      const attColor = attitudeColors[npc.attitude] || attitudeColors['neutral'];
      const attLabel = attitudeLabels[npc.attitude] || '中立';
      
      html += `<div style="background:rgba(0,0,0,0.05);border:1px solid #8b7355;border-radius:6px;padding:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <span style="font-weight:600;color:#3d2914;font-size:12px;">${npc.name}</span>
          <span style="font-size:10px;color:${attColor};border:1px solid ${attColor};border-radius:4px;padding:1px 4px;">${attLabel}</span>
        </div>
        <div class="tiny" style="color:#6d5a45;">${npc.title || npc.class} | ${npc.race || "人类"}</div>
        <div class="tiny" style="color:#8b7355;">📍 ${npc.location}</div>
      </div>`;
    }
    
    html += `</div>`;
    npcPreview.innerHTML = html;
  }
  
  return {
    generateNPCsForNodeBatch,
    generateNPCs,
    renderNPCPreview,
    generateNPCSheetHTML
  };
})();

window.GenNPC = GenNPC;