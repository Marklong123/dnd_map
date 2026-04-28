/**
 * DND 图谱地图 - AI Prompt模板
 *
 * 此文件作为汇总入口，整合所有子模块的导出
 * 子模块位于 js/prompts/ 目录下：
 * - prompt-config.js: 规则系统配置和管理函数
 * - prompt-defaults.js: 默认Prompt模板
 * - prompt-tier.js: 难度层级函数
 * - prompt-quest.js: 任务线生成Prompt
 * - prompt-npc.js: NPC生成Prompt
 * - prompt-detail.js: 详细任务链Prompt
 */

// 同步初始化 - 子模块必须在此文件之前加载
(function () {
  // 检查子模块是否存在并记录状态
  const modules = {
    PromptConfig: window.PromptConfig,
    PromptDefaults: window.PromptDefaults,
    PromptTier: window.PromptTier,
    PromptQuest: window.PromptQuest,
    PromptNPC: window.PromptNPC,
    PromptDetail: window.PromptDetail
  };

  const missing = Object.keys(modules).filter(k => !modules[k]);
  if (missing.length > 0) {
    console.error('[prompts.js] 缺少子模块:', missing.join(', '));
  }

  // 无论如何都创建 AppPrompts 对象，使用安全访问
  window.AppPrompts = {
    // 默认Prompt模板
    DEFAULT_SYS_PROMPT: window.PromptDefaults?.DEFAULT_SYS_PROMPT || '',
    FIXED_BM_PROMPT: window.PromptDefaults?.FIXED_BM_PROMPT || '',
    DEFAULT_BM_EDITABLE: window.PromptDefaults?.DEFAULT_BM_EDITABLE || '',
    DEFAULT_INTEL_PROMPT: window.PromptDefaults?.DEFAULT_INTEL_PROMPT || '',
    DEFAULT_RULE_SYSTEM_PROMPTS: window.PromptConfig?.DEFAULT_RULE_SYSTEM_PROMPTS || {},

    // 规则系统上下文
    buildRuleSystemContext: (...args) => window.PromptTier?.buildRuleSystemContext?.(...args) || '',

    // 任务线和地图生成
    buildQuestlineSysPrompt: (...args) => window.PromptQuest?.buildQuestlineSysPrompt?.(...args) || '',
    buildMapFromQuestsPrompt: (...args) => window.PromptQuest?.buildMapFromQuestsPrompt?.(...args) || '',
    buildNodesFirstPrompt: (...args) => window.PromptQuest?.buildNodesFirstPrompt?.(...args) || '',
    buildQuestsFromNodesPrompt: (...args) => window.PromptQuest?.buildQuestsFromNodesPrompt?.(...args) || '',

    // NPC生成
    buildNPCGeneratorPrompt: (...args) => window.PromptNPC?.buildNPCGeneratorPrompt?.(...args) || '',

    // 详细任务链
    buildDetailedQuestChainPrompt: (...args) => window.PromptDetail?.buildDetailedQuestChainPrompt?.(...args) || '',
    buildQuestChainOverviewPrompt: (...args) => window.PromptDetail?.buildQuestChainOverviewPrompt?.(...args) || '',
    buildSingleQuestChainDetailPrompt: (...args) => window.PromptDetail?.buildSingleQuestChainDetailPrompt?.(...args) || '',

    // 系统Prompt构建
    buildSystemPromptForGraph: (...args) => window.PromptQuest?.buildSystemPromptForGraph?.(...args) || '',
    buildSystemPromptForBattleMap: (...args) => window.PromptQuest?.buildSystemPromptForBattleMap?.(...args) || '',

    // 等级区间相关函数
    buildCustomTierConfig: (...args) => window.PromptTier?.buildCustomTierConfig?.(...args) || {},
    getTierConfig: (...args) => window.PromptTier?.getTierConfig?.(...args) || {},

    // 规则系统Prompt管理函数
    getRuleSystemPrompts: () => window.PromptConfig?.getRuleSystemPrompts?.() || {},
    saveRuleSystemPrompts: (...args) => window.PromptConfig?.saveRuleSystemPrompts?.(...args) || false,
    getRulePromptConfig: (...args) => window.PromptConfig?.getRulePromptConfig?.(...args) || {},
    saveRulePromptConfig: (...args) => window.PromptConfig?.saveRulePromptConfig?.(...args) || false,
    resetRulePromptConfig: (...args) => window.PromptConfig?.resetRulePromptConfig?.(...args) || false,
    exportRuleSystemPrompts: () => window.PromptConfig?.exportRuleSystemPrompts?.() || '{}',
    importRuleSystemPrompts: (...args) => window.PromptConfig?.importRuleSystemPrompts?.(...args) || false
  };

  console.log('[prompts.js] AppPrompts 已初始化完成' + (missing.length > 0 ? ' (部分模块缺失)' : ''));
})();