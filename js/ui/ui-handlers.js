/**
 * DND 图谱地图 - UI交互处理模块（主入口）
 * 协调各UI子模块，处理核心UI事件绑定
 */

const UIHandlers = (() => {
  const { $, showToast, makeDraggable, rollDice, readFileAsDataUrl } = window.AppUtils;
  const { DEFAULT_SYS_PROMPT, DEFAULT_BM_EDITABLE, DEFAULT_INTEL_PROMPT, getRulePromptConfig, saveRulePromptConfig, resetRulePromptConfig, exportRuleSystemPrompts, importRuleSystemPrompts } = window.AppPrompts;

  // 当前激活的面板
  let activePanel = null;

  // 关闭所有面板
  function closeAllPanels() {
    document.querySelectorAll('.dropPanel').forEach(p => {
      if (p.id === 'nodeMini') return;
      if (!p.style.position || p.style.position !== 'fixed') p.classList.remove('show');
    });
    document.querySelectorAll('.tabBtn').forEach(t => t.classList.remove('active'));
    activePanel = null;

    // 同步更新窗口管理器状态
    if (window.WindowManager && typeof window.WindowManager.updateTabBar === 'function') {
      window.WindowManager.updateTabBar();
    }
  }

  // 切换面板
  function togglePanel(panelId, tabEl) {
    const panel = $(panelId);
    if (!panel) return;
    if (activePanel === panelId) {
      closeAllPanels();
    } else {
      closeAllPanels();
      panel.classList.add('show');
      if (tabEl) tabEl.classList.add('active');
      activePanel = panelId;
      const tabRect = tabEl.getBoundingClientRect();
      panel.style.left = tabRect.left + 'px';

      // 当打开 Token 面板时，更新估算
      if (panelId === 'panelTokens') {
        updateTokenPanel();
      }
    }
  }

  // 显示/隐藏弹窗
  function showPopup(el) { if (el) el.style.display = 'block'; }
  function hidePopup(el) { if (el) el.style.display = 'none'; }

  // 切换Prompt窗口
  function togglePromptWin() {
    closeAllPanels();
    const promptWin = $('promptWin');
    if (promptWin) promptWin.style.display = promptWin.style.display === 'block' ? 'none' : 'block';
    window.MapData?.saveAll();
  }

  // 重置系统Prompt
  function resetSysPrompt() {
    const sysPrompt = $('sysPrompt');
    if (sysPrompt) sysPrompt.value = DEFAULT_SYS_PROMPT;
    window.MapData?.saveAll();
  }

  // 切换站位图窗口
  function toggleEncounterWin() {
    closeAllPanels();
    const encWin = $('encWin');
    if (encWin) {
      const show = encWin.style.display !== 'block';
      encWin.style.display = show ? 'block' : 'none';
    }
    window.Encounter?.render();
    window.MapData?.saveAll();
  }

  // 查找并聚焦
  function findAndFocus() {
    const { MapData, FlowEngine } = window;
    const search = $('search');
    const q = search?.value?.trim().toLowerCase();
    if (!q) return;

    const candidates = MapData.mapData.nodes.filter(n =>
      (n.name || "").toLowerCase().includes(q) || (n.id || "").includes(q)
    );
    if (!candidates.length) return;

    const n = candidates[0];
    FlowEngine.centerToNode(n.id);
    MapData.selectNode(n.id);
    window.UINodeMini?.openNodeMiniFor(n.id);
  }

  // 居中所有
  function centerAll() {
    const { FlowEngine } = window;
    FlowEngine.fitView();
    const nodeMiniState = window.UINodeMini?.nodeMiniState;
    if (nodeMiniState?.open && nodeMiniState?.nodeId) {
      window.UINodeMini.anchorNodeMiniToNode(nodeMiniState.nodeId);
    }
  }

  // 绑定标签菜单
  function bindTabMenus() {
    document.querySelectorAll('.tabBtn').forEach(tab => {
      tab.addEventListener('click', (e) => {
        e.stopPropagation();
        const panelId = tab.dataset.panel;
        if (panelId) togglePanel(panelId, tab);
      });
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('.tabBtn') && !e.target.closest('.dropPanel')) {
        closeAllPanels();
      }
    });
  }

  // 防抖的AI配置自动保存
  let autoSaveAIConfigTimer = null;
  function debounceAutoSaveAIConfig() {
    clearTimeout(autoSaveAIConfigTimer);
    autoSaveAIConfigTimer = setTimeout(async () => {
      const { MapData } = window;
      await MapData.autoSaveAIConfig();
    }, 2000);
  }

  // 更新独立 Token 面板显示
  function updateTokenPanel() {
    const { GenUtils, MapData } = window;
    if (!GenUtils) return;

    try {
      const nodes = MapData?.mapData?.nodes || [];
      const npcs = MapData?.mapData?.npcs || [];
      const questChains = MapData?.mapData?.detailedQuestChains || [];
      const nodeCount = nodes.length;

      // 统计进度
      let nodesWithIntel = 0;
      let nodesWithBattleMap = 0;
      nodes.forEach(n => {
        if (n.intel && n.intel.trim()) nodesWithIntel++;
        if (n.battleMap && n.battleMap.objects && n.battleMap.objects.length > 0) nodesWithBattleMap++;
      });

      // 更新状态栏
      const statusNodes = $('tokenStatusNodes');
      const statusQuests = $('tokenStatusQuests');
      const statusNPCs = $('tokenStatusNPCs');
      const statusIntel = $('tokenStatusIntel');
      const statusBM = $('tokenStatusBM');

      if (statusNodes) statusNodes.textContent = nodeCount;
      if (statusQuests) statusQuests.textContent = questChains.length;
      if (statusNPCs) statusNPCs.textContent = npcs.length;
      if (statusIntel) statusIntel.textContent = nodeCount > 0 ? Math.round(nodesWithIntel / nodeCount * 100) + '%' : '0%';
      if (statusBM) statusBM.textContent = nodeCount > 0 ? Math.round(nodesWithBattleMap / nodeCount * 100) + '%' : '0%';

      // 获取地图生成估算
      const mapEstimate = GenUtils.estimateFullGenerationTokens();

      // 更新地图生成模式
      const mapMode = $('tokenMapMode');
      if (mapMode) mapMode.textContent = mapEstimate.isQuestFirst ? '任务优先' : '地图优先';

      // 更新步骤1
      const step1Desc = $('tokenMapStep1Desc');
      const step1Tokens = $('tokenMapStep1Tokens');
      const step1Cost = $('tokenMapStep1Cost');
      const step1Input = $('tokenMapStep1Input');
      const step1Output = $('tokenMapStep1Output');
      if (step1Desc) step1Desc.textContent = mapEstimate.isQuestFirst ? '生成任务线结构' : '生成地图节点';
      if (step1Tokens) step1Tokens.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.step1.totalTokens);
      if (step1Cost) step1Cost.textContent = GenUtils.formatCost((mapEstimate.step1.totalTokens / 1000000) * 0.375);
      if (step1Input) step1Input.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.step1.inputTokens);
      if (step1Output) step1Output.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.step1.outputTokens);

      // 更新步骤2
      const step2Desc = $('tokenMapStep2Desc');
      const step2Tokens = $('tokenMapStep2Tokens');
      const step2Cost = $('tokenMapStep2Cost');
      const step2Input = $('tokenMapStep2Input');
      const step2Output = $('tokenMapStep2Output');
      if (step2Desc) step2Desc.textContent = mapEstimate.isQuestFirst ? '生成地图节点' : '生成任务线';
      if (step2Tokens) step2Tokens.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.step2.totalTokens);
      if (step2Cost) step2Cost.textContent = GenUtils.formatCost((mapEstimate.step2.totalTokens / 1000000) * 0.375);
      if (step2Input) step2Input.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.step2.inputTokens);
      if (step2Output) step2Output.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.step2.outputTokens);

      // 更新步骤3（仅地图优先模式）
      const step3Card = $('tokenMapStep3Card');
      if (step3Card) {
        step3Card.style.display = mapEstimate.isQuestFirst ? 'none' : 'block';
      }

      // 地图生成小计
      const mapInputTotal = $('tokenMapInputTotal');
      const mapOutputTotal = $('tokenMapOutputTotal');
      const mapSubtotal = $('tokenMapSubtotal');
      if (mapInputTotal) mapInputTotal.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.total.inputTokens);
      if (mapOutputTotal) mapOutputTotal.textContent = '~' + GenUtils.formatTokenCount(mapEstimate.total.outputTokens);
      if (mapSubtotal) mapSubtotal.textContent = GenUtils.formatCost(mapEstimate.total.totalCost);

      // 获取战役内容估算
      const extraNPCCount = parseInt($('extraNPCCount')?.value || '3', 10);
      const campaignEstimate = GenUtils.estimateCampaignContentTokens(extraNPCCount);

      // 更新 API 调用次数
      const campaignCalls = $('tokenCampaignCalls');
      if (campaignCalls) campaignCalls.textContent = '~' + campaignEstimate.apiCalls.total + '次调用';

      // 更新任务链
      const questDesc = $('tokenCampaignQuestDesc');
      const questCalls = $('tokenCampaignQuestCalls');
      const questCost = $('tokenCampaignQuestCost');
      const questInput = $('tokenCampaignQuestInput');
      const questOutput = $('tokenCampaignQuestOutput');
      const questInputPer = $('tokenCampaignQuestInputPer');
      const questOutputPer = $('tokenCampaignQuestOutputPer');
      const questCount = campaignEstimate.questChains.existingCount || campaignEstimate.questChains.estimatedCount;
      if (questDesc) {
        const existing = campaignEstimate.questChains.existingCount;
        questDesc.textContent = existing > 0 ? existing + ' 条任务链（已有）' : '~' + campaignEstimate.questChains.estimatedCount + ' 条任务链';
      }
      if (questCalls) questCalls.textContent = '（×' + questCount + '次）';
      if (questCost) questCost.textContent = GenUtils.formatCost((campaignEstimate.questChains.totalTokens / 1000000) * 0.375);
      if (questInput) questInput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.questChains.inputTokens);
      if (questOutput) questOutput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.questChains.outputTokens);
      // 单次调用估算
      const questInputPerVal = questCount > 0 ? Math.round(campaignEstimate.questChains.inputTokens / questCount) : 500;
      const questOutputPerVal = questCount > 0 ? Math.round(campaignEstimate.questChains.outputTokens / questCount) : 400;
      if (questInputPer) questInputPer.textContent = '~' + GenUtils.formatTokenCount(questInputPerVal);
      if (questOutputPer) questOutputPer.textContent = '~' + GenUtils.formatTokenCount(questOutputPerVal);

      // 更新 NPC（NPC是批量生成，1次调用）
      const npcDesc = $('tokenCampaignNPCDesc');
      const npcCalls = $('tokenCampaignNPCCalls');
      const npcCost = $('tokenCampaignNPCCost');
      const npcInput = $('tokenCampaignNPCInput');
      const npcOutput = $('tokenCampaignNPCOutput');
      const npcInputPer = $('tokenCampaignNPCInputPer');
      const npcOutputPer = $('tokenCampaignNPCOutputPer');
      if (npcDesc) {
        const existing = campaignEstimate.npcs.existingCount;
        npcDesc.textContent = existing > 0 ? existing + ' 个NPC（已有）' : '~' + campaignEstimate.npcs.estimatedCount + ' 个NPC';
      }
      if (npcCalls) npcCalls.textContent = '（×1次批量）';
      if (npcCost) npcCost.textContent = GenUtils.formatCost((campaignEstimate.npcs.totalTokens / 1000000) * 0.375);
      if (npcInput) npcInput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.npcs.inputTokens);
      if (npcOutput) npcOutput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.npcs.outputTokens);
      // NPC是批量生成，单次就是总数
      if (npcInputPer) npcInputPer.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.npcs.inputTokens);
      if (npcOutputPer) npcOutputPer.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.npcs.outputTokens);

      // 更新情报
      const intelDesc = $('tokenCampaignIntelDesc');
      const intelCalls = $('tokenCampaignIntelCalls');
      const intelCost = $('tokenCampaignIntelCost');
      const intelInput = $('tokenCampaignIntelInput');
      const intelOutput = $('tokenCampaignIntelOutput');
      const intelInputPer = $('tokenCampaignIntelInputPer');
      const intelOutputPer = $('tokenCampaignIntelOutputPer');
      const intelCount = campaignEstimate.intel.nodesNeed;
      if (intelDesc) intelDesc.textContent = intelCount + ' 个节点待生成';
      if (intelCalls) intelCalls.textContent = '（×' + intelCount + '次）';
      if (intelCost) intelCost.textContent = GenUtils.formatCost((campaignEstimate.intel.totalTokens / 1000000) * 0.375);
      if (intelInput) intelInput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.intel.inputTokens);
      if (intelOutput) intelOutput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.intel.outputTokens);
      // 单次调用估算
      const intelInputPerVal = intelCount > 0 ? Math.round(campaignEstimate.intel.inputTokens / intelCount) : 800;
      const intelOutputPerVal = intelCount > 0 ? Math.round(campaignEstimate.intel.outputTokens / intelCount) : 400;
      if (intelInputPer) intelInputPer.textContent = '~' + GenUtils.formatTokenCount(intelInputPerVal);
      if (intelOutputPer) intelOutputPer.textContent = '~' + GenUtils.formatTokenCount(intelOutputPerVal);

      // 更新战斗地图
      const bmDesc = $('tokenCampaignBMDesc');
      const bmCalls = $('tokenCampaignBMCalls');
      const bmCost = $('tokenCampaignBMCost');
      const bmInput = $('tokenCampaignBMInput');
      const bmOutput = $('tokenCampaignBMOutput');
      const bmInputPer = $('tokenCampaignBMInputPer');
      const bmOutputPer = $('tokenCampaignBMOutputPer');
      const bmCount = campaignEstimate.battleMaps.nodesNeed;
      if (bmDesc) bmDesc.textContent = bmCount + ' 个节点待生成';
      if (bmCalls) bmCalls.textContent = '（×' + bmCount + '次）';
      if (bmCost) bmCost.textContent = GenUtils.formatCost((campaignEstimate.battleMaps.totalTokens / 1000000) * 0.375);
      if (bmInput) bmInput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.battleMaps.inputTokens);
      if (bmOutput) bmOutput.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.battleMaps.outputTokens);
      // 单次调用估算
      const bmInputPerVal = bmCount > 0 ? Math.round(campaignEstimate.battleMaps.inputTokens / bmCount) : 1200;
      const bmOutputPerVal = bmCount > 0 ? Math.round(campaignEstimate.battleMaps.outputTokens / bmCount) : 600;
      if (bmInputPer) bmInputPer.textContent = '~' + GenUtils.formatTokenCount(bmInputPerVal);
      if (bmOutputPer) bmOutputPer.textContent = '~' + GenUtils.formatTokenCount(bmOutputPerVal);

      // 战役内容小计
      const campaignInputTotal = $('tokenCampaignInputTotal');
      const campaignOutputTotal = $('tokenCampaignOutputTotal');
      const campaignSubtotal = $('tokenCampaignSubtotal');
      if (campaignInputTotal) campaignInputTotal.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.total.inputTokens);
      if (campaignOutputTotal) campaignOutputTotal.textContent = '~' + GenUtils.formatTokenCount(campaignEstimate.total.outputTokens);
      if (campaignSubtotal) campaignSubtotal.textContent = GenUtils.formatCost(campaignEstimate.total.totalCost);

      // 总计
      const grandTotal = $('tokenGrandTotal');
      const grandCost = $('tokenGrandCost');
      const grandInput = $('tokenGrandInput');
      const grandOutput = $('tokenGrandOutput');
      const allInputTokens = mapEstimate.total.inputTokens + campaignEstimate.total.inputTokens;
      const allOutputTokens = mapEstimate.total.outputTokens + campaignEstimate.total.outputTokens;
      const allTokens = allInputTokens + allOutputTokens;
      const allCost = mapEstimate.total.totalCost + campaignEstimate.total.totalCost;
      if (grandTotal) grandTotal.textContent = '~' + GenUtils.formatTokenCount(allTokens);
      if (grandCost) grandCost.textContent = '≈ ' + GenUtils.formatCost(allCost);
      if (grandInput) grandInput.textContent = '~' + GenUtils.formatTokenCount(allInputTokens);
      if (grandOutput) grandOutput.textContent = '~' + GenUtils.formatTokenCount(allOutputTokens);

    } catch (e) {
      console.warn('[TokenPanel] 更新失败:', e);
    }
  }

  // 绑定自动保存输入框
  function bindAutoSaveInputs() {
    const { MapData, AIService } = window;

    // AI配置相关的输入框
    const aiConfigInputs = [
      $('baseUrl'), $('apiKey'), $('model'), $('temp'), $('maxTokens'), $('timeoutSec'),
      $('baseUrlNode'), $('apiKeyNode'), $('modelNode'), $('tempNode'), $('maxTokensNode'), $('timeoutSecNode'),
      $('rpmMain'), $('rpmNode'), $('concurrencyLimit'), $('batchSize')
    ];

    // 其他自动保存的输入框
    const otherInputs = [
      $('campaign'), $('style'), $('scope'), $('ruleSystem'), $('levelMin'), $('levelMax'),
      $('density'), $('prompt'), $('sysPrompt'),
      $('mainQuestCount'), $('sideQuestCount'), $('mainNodesPerStage'), $('sideNodesPerQuest'),
      $('nestedSideDepth')
    ];

    // AI配置变更时，触发自动保存AI配置
    aiConfigInputs.forEach(el => el?.addEventListener("input", () => {
      MapData.saveAll();
      MapData.refreshMeta();
      AIService.checkAIConfigured();
      debounceAutoSaveAIConfig();
    }));

    // 其他输入框只保存地图数据
    otherInputs.forEach(el => el?.addEventListener("input", () => {
      MapData.saveAll();
      MapData.refreshMeta();
    }));

    $('allowNestedSide')?.addEventListener("change", () => {
      MapData.saveAll();
    });
    $('concurrencyApiEndpoint')?.addEventListener("change", () => {
      MapData.saveAll();
      debounceAutoSaveAIConfig();
    });
    $('concurrencyRespectRpm')?.addEventListener("change", () => {
      MapData.saveAll();
      debounceAutoSaveAIConfig();
    });

    // 并发功能开关
    ['concurrencyEnableNPC', 'concurrencyEnableIntel', 'concurrencyEnableBattleMap'].forEach(id => {
      $(id)?.addEventListener("change", () => {
        MapData.saveAll();
        debounceAutoSaveAIConfig();
      });
    });
  }

  // 绑定视图控制
  function bindViewControls() {
    const { MapData, FlowEngine } = window;

    $('darkMode')?.addEventListener("change", () => {
      document.body.classList.toggle("dark-mode", $('darkMode').checked);
      MapData.saveAll();
    });

    $('btnFind')?.addEventListener("click", findAndFocus);
    $('search')?.addEventListener("keydown", (e) => { if (e.key === "Enter") findAndFocus(); });
    $('btnCenter')?.addEventListener("click", centerAll);
    $('btnHelp')?.addEventListener("click", () => {
      showToast("快捷键：Delete删除节点 | Esc关闭弹窗 | Ctrl+Z撤销 | Ctrl+Y重做", "info", 5000);
    });
  }

  // 绑定AI控制
  function bindAIControls() {
    const { AIService, Generators, MapData, FlowEngine } = window;

    $('btnTest')?.addEventListener("click", AIService.testConnection);
    $('testNodeAI')?.addEventListener("click", AIService.testNodeConnection);

    $('btnResetAI')?.addEventListener("click", () => {
      $('baseUrl').value = "/v1";
      $('apiKey').value = "";
      $('model').value = "gemini-3-flash-preview";
      $('temp').value = "0.2";
      $('maxTokens').value = "12000";
      $('timeoutSec').value = "600";
      if ($('baseUrlNode')) $('baseUrlNode').value = "";
      if ($('apiKeyNode')) $('apiKeyNode').value = "";
      if ($('modelNode')) $('modelNode').value = "";
      if ($('rpmMain')) $('rpmMain').value = "50";
      if ($('rpmNode')) $('rpmNode').value = "50";
      if ($('concurrencyLimit')) $('concurrencyLimit').value = "50";
      MapData.saveAll();
      AIService.checkAIConfigured();
    });

    // 生成模式切换
    const genModeRadios = document.querySelectorAll('input[name="genMode"]');
    genModeRadios.forEach(radio => {
      radio.addEventListener("change", () => {
        const isQuestFirst = $('genModeQuestFirst')?.checked;
        const btnGenQuestlines = $('btnGenQuestlines');
        const btnGenNodesFirst = $('btnGenNodesFirst');

        if (btnGenQuestlines) btnGenQuestlines.style.display = isQuestFirst ? "inline-block" : "none";
        if (btnGenNodesFirst) btnGenNodesFirst.style.display = isQuestFirst ? "none" : "inline-block";

        // 重置所有步骤显示
        ['genStep1', 'genStep2A', 'genStep2B', 'genStep3B'].forEach((id, i) => {
          const el = $(id);
          if (el) el.style.display = i === 0 ? "block" : "none";
        });
      });
    });

    // 模式A（先任务后地图）
    $('btnGenQuestlines')?.addEventListener("click", Generators.generateQuestlines);
    $('btnBackToStep1A')?.addEventListener("click", () => {
      $('genStep1').style.display = "block";
      $('genStep2A').style.display = "none";
    });
    $('btnGenMapFromQuests')?.addEventListener("click", Generators.generateMapFromQuestlines);

    // 模式B（先地图后任务）
    $('btnGenNodesFirst')?.addEventListener("click", Generators.generateNodesFirst);
    $('btnBackToStep1B')?.addEventListener("click", () => {
      $('genStep1').style.display = "block";
      $('genStep2B').style.display = "none";
    });
    $('btnGenQuestsFromNodes')?.addEventListener("click", Generators.generateQuestsFromNodes);
    $('btnBackToStep2B')?.addEventListener("click", () => {
      $('genStep2B').style.display = "block";
      $('genStep3B').style.display = "none";
    });
    $('btnEditQuestlinesB')?.addEventListener("click", () => {
      if (!MapData.currentQuestlines) {
        showToast("没有可编辑的任务线", "warning");
        return;
      }
      closeAllPanels();
      showPopup($('questEditWin'));
    });
    $('btnApplyQuestsToNodes')?.addEventListener("click", Generators.applyQuestsToNodes);

    // 传统生成
    $('btnLegacyGen')?.addEventListener("click", Generators.generateNewMap);
    $('btnExpand')?.addEventListener("click", Generators.expandSelected);
    $('btnAutoLayout')?.addEventListener("click", () => FlowEngine.autoLayout());
    $('btnAutoLayoutPanel')?.addEventListener("click", () => FlowEngine.autoLayout());

    // 重新生成地图
    $('btnRegenerateMap')?.addEventListener("click", Generators.regenerateMap);

    // NPC和详细任务链生成
    $('btnGenNPCs')?.addEventListener("click", async () => {
      await Generators.generateNPCs();
      const npcPreview = $('npcPreview');
      if (npcPreview && window.MapData?.mapData?.npcs?.length > 0) {
        npcPreview.style.display = 'block';
      }
    });

    $('btnGenDetailedQuests')?.addEventListener("click", async () => {
      await Generators.generateDetailedQuestChains();
      const questChainPreview = $('questChainPreview');
      if (questChainPreview && window.MapData?.mapData?.detailedQuestChains?.length > 0) {
        questChainPreview.style.display = 'block';
      }
    });
  }

  // 绑定文件控制
  function bindFileControls() {
    const { MapData } = window;
    const file = $('file');

    $('btnExport')?.addEventListener("click", MapData.exportMap);
    $('btnImport')?.addEventListener("click", () => file?.click());

    file?.addEventListener("change", async () => {
      const f = file.files?.[0];
      file.value = "";
      if (!f) return;
      try {
        MapData.importMapText(await f.text());
        showToast("导入成功", "success");
      } catch (e) {
        showToast("导入失败：" + String(e.message || e), "error");
      }
    });

    $('btnNew')?.addEventListener("click", () => {
      if (!confirm("新建会覆盖当前未导出的内容，确定？")) return;
      MapData.newMap();
    });
  }

  // 绑定悬浮窗口
  function bindFloatWindows() {
    const { MapData, BattleMap, Generators } = window;

    // 小地图悬浮窗
    $('btnNodeMiniOpenBM')?.addEventListener("click", () => {
      closeAllPanels();

      const bmFloat = $('bmFloat');
      if (bmFloat) {
        if (window.WindowManager) {
          const savedPos = window.WindowManager.getPosition('bmFloat');
          if (savedPos && savedPos.left && savedPos.top) {
            bmFloat.style.left = savedPos.left;
            bmFloat.style.top = savedPos.top;
            bmFloat.style.right = 'auto';
            bmFloat.style.transform = 'none';
          }
        }
        bmFloat.style.display = 'block';
      }

      const nodeMiniState = window.UINodeMini?.nodeMiniState;
      BattleMap.load(nodeMiniState?.nodeId || MapData.selectedNodeId || null);
      MapData.saveAll();
    });

    // 节点悬浮窗内的"战役"快捷按钮
    $('btnNodeMiniOpenQuest')?.addEventListener("click", (e) => {
      e.stopPropagation();
      const panelQuest = $('panelQuest');
      const tabQuest = $('tabQuest');
      if (panelQuest && tabQuest) {
        closeAllPanels();
        panelQuest.classList.add('show');
        tabQuest.classList.add('active');
      }
    });

    $('btnNodeMiniGenBM')?.addEventListener("click", Generators.generateNodeBattleMap);

    // 批量生成战斗地图
    $('btnGenAllBattleMaps')?.addEventListener("click", async (e) => {
      e.stopPropagation();
      if (!confirm("将为所有节点生成战斗地图，这可能需要较长时间，是否继续？")) return;
      await Generators.generateAllBattleMaps();
    });

    // 情报生成按钮
    $("btnGenIntelPanel")?.addEventListener("click", (e) => {
      e.stopPropagation();
      window.UINodeMini?.generateNodeIntelWithGuide();
    });

    $("btnGenIntelPanelDetail")?.addEventListener("click", (e) => {
      e.stopPropagation();
      window.UINodeMini?.generateNodeIntelWithGuide();
    });

    $("btnGenAllIntelPanel")?.addEventListener("click", (e) => {
      e.stopPropagation();
      if (!confirm("将为所有节点生成情报，这可能需要较长时间，是否继续？")) return;
      Generators.generateAllNodesIntel();
    });

    // NPC相关按钮
    $("btnViewNPCsQuick")?.addEventListener("click", (e) => {
      e.stopPropagation();
      window.UIQuestEditor?.showNPCListPopup();
    });

    $("btnGenNPCsPanelDetail")?.addEventListener("click", async (e) => {
      e.stopPropagation();
      await Generators.generateNPCs();
      window.UIQuestEditor?.updateQuestPanelCounts();
    });

    $("btnViewNPCs")?.addEventListener("click", (e) => {
      e.stopPropagation();
      window.UIQuestEditor?.showNPCListPopup();
    });

    // 任务链相关按钮
    $("btnViewQuestChainsQuick")?.addEventListener("click", (e) => {
      e.stopPropagation();
      window.UIQuestEditor?.showQuestChainListPopup();
    });

    $("btnGenQuestChainsPanelDetail")?.addEventListener("click", async (e) => {
      e.stopPropagation();
      await Generators.generateDetailedQuestChains();
      window.UIQuestEditor?.updateQuestPanelCounts();
    });

    $("btnViewQuestChains")?.addEventListener("click", (e) => {
      e.stopPropagation();
      window.UIQuestEditor?.showQuestChainListPopup();
    });

    // 奖励设置自动保存
    ["rewardMultiplier", "magicItemFrequency", "includeNonMaterialRewards"].forEach(id => {
      $(id)?.addEventListener("change", () => MapData.saveAll());
    });

    // 额外NPC设置变更
    $("extraNPCCount")?.addEventListener("input", () => {
      MapData.saveAll();
    });

    $("npcTypePreference")?.addEventListener("change", () => {
      MapData.saveAll();
    });

    // 仅生成额外NPC按钮
    $("btnGenExtraNPCs")?.addEventListener("click", async (e) => {
      e.stopPropagation();
      const extraCount = parseInt($('extraNPCCount')?.value || '3', 10);
      const preference = $('npcTypePreference')?.value || 'balanced';
      await Generators.generateExtraNPCs(extraCount, preference);
      window.UIQuestEditor?.updateQuestPanelCounts();
    });

    $('btnNodeMiniExpand')?.addEventListener("click", async () => {
      window.UINodeMini?.expandNodeWithGuide();
    });

    BattleMap.mount();

    $('btnBmClose')?.addEventListener("click", () => {
      hidePopup($('bmFloat'));
      MapData.saveAll();
    });

    const bmFloatHeader = $("bmFloatHeader");
    if ($('bmFloat') && bmFloatHeader) {
      makeDraggable($('bmFloat'), bmFloatHeader, () => MapData.saveAll(), true);
    }

    // Prompt管理窗口
    $('btnPromptMgr')?.addEventListener("click", togglePromptWin);
    $('btnPromptClose')?.addEventListener("click", togglePromptWin);
    $('btnPromptSave')?.addEventListener("click", () => {
      MapData.saveImmediate();
      showToast("System Prompt 已保存", "success");
    });
    $('btnPromptReset')?.addEventListener("click", () => {
      resetSysPrompt();
      showToast("已恢复默认", "info");
    });

    // System Prompt窗口拖动
    const promptWinHeader = $("promptWinHeader");
    if ($('promptWin') && promptWinHeader) {
      makeDraggable($('promptWin'), promptWinHeader, () => MapData.saveAll(), true);
    }

    $('btnViewBmPrompt')?.addEventListener("click", () => {
      closeAllPanels();
      showPopup($('bmPromptWin'));
      MapData.saveAll();
    });
    $('btnBmPromptClose')?.addEventListener("click", () => {
      hidePopup($('bmPromptWin'));
      MapData.saveAll();
    });
    $('btnBmPromptSave')?.addEventListener("click", () => {
      MapData.saveImmediate();
      showToast("BattleMap Prompt 已保存", "success");
    });
    $('btnBmPromptReset')?.addEventListener("click", () => {
      $('bmPrompt').value = DEFAULT_BM_EDITABLE;
      MapData.saveImmediate();
      showToast("已恢复默认设置", "info");
    });

    // 小地图Prompt窗口拖动
    const bmPromptWinHeader = $("bmPromptWinHeader");
    if ($('bmPromptWin') && bmPromptWinHeader) {
      makeDraggable($('bmPromptWin'), bmPromptWinHeader, () => MapData.saveAll(), true);
    }

    // 情报Prompt管理
    $('btnIntelPromptMgr')?.addEventListener("click", () => {
      closeAllPanels();
      showPopup($('intelPromptWin'));
      MapData.saveAll();
    });
    $('btnIntelPromptClose')?.addEventListener("click", () => {
      hidePopup($('intelPromptWin'));
      MapData.saveAll();
    });
    $('btnIntelPromptSave')?.addEventListener("click", () => {
      MapData.saveImmediate();
      showToast("情报 Prompt 已保存", "success");
    });
    $('btnIntelPromptReset')?.addEventListener("click", () => {
      if ($('intelPrompt')) $('intelPrompt').value = DEFAULT_INTEL_PROMPT;
      MapData.saveImmediate();
      showToast("已恢复默认设置", "info");
    });

    // 情报Prompt窗口拖动
    const intelPromptWinHeader = $("intelPromptWinHeader");
    if ($('intelPromptWin') && intelPromptWinHeader) {
      makeDraggable($('intelPromptWin'), intelPromptWinHeader, () => MapData.saveAll(), true);
    }

    // 规则系统Prompt管理
    $('btnRulePromptMgr')?.addEventListener("click", () => {
      closeAllPanels();
      loadRulePromptConfig($('rulePromptSystem')?.value || 'dnd5e');
      showPopup($('rulePromptWin'));
      MapData.saveAll();
    });
    $('btnRulePromptClose')?.addEventListener("click", () => {
      hidePopup($('rulePromptWin'));
      MapData.saveAll();
    });
    $('rulePromptSystem')?.addEventListener("change", () => {
      loadRulePromptConfig($('rulePromptSystem').value);
    });
    $('btnRulePromptSave')?.addEventListener("click", () => {
      saveCurrentRulePromptConfig();
      showToast("规则系统 Prompt 已保存", "success");
    });
    $('btnRulePromptReset')?.addEventListener("click", () => {
      const ruleSystem = $('rulePromptSystem')?.value || 'dnd5e';
      const ruleLabels = { 'dnd5e': 'D&D 5e', 'coc7': 'COC 7版', 'coc6': 'COC 6版', 'pf2e': 'Pathfinder 2e', 'custom': '自定义' };
      if (confirm(`确定要将「${ruleLabels[ruleSystem] || ruleSystem}」规则的Prompt重置为默认值吗？`)) {
        resetRulePromptConfig(ruleSystem);
        loadRulePromptConfig(ruleSystem);
        showToast("已恢复默认设置", "info");
      }
    });
    $('btnRulePromptExport')?.addEventListener("click", () => {
      const jsonStr = exportRuleSystemPrompts();
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `rule_prompts_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(url);
      showToast("规则系统Prompt已导出", "success");
    });
    $('btnRulePromptImport')?.addEventListener("click", () => {
      $('fileRulePrompt')?.click();
    });
    $('fileRulePrompt')?.addEventListener("change", async () => {
      const file = $('fileRulePrompt')?.files?.[0];
      if ($('fileRulePrompt')) $('fileRulePrompt').value = '';
      if (!file) return;
      try {
        const text = await file.text();
        const success = importRuleSystemPrompts(text);
        if (success) {
          loadRulePromptConfig($('rulePromptSystem')?.value || 'dnd5e');
          showToast("规则系统Prompt已导入", "success");
        }
      } catch (e) {
        showToast("导入失败: " + e.message, "error");
      }
    });

    // 规则系统Prompt窗口拖动
    const rulePromptWinHeader = $("rulePromptWinHeader");
    if ($('rulePromptWin') && rulePromptWinHeader) {
      makeDraggable($('rulePromptWin'), rulePromptWinHeader, () => MapData.saveAll(), true);
    }

    // 骰子悬浮窗
    const diceFloatHeader = $("diceFloatHeader");
    if ($('diceFloat') && diceFloatHeader) {
      makeDraggable($('diceFloat'), diceFloatHeader, () => MapData.saveAll(), true);
    }

    // 站位图悬浮窗
    $('btnEncounterTop')?.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleEncounterWin();
    });

    const encWinHeader = $("encWinHeader");
    if ($('encWin') && encWinHeader) {
      makeDraggable($('encWin'), encWinHeader, () => MapData.saveAll(), true);
    }

    $('btnEncClose')?.addEventListener("click", () => {
      hidePopup($('encWin'));
      MapData.saveAll();
    });
  }

  // 绑定站位图控制
  function bindEncounterControls() {
    const { MapData, Encounter } = window;

    $('btnEncLoadBg')?.addEventListener("click", () => $('fileBg')?.click());

    $('btnGlobalBg')?.addEventListener("click", () => $('fileGlobalBg')?.click());
    $('btnGlobalBgClear')?.addEventListener("click", () => {
      MapData.globalBg.imgDataUrl = "";
      MapData.applyGlobalBg();
      MapData.saveAll();
    });

    $('fileGlobalBg')?.addEventListener("change", async () => {
      const f = $('fileGlobalBg').files?.[0];
      $('fileGlobalBg').value = "";
      if (!f) return;
      MapData.globalBg.imgDataUrl = await readFileAsDataUrl(f);
      MapData.applyGlobalBg();
      MapData.saveAll();
    });

    $('gridOpacity')?.addEventListener("input", () => {
      const val = parseInt($('gridOpacity').value, 10);
      MapData.gridSettings.opacity = val;
      // 更新显示
      const gridOpacityVal = $('gridOpacityVal');
      if (gridOpacityVal) gridOpacityVal.textContent = val + '%';
      // 应用CSS变量
      document.documentElement.style.setProperty('--grid-opacity', val / 100);
      MapData.saveAll();
    });

    // 道路名称透明度滑条
    $('roadLabelOpacity')?.addEventListener("input", () => {
      const val = parseInt($('roadLabelOpacity').value, 10);
      MapData.gridSettings.roadLabelOpacity = val;
      const roadLabelOpacityVal = $('roadLabelOpacityVal');
      if (roadLabelOpacityVal) roadLabelOpacityVal.textContent = val + '%';
      // 应用CSS变量到根元素和SVG
      document.documentElement.style.setProperty('--road-label-opacity', val / 100);
      // 同时更新FlowEngine的SVG元素
      const svg = document.getElementById('flowEdges');
      if (svg) svg.style.setProperty('--road-label-opacity', val / 100);
      MapData.saveAll();
    });

    $('btnEncAddToken')?.addEventListener("click", () => $('fileToken')?.click());
    $('btnEncClearTokens')?.addEventListener("click", () => Encounter.clearTokens());
    $('btnEncClearBg')?.addEventListener("click", () => Encounter.clearBackground());

    $('fileBg')?.addEventListener("change", async () => {
      const f = $('fileBg').files?.[0];
      $('fileBg').value = "";
      if (f) await Encounter.loadBackground(f);
    });

    $('fileToken')?.addEventListener("change", async () => {
      const f = $('fileToken').files?.[0];
      $('fileToken').value = "";
      if (f) await Encounter.addToken(f);
    });
  }

  // 绑定撤销/重做
  function bindUndoRedo() {
    const { MapData } = window;

    $("btnUndo")?.addEventListener("click", MapData.performUndo);
    $("btnRedo")?.addEventListener("click", MapData.performRedo);

    document.addEventListener("keydown", (e) => {
      const tag = e.target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault();
        if (e.shiftKey) MapData.performRedo();
        else MapData.performUndo();
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') {
        e.preventDefault();
        MapData.performRedo();
      }

      if (e.key === 'Delete' && MapData.selectedNodeId) {
        e.preventDefault();
        if (confirm("删除该节点？")) MapData.deleteNode(MapData.selectedNodeId);
      }

      if (e.key === 'Escape') {
        e.preventDefault();
        const nodeMiniState = window.UINodeMini?.nodeMiniState;
        if (nodeMiniState?.open) window.UINodeMini.closeNodeMini();
        else if ($('bmFloat')?.style.display === 'block') { hidePopup($('bmFloat')); MapData.saveAll(); }
        else if ($('diceFloat')?.style.display === 'block') hidePopup($('diceFloat'));
        else if ($('encWin')?.style.display === 'block') { hidePopup($('encWin')); MapData.saveAll(); }
        else if ($('promptWin')?.style.display === 'block') hidePopup($('promptWin'));
        else if ($('bmPromptWin')?.style.display === 'block') hidePopup($('bmPromptWin'));
        else closeAllPanels();
      }
    });
  }

  // 绑定模型选择事件
  function bindModelSelectEvents() {
    const { AIService, MapData } = window;

    $('btnFetchModels')?.addEventListener("click", async () => {
      const btn = $('btnFetchModels');
      btn.disabled = true;
      try {
        const models = await AIService.fetchModels(false);
        const modelSelect = $('modelSelect');
        if (modelSelect && models.length) {
          modelSelect.innerHTML = '<option value="">选择...</option>';
          for (const m of models) {
            const id = m.id || m.name || m;
            const opt = document.createElement("option");
            opt.value = id;
            opt.textContent = id;
            modelSelect.appendChild(opt);
          }
          modelSelect.style.display = "inline-block";
        }
      } finally {
        btn.disabled = false;
      }
    });

    $('modelSelect')?.addEventListener("change", () => {
      if ($('modelSelect').value && $('model')) {
        $('model').value = $('modelSelect').value;
        MapData.saveAll();
      }
    });

    $('btnFetchModelsNode')?.addEventListener("click", async () => {
      const btn = $('btnFetchModelsNode');
      btn.disabled = true;
      try {
        const models = await AIService.fetchModels(true);
        const modelSelectNode = $('modelSelectNode');
        if (modelSelectNode && models.length) {
          modelSelectNode.innerHTML = '<option value="">选择...</option>';
          for (const m of models) {
            const id = m.id || m.name || m;
            const opt = document.createElement("option");
            opt.value = id;
            opt.textContent = id;
            modelSelectNode.appendChild(opt);
          }
          modelSelectNode.style.display = "inline-block";
        }
      } finally {
        btn.disabled = false;
      }
    });

    $('modelSelectNode')?.addEventListener("change", () => {
      if ($('modelSelectNode').value && $('modelNode')) {
        $('modelNode').value = $('modelSelectNode').value;
        MapData.saveAll();
      }
    });
  }

  // 绑定AI预设管理事件
  function bindAIPresetControls() {
    const { MapData } = window;

    $('aiAutoSaveEnabled')?.addEventListener("change", async () => {
      const enabled = $('aiAutoSaveEnabled')?.checked ?? true;
      await MapData.setAIAutoSaveEnabled(enabled);

      if (enabled) {
        await MapData.autoSaveAIConfig();
        showToast("已开启自动记住配置", "success");
      } else {
        showToast("已关闭自动记住配置", "info");
      }
    });

    $('btnSaveAIPreset')?.addEventListener("click", async () => {
      const nameInput = $('aiPresetName');
      const name = nameInput?.value?.trim();

      if (!name) {
        showToast("请输入预设名称", "warning");
        return;
      }

      const success = await MapData.saveAIPreset(name);
      if (success && nameInput) {
        nameInput.value = '';
        await MapData.rememberLastPreset(name);
      }
    });

    $('btnLoadAIPreset')?.addEventListener("click", async () => {
      const select = $('aiPresetSelect');
      const name = select?.value;

      if (!name) {
        showToast("请选择要加载的预设", "warning");
        return;
      }

      const success = await MapData.loadAIPreset(name);
      if (success) {
        await MapData.rememberLastPreset(name);
      }
    });

    $('btnDeleteAIPreset')?.addEventListener("click", async () => {
      const select = $('aiPresetSelect');
      const name = select?.value;

      if (!name) {
        showToast("请选择要删除的预设", "warning");
        return;
      }

      await MapData.deleteAIPreset(name);
    });

    $('aiPresetSelect')?.addEventListener("change", async () => {
      const select = $('aiPresetSelect');
      const name = select?.value;
      const infoEl = $('aiPresetInfo');

      if (!name) {
        if (infoEl) infoEl.style.display = 'none';
        return;
      }

      try {
        const presets = await localforage.getItem("dnd_graphmap_ai_presets") || {};
        const preset = presets[name];

        if (preset && infoEl) {
          infoEl.style.display = 'block';
          const cfg = preset.config || {};
          infoEl.innerHTML = `
            <div style="margin-bottom:4px;"><strong>${preset.name}</strong></div>
            <div>接口: ${cfg.baseUrl ? cfg.baseUrl.slice(0, 30) + '...' : '未配置'}</div>
            <div>模型: ${cfg.model || '未配置'}</div>
            <div>并发: ${cfg.concurrencyLimit || 3} | 批量: ${cfg.batchSize || 4}</div>
            <div>备用模型: ${cfg.modelNode || '同主API'}</div>
            <div style="color:#8b7355;font-size:10px;margin-top:4px;">更新: ${new Date(preset.updatedAt).toLocaleString()}</div>
          `;
        }
      } catch (e) {
        console.error("读取预设信息失败", e);
      }
    });

    initAIPresets();
  }

  // 初始化AI预设
  async function initAIPresets() {
    const { MapData } = window;

    await MapData.refreshAIPresetList();

    const autoSaveEnabled = await MapData.getAIAutoSaveEnabled();
    const checkbox = $('aiAutoSaveEnabled');
    if (checkbox) checkbox.checked = autoSaveEnabled;

    if (autoSaveEnabled) {
      const loaded = await MapData.autoLoadAIConfig();
      if (loaded) {
        console.log("已自动加载上次的AI配置");
      }
    }
  }

  // 绑定存储控制
  function bindStorageControls() {
    const { STORAGEKEY } = window.AppConfig;

    $('btnViewStorage')?.addEventListener("click", async () => {
      try {
        const data = await localforage.getItem(STORAGEKEY);
        const storageInfo = $('storageInfo');
        if (!data) {
          storageInfo.textContent = "暂无存储数据";
          return;
        }
        const summary = [];
        summary.push(`标题: ${data.mapData?.title || "未命名"}`);
        summary.push(`节点: ${data.mapData?.nodes?.length || 0} 个`);
        summary.push(`边: ${data.mapData?.edges?.length || 0} 条`);
        summary.push(`站位图图标: ${data.encounter?.tokens?.length || 0} 个`);
        summary.push(`有全局背景: ${data.globalBg?.imgDataUrl ? "是" : "否"}`);
        summary.push(`暗色模式: ${data.view?.darkMode ? "是" : "否"}`);
        storageInfo.textContent = summary.join("\n");
      } catch (e) {
        $('storageInfo').textContent = "读取失败: " + e.message;
      }
    });

    $('btnClearStorage')?.addEventListener("click", async () => {
      if (!confirm("确定清空所有本地存储数据？此操作不可恢复！")) return;
      try {
        await localforage.removeItem(STORAGEKEY);
        showToast("存储已清空", "success");
        $('storageInfo').textContent = "已清空";
      } catch (e) {
        showToast("清空失败: " + e.message, "error");
      }
    });

    $('btnExportStorage')?.addEventListener("click", async () => {
      try {
        const data = await localforage.getItem(STORAGEKEY);
        if (!data) { showToast("暂无数据可导出", "warning"); return; }
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `dnd_map_backup_${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        showToast("导出成功", "success");
      } catch (e) {
        showToast("导出失败: " + e.message, "error");
      }
    });
  }

  // 绑定骰子控制
  function bindDiceControls() {
    // 使用新的骰子模块
    $('btnDiceOpen')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      window.UIDice?.open();
    });
    $('btnDiceTop')?.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      closeAllPanels();
      window.UIDice?.open();
    });
  }

  // 绑定AI错误关闭按钮
  function bindAiErrorClose() {
    $('btnAiErrorClose')?.addEventListener('click', () => {
      window.AIService?.hideAiError();
    });
  }

  // 绑定开发者元素定位器控制
  function bindDevLocatorControls() {
    const toggle = $('devLocatorToggle');
    const indicator = $('devLocatorIndicator');

    if (toggle) {
      toggle.addEventListener('change', () => {
        if (window.DevLocator) {
          if (toggle.checked) {
            window.DevLocator.enable();
            if (indicator) indicator.style.display = 'block';
          } else {
            window.DevLocator.disable();
            if (indicator) indicator.style.display = 'none';
          }
        }
      });
    }
  }

  // 加载规则系统配置到编辑器
  function loadRulePromptConfig(ruleSystem) {
    const config = getRulePromptConfig(ruleSystem);

    const questGuideEl = $('rulePromptQuestGuide');
    const termsEl = $('rulePromptTerms');
    const npcGuideEl = $('rulePromptNPCGuide');
    const rewardGuideEl = $('rulePromptRewardGuide');

    if (questGuideEl) questGuideEl.value = config.questGuide || '';
    if (termsEl) termsEl.value = config.terms || '';
    if (npcGuideEl) npcGuideEl.value = config.npcGuide || '';
    if (rewardGuideEl) rewardGuideEl.value = config.rewardGuide || '';
  }

  // 保存当前规则系统配置
  function saveCurrentRulePromptConfig() {
    const ruleSystem = $('rulePromptSystem')?.value || 'dnd5e';

    const config = {
      questGuide: $('rulePromptQuestGuide')?.value || '',
      terms: $('rulePromptTerms')?.value || '',
      npcGuide: $('rulePromptNPCGuide')?.value || '',
      rewardGuide: $('rulePromptRewardGuide')?.value || ''
    };

    saveRulePromptConfig(ruleSystem, config);
  }

  // 初始化所有绑定
  function init() {
    bindTabMenus();
    bindAutoSaveInputs();
    bindViewControls();
    bindAIControls();
    bindFileControls();
    bindFloatWindows();
    bindEncounterControls();
    bindUndoRedo();
    bindModelSelectEvents();
    bindStorageControls();
    bindDiceControls();
    bindAiErrorClose();
    bindAIPresetControls();
    bindDevLocatorControls();

    // 初始化子模块
    window.UINodeMini?.init();
    window.UINodeStyle?.init();
    window.UIQuestEditor?.init();
    window.UIBackup?.bindAutoBackupControls();
    window.UIRoleMode?.init();
    window.UIDice?.init();
    window.UIAIStatusPopup?.init();

    // 初始化生成进度弹窗
    window.Generators?.genProgress?.init();

    // 初始化窗口管理器
    if (window.WindowManager) {
      window.WindowManager.init();
    }

    // 初始化模板系统
    if (window.Templates) {
      window.Templates.bindTemplateSelectorEvents();
    }

    // 初始化任务面板计数
    setTimeout(() => window.UIQuestEditor?.updateQuestPanelCounts(), 500);
  }

  // 公共API（保持向后兼容）
  return {
    init,
    closeAllPanels,
    togglePanel,
    showPopup,
    hidePopup,

    // 委托给子模块的方法
    get nodeMiniState() { return window.UINodeMini?.nodeMiniState || { open: false, nodeId: null }; },
    openNodeMiniFor: (...args) => window.UINodeMini?.openNodeMiniFor(...args),
    closeNodeMini: () => window.UINodeMini?.closeNodeMini(),
    anchorNodeMiniToNode: (...args) => window.UINodeMini?.anchorNodeMiniToNode(...args),
    requireNodeSelection: (...args) => window.UINodeMini?.requireNodeSelection(...args),
    showNodeSelectionGuide: (...args) => window.UINodeMini?.showNodeSelectionGuide(...args),
    highlightSelectedNode: (...args) => window.UINodeMini?.highlightSelectedNode(...args),
    generateNodeIntelWithGuide: () => window.UINodeMini?.generateNodeIntelWithGuide(),
    generateBattleMapWithGuide: () => window.UINodeMini?.generateBattleMapWithGuide(),
    expandNodeWithGuide: () => window.UINodeMini?.expandNodeWithGuide(),

    isDevModeEnabled: () => window.UINodeStyle?.isDevModeEnabled() || false,
    showNodeStyleFloat: (...args) => window.UINodeStyle?.showNodeStyleFloat(...args),
    hideNodeStyleFloat: () => window.UINodeStyle?.hideNodeStyleFloat(),

    updateQuestPanelCounts: () => window.UIQuestEditor?.updateQuestPanelCounts(),
    showNPCListPopup: () => window.UIQuestEditor?.showNPCListPopup(),
    showQuestChainListPopup: () => window.UIQuestEditor?.showQuestChainListPopup(),
    showNPCDetail: (...args) => window.UIQuestEditor?.showNPCDetail(...args),
    getQuestsForNode: (...args) => window.UIQuestEditor?.getQuestsForNode(...args),

    setRole: (...args) => window.UIRoleMode?.setRole(...args),
    getRole: () => window.UIRoleMode?.getRole() || 'kp',
    isPLMode: () => window.UIRoleMode?.isPLMode() || false
  };
})();

window.UIHandlers = UIHandlers;

// 兼容性别名
window.NodeMiniState = {
  get open() { return UIHandlers.nodeMiniState.open; },
  get nodeId() { return UIHandlers.nodeMiniState.nodeId; },
  close: UIHandlers.closeNodeMini
};
