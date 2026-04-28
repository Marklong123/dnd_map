/**
 * DND 图谱地图 - 地图数据管理模块（聚合入口）
 * 整合所有子模块，提供统一的 MapData 接口
 */

const MapData = (() => {
  // 等待所有子模块加载完成
  const state = window.MapDataState;
  const history = window.MapDataHistory;
  const storage = window.MapDataStorage;
  const backup = window.MapDataBackup;
  const ui = window.MapDataUI;
  const nodes = window.MapDataNodes;
  const graph = window.MapDataGraph;
  const importExport = window.MapDataImportExport;
  const aiPresets = window.MapDataAIPresets;
  
  return {
    // ========== 数据访问 ==========
    get mapData() { return state.mapData; },
    set mapData(val) { state.mapData = val; },
    get globalBg() { return state.globalBg; },
    get gridSettings() { return state.gridSettings; },
    get selectedNodeId() { return state.selectedNodeId; },
    set selectedNodeId(val) { state.selectedNodeId = val; },
    get currentQuestlines() { return state.currentQuestlines; },
    set currentQuestlines(val) { state.currentQuestlines = val; },
    
    // ========== 历史记录 ==========
    performUndo: () => history.performUndo(),
    performRedo: () => history.performRedo(),
    updateUndoUi: () => history.updateUndoUi(),
    get historyStack() { return state.historyStack; },
    get futureStack() { return state.futureStack; },
    initHistory: () => history.initHistory(),
    
    // ========== 保存/加载 ==========
    saveAll: (skip) => storage.saveAll(skip),
    saveImmediate: (skip) => storage.saveImmediate(skip),
    loadAll: () => storage.loadAll(),
    
    // ========== UI应用 ==========
    applyGlobalBg: () => ui.applyGlobalBg(),
    applyGridSettings: () => ui.applyGridSettings(),
    render: () => ui.render(),
    refreshMeta: () => ui.refreshMeta(),
    
    // ========== 节点操作 ==========
    clearSelection: () => nodes.clearSelection(),
    selectNode: (id) => nodes.selectNode(id),
    deleteNode: (id) => nodes.deleteNode(id),
    
    // ========== 图操作 ==========
    ensureGraphConnectivity: (n, e) => graph.ensureGraphConnectivity(n, e),
    normalizeGraphJson: (obj) => graph.normalizeGraphJson(obj),
    
    // ========== 导入/导出 ==========
    importMapText: (text) => importExport.importMapText(text),
    exportMap: () => importExport.exportMap(),
    newMap: () => importExport.newMap(),
    
    // ========== AI预设管理 ==========
    getCurrentAIConfig: () => aiPresets.getCurrentAIConfig(),
    applyAIConfig: (cfg) => aiPresets.applyAIConfig(cfg),
    saveAIPreset: (name) => aiPresets.saveAIPreset(name),
    loadAIPreset: (name) => aiPresets.loadAIPreset(name),
    deleteAIPreset: (name) => aiPresets.deleteAIPreset(name),
    refreshAIPresetList: () => aiPresets.refreshAIPresetList(),
    exportAIPresets: () => aiPresets.exportAIPresets(),
    importAIPresets: (json) => aiPresets.importAIPresets(json),
    
    // ========== 备份管理 ==========
    updateBackupTimestamp: () => backup.updateBackupTimestamp(),
    checkBackupReminder: () => backup.checkBackupReminder(),
    
    // ========== 自动备份 ==========
    isFileSystemAccessSupported: () => backup.isFileSystemAccessSupported(),
    selectBackupFolder: () => backup.selectBackupFolder(),
    performAutoBackup: () => backup.performAutoBackup(),
    startAutoBackupTimer: () => backup.startAutoBackupTimer(),
    stopAutoBackupTimer: () => backup.stopAutoBackupTimer(),
    setAutoBackupInterval: (m) => backup.setAutoBackupInterval(m),
    setAutoBackupKeepCount: (c) => backup.setAutoBackupKeepCount(c),
    disableAutoBackup: () => backup.disableAutoBackup(),
    getAutoBackupStatus: () => backup.getAutoBackupStatus(),
    loadAutoBackupSettings: () => backup.loadAutoBackupSettings(),
    
    // ========== Firefox兼容的内部备份 ==========
    enableInternalBackup: (ad) => backup.enableInternalBackup(ad),
    performInternalBackup: () => backup.performInternalBackup(),
    getInternalBackups: () => backup.getInternalBackups(),
    restoreInternalBackup: (id) => backup.restoreInternalBackup(id),
    deleteInternalBackup: (id) => backup.deleteInternalBackup(id),
    clearInternalBackups: () => backup.clearInternalBackups(),
    exportInternalBackup: (id) => backup.exportInternalBackup(id),
    
    // ========== AI预设自动保存/加载 ==========
    getAIAutoSaveEnabled: () => aiPresets.getAIAutoSaveEnabled(),
    setAIAutoSaveEnabled: (e) => aiPresets.setAIAutoSaveEnabled(e),
    autoSaveAIConfig: () => aiPresets.autoSaveAIConfig(),
    autoLoadAIConfig: () => aiPresets.autoLoadAIConfig(),
    rememberLastPreset: (n) => aiPresets.rememberLastPreset(n),
    
    // ========== 视口状态 ==========
    saveViewportState: (s) => ui.saveViewportState(s),
    getViewportState: () => ui.getViewportState(),
    restoreViewportState: () => ui.restoreViewportState()
  };
})();

window.MapData = MapData;

// 兼容性别名
window.AppState = {
  get mapData() { return MapData.mapData; },
  set mapData(val) { MapData.mapData = val; },
  saveAll: (skip) => MapData.saveAll(skip),
  saveImmediate: (skip) => MapData.saveImmediate(skip)
};