/**
 * DND 图谱地图 - 生成器主入口模块
 * 聚合所有生成器子模块，提供统一API
 */

const Generators = (() => {
  // 等待子模块加载完成后初始化
  function init() {
    // 初始化进度弹窗
    if (window.GenProgress) {
      window.GenProgress.init();
    }
  }
  
  // 统一导出接口（向后兼容）
  return {
    // 初始化
    init,
    
    // 进度控制 - 代理到 GenProgress
    get genProgress() {
      return window.GenProgress;
    },
    
    // 战斗地图生成 - 代理到 GenBattleMap
    generateNodeBattleMap: () => window.GenBattleMap?.generateNodeBattleMap(),
    generateAllBattleMaps: () => window.GenBattleMap?.generateAllBattleMaps(),
    updateBattleMapCount: () => window.GenBattleMap?.updateBattleMapCount(),
    normalizeBattleMapJson: (obj) => window.GenBattleMap?.normalizeBattleMapJson(obj),
    
    // 情报生成 - 代理到 GenIntel
    generateNodeIntel: () => window.GenIntel?.generateNodeIntel(),
    generateAllNodesIntel: () => window.GenIntel?.generateAllNodesIntel(),
    
    // 任务线生成 - 代理到 GenQuestline
    generateQuestlines: () => window.GenQuestline?.generateQuestlines(),
    generateMapFromQuestlines: () => window.GenQuestline?.generateMapFromQuestlines(),
    generateNodesFirst: () => window.GenQuestline?.generateNodesFirst(),
    generateQuestsFromNodes: () => window.GenQuestline?.generateQuestsFromNodes(),
    applyQuestsToNodes: () => window.GenQuestline?.applyQuestsToNodes(),
    renderQuestlinePreview: (ql, id) => window.GenQuestline?.renderQuestlinePreview(ql, id),
    renderNodePreview: (n, e) => window.GenQuestline?.renderNodePreview(n, e),
    generateDetailedQuestChains: () => window.GenQuestline?.generateDetailedQuestChains(),
    renderDetailedQuestChainsPreview: (qc) => window.GenQuestline?.renderDetailedQuestChainsPreview(qc),
    
    // NPC生成 - 代理到 GenNPC
    generateNPCs: () => window.GenNPC?.generateNPCs(),
    renderNPCPreview: (npcs) => window.GenNPC?.renderNPCPreview(npcs),
    
    // 地图生成 - 代理到 GenMap
    generateNewMap: () => window.GenMap?.generateNewMap(),
    expandSelected: () => window.GenMap?.expandSelected(),
    regenerateMap: () => window.GenMap?.regenerateMap(),
    
    // 依赖检查 - 代理到 GenDependency
    get GENERATION_DEPENDENCIES() {
      return window.GenDependency?.GENERATION_DEPENDENCIES;
    },
    checkGenerationDependencies: (t) => window.GenDependency?.checkGenerationDependencies(t),
    showDependencyCheckDialog: (t, r) => window.GenDependency?.showDependencyCheckDialog(t, r),
    validateAssociations: () => window.GenDependency?.validateAssociations(),
    syncAssociations: () => window.GenDependency?.syncAssociations(),
    autoFixAssociations: (r) => window.GenDependency?.autoFixAssociations(r),
    getGenerationStatus: () => window.GenDependency?.getGenerationStatus()
  };
})();

window.Generators = Generators;