/**
 * DND 图谱地图 - 节点情报生成模块
 * 处理节点情报的AI生成
 */

const GenIntel = (() => {
  const { $, showToast } = window.AppUtils;
  const { RULE_SYSTEM_CONFIG, DIFFICULTY_TIER_CONFIG } = window.AppConfig;
  const { DEFAULT_INTEL_PROMPT } = window.AppPrompts;
  const { callChatCompletions } = window.AIService;
  
  /**
   * 生成单节点情报
   * @param {Object} n - 节点对象
   * @returns {Promise<string>} 生成的情报文本
   */
  async function generateSingleNodeIntel(n) {
    const template = $('intelPrompt')?.value || DEFAULT_INTEL_PROMPT;
    const secretsLine = n.secrets ? `秘密信息（仅参考，不要直接透露）：${n.secrets}` : "";
    
    const ruleId = $('ruleSystem')?.value || "dnd5e";
    const levelMin = parseInt($('levelMin')?.value || "1", 10) || 1;
    const levelMax = parseInt($('levelMax')?.value || "10", 10) || 10;
    const rule = RULE_SYSTEM_CONFIG[ruleId] || RULE_SYSTEM_CONFIG["dnd5e"];
    
    // 使用getTierConfig获取等级配置
    const { getTierConfig } = window.AppPrompts;
    const tier = getTierConfig ? getTierConfig(levelMin, levelMax) : { level: `${levelMin}-${levelMax}级`, enemies: "各种怪物", desc: "中等难度" };
    
    const intelPrompt = template
      .replace(/\{name\}/g, n.name || "未知地点")
      .replace(/\{type\}/g, n.type || "poi")
      .replace(/\{summary\}/g, n.summary || "无")
      .replace(/\{secrets\}/g, n.secrets || "")
      .replace(/\{secretsLine\}/g, secretsLine)
      .replace(/\{style\}/g, $('style')?.value || "dark")
      .replace(/\{ruleSystem\}/g, rule.name)
      .replace(/\{tier\}/g, `${tier.level}（${tier.desc}）`)
      .replace(/\{campaign\}/g, $('campaign')?.value?.trim() || "一个充满冒险的奇幻世界");

    const sysPrompt = `你是${rule.name}游戏的氛围描写大师，擅长用生动的语言描绘场景，让玩家身临其境。
你熟悉${rule.name}的规则术语：${rule.keywords}。
当前冒险难度是${tier.level}，典型威胁包括${tier.enemies}。
输出限制在200汉字以内，只输出情报正文，不要任何前缀或解释。`;

    const resp = await callChatCompletions([
      { role: "system", content: sysPrompt },
      { role: "user", content: intelPrompt + "\n\n【重要】输出限制在200汉字以内，精炼生动，融入规则系统特色。" }
    ], "node");
    
    const text = resp?.choices?.[0]?.message?.content?.trim() || "";
    if (!text) throw new Error("AI返回内容为空");
    return text;
  }
  
  /**
   * 生成节点情报
   */
  async function generateNodeIntel() {
    const { MapData } = window;
    const nid = window.NodeMiniState?.nodeId || MapData.selectedNodeId;
    
    if (!nid) { 
      showToast("请先选中一个节点（点击地图上的节点）", "warning"); 
      return; 
    }
    
    const n = MapData.mapData.nodes.find(x => x.id === nid);
    if (!n) { 
      showToast("找不到选中的节点", "error"); 
      return; 
    }
    
    const btnGenIntelTop = $("btnGenIntelTop");
    if (btnGenIntelTop) btnGenIntelTop.disabled = true;
    
    try {
      const text = await generateSingleNodeIntel(n);
      n.intel = text;
      MapData.saveImmediate();
      
      if (window.NodeMiniState?.nodeId === nid) {
        const intelEl = $("nodeMiniIntel");
        const intelWrap = $("nodeMiniIntelWrap");
        if (intelEl) intelEl.innerHTML = `<span style="color:#3d2914;">${text}</span>`;
        if (intelWrap) intelWrap.style.display = "block";
      }
      
      showToast(`「${n.name}」情报生成成功`, "success");
    } catch(e) {
      showToast("生成失败：" + String(e.message || e), "error");
    } finally {
      if (btnGenIntelTop) btnGenIntelTop.disabled = false;
    }
  }
  
  /**
   * 生成全部节点情报（支持并发选择）
   */
  async function generateAllNodesIntel() {
    const { MapData, AIService, GenProgress } = window;
    const { getConcurrencySettings } = window.GenUtils;
    
    const nodes = MapData.mapData.nodes || [];
    
    if (nodes.length === 0) {
      showToast("没有可用的节点", "warning");
      return;
    }
    
    const btnGenAllIntelTop = $("btnGenAllIntelTop");
    if (btnGenAllIntelTop) btnGenAllIntelTop.disabled = true;
    
    // 获取并发设置
    const concurrencySettings = getConcurrencySettings();
    const useConcurrency = concurrencySettings.enableIntel && concurrencySettings.concurrencyLimit > 1;
    
    if (useConcurrency) {
      // 使用并发模式
      await generateAllNodesIntelConcurrent(nodes, concurrencySettings);
    } else {
      // 使用顺序模式
      await generateAllNodesIntelSequential(nodes);
    }
    
    if (btnGenAllIntelTop) btnGenAllIntelTop.disabled = false;
  }
  
  /**
   * 顺序模式生成情报
   * @param {Array} nodes - 节点列表
   */
  async function generateAllNodesIntelSequential(nodes) {
    const { MapData, AIService, GenProgress } = window;
    
    let success = 0, failed = 0;
    const total = nodes.length;
    
    // 使用改进的进度显示
    GenProgress.show('顺序生成节点情报', {
      total: total,
      cancellable: true,
      onCancel: () => {}
    });
    
    const rpmStatus = AIService.RateLimiter.getStatus('node');
    GenProgress.setSubStage(`RPM限制: ${rpmStatus.limit}/分钟 | 顺序模式`);
    
    try {
      for (let i = 0; i < nodes.length; i++) {
        // 检查是否取消
        if (GenProgress.isCancelled()) {
          GenProgress.error('用户取消了操作');
          return;
        }
        
        const n = nodes[i];
        const rpmInfo = AIService.RateLimiter.getStatus('node');
        
        // 更新批次进度
        GenProgress.updateBatch(i, failed, `${n.name}`);
        GenProgress.setSubStage(`节点 ${i+1}/${total} | RPM: ${rpmInfo.current}/${rpmInfo.limit}`);
        
        try {
          const text = await generateSingleNodeIntel(n);
          n.intel = text;
          success++;
        } catch(e) {
          console.warn(`生成 ${n.name} 情报失败:`, e);
          failed++;
          
          // 使用人性化错误处理
          const parsed = AIService.parseError ? AIService.parseError(e) : { title: String(e) };
          GenProgress.setSubStage(`⚠ ${n.name}: ${parsed.title}`);
          
          if (String(e).includes('429') || String(e).toLowerCase().includes('rate')) {
            GenProgress.setSubStage('遇到速率限制，等待30秒...');
            await new Promise(r => setTimeout(r, 30000));
          }
        }
        
        // 定期保存
        if ((i + 1) % 5 === 0 || i === nodes.length - 1) {
          MapData.saveImmediate();
        }
      }
      
      // 最终更新
      GenProgress.updateBatch(total, failed, '完成');
      GenProgress.success(`成功生成 ${success} 个节点情报`);
      
      updateNodeMiniIntel();
    } catch(e) {
      GenProgress.error(String(e.message || e));
    }
  }
  
  /**
   * 并发模式生成情报
   * @param {Array} nodes - 节点列表
   * @param {Object} settings - 并发设置
   */
  async function generateAllNodesIntelConcurrent(nodes, settings) {
    const { MapData, AIService, GenProgress } = window;
    const { asyncPool } = window.GenUtils;
    const { concurrencyLimit, apiEndpoint, respectRpm } = settings;
    
    const total = nodes.length;
    const apiName = apiEndpoint === 'main' ? '主API' : '子API';
    
    GenProgress.show('并发生成节点情报', {
      total: total,
      cancellable: true,
      onCancel: () => {}
    });
    
    GenProgress.update(5, '准备并发任务...');
    GenProgress.setSubStage(`${total}个节点 × ${concurrencyLimit}并发 | ${apiName}${respectRpm ? ' [遵循RPM]' : ''}`);
    
    let completedCount = 0;
    let failedCount = 0;
    
    try {
      // 使用并发池处理所有节点
      await asyncPool(concurrencyLimit, nodes, async (node, index) => {
        // 检查是否取消
        if (GenProgress.isCancelled()) {
          return;
        }
        
        // 如果需要遵循RPM限制，在请求前等待
        if (respectRpm) {
          await AIService.RateLimiter.waitForSlot(apiEndpoint);
        }
        
        try {
          const text = await generateSingleNodeIntel(node);
          node.intel = text;
          completedCount++;
          GenProgress.updateBatch(completedCount, failedCount, `✓ ${node.name}`);
        } catch (e) {
          console.warn(`并发生成 ${node.name} 情报失败:`, e);
          failedCount++;
          
          const parsed = AIService.parseError ? AIService.parseError(e) : { title: String(e) };
          GenProgress.setSubStage(`⚠ ${node.name}: ${parsed.title}`);
        }
        
        // 定期保存
        if ((completedCount + failedCount) % 5 === 0) {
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
      
      GenProgress.updateBatch(total, failedCount, '完成');
      GenProgress.success(`并发生成完成！成功 ${completedCount - failedCount} 个（${apiName}×${concurrencyLimit}）`);
      
      updateNodeMiniIntel();
    } catch(e) {
      GenProgress.error(String(e.message || e));
    }
  }
  
  /**
   * 更新节点小窗口的情报显示
   */
  function updateNodeMiniIntel() {
    const { MapData } = window;
    if (window.NodeMiniState?.open) {
      const n = MapData.mapData.nodes.find(x => x.id === window.NodeMiniState.nodeId);
      if (n && n.intel) {
        const intelWrap = $("nodeMiniIntelWrap");
        const intelEl = $("nodeMiniIntel");
        if (intelWrap && intelEl) {
          intelEl.innerHTML = `<span style="color:#3d2914;">${n.intel}</span>`;
          intelWrap.style.display = "block";
        }
      }
    }
  }
  
  return {
    generateSingleNodeIntel,
    generateNodeIntel,
    generateAllNodesIntel,
    updateNodeMiniIntel
  };
})();

window.GenIntel = GenIntel;