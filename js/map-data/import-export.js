/**
 * DND 图谱地图 - 导入/导出模块
 * 地图文件导入、导出、新建功能
 */

const MapDataImportExport = (() => {
  const { $, safeJsonParseFromText, showToast } = window.AppUtils;
  const { DEFAULT_MAP } = window.AppConfig;
  const { DEFAULT_SYS_PROMPT } = window.AppPrompts;
  
  // 导入地图文本
  function importMapText(text) {
    const state = window.MapDataState;
    
    if (!text || typeof text !== 'string') throw new Error("输入文本无效");
    
    const obj = safeJsonParseFromText(text); 
    if (!obj) throw new Error("无法解析 JSON");
    
    if (obj.mapData && obj.mapData.nodes && obj.mapData.edges) { 
      state.mapData = obj.mapData; 
      if (obj.encounter && window.Encounter) {
        window.Encounter.restore(obj.encounter);
      }
      if (obj.globalBg) Object.assign(state.globalBg, obj.globalBg); 
      
      if (window.MapDataUI) {
        window.MapDataUI.applyGlobalBg();
      }
      
      const sysPrompt = $('sysPrompt');
      if (sysPrompt) sysPrompt.value = obj.sysPrompt ?? sysPrompt.value ?? DEFAULT_SYS_PROMPT;
    } else if (obj.nodes && obj.edges) { 
      state.mapData = { 
        ...structuredClone(DEFAULT_MAP), 
        nodes: obj.nodes, 
        edges: obj.edges, 
        title: obj.title || DEFAULT_MAP.title 
      }; 
    } else { 
      throw new Error("JSON 结构不支持"); 
    }
    
    if (window.MapDataNodes) {
      window.MapDataNodes.clearSelection();
    }
    if (window.NodeMiniState) {
      window.NodeMiniState.close();
    }
    if (window.MapDataUI) {
      window.MapDataUI.render();
    }
    if (window.MapDataStorage) {
      window.MapDataStorage.saveAll();
    }
  }
  
  // 导出地图
  function exportMap() {
    const state = window.MapDataState;
    const sysPrompt = $('sysPrompt');
    const filename = (state.mapData.title || "map").replace(/[^\w\u4e00-\u9fa5]+/g, "_") + "_" + new Date().toISOString().slice(0,10) + ".json";
    
    const payload = {
      mapData: state.mapData,
      encounter: window.Encounter?.data || {},
      globalBg: state.globalBg,
      sysPrompt: sysPrompt?.value || DEFAULT_SYS_PROMPT,
      exportedAt: new Date().toISOString(),
      version: "1.0"
    };
    
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type:"application/json"});
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
    URL.revokeObjectURL(a.href);
    
    // 更新备份时间戳
    if (window.MapDataBackup) {
      window.MapDataBackup.updateBackupTimestamp();
    }
    showToast("✓ 地图已导出备份", "success");
  }
  
  // 新建地图
  function newMap() {
    const state = window.MapDataState;
    state.resetMapData();
    
    if (window.Encounter) {
      window.Encounter.restore({ bgDataUrl: "", tokens: [] });
    }
    
    if (window.MapDataNodes) {
      window.MapDataNodes.clearSelection();
    }
    if (window.NodeMiniState) {
      window.NodeMiniState.close();
    }
    if (window.MapDataUI) {
      window.MapDataUI.render();
    }
    if (window.MapDataStorage) {
      window.MapDataStorage.saveAll();
    }
  }
  
  return {
    importMapText,
    exportMap,
    newMap
  };
})();

window.MapDataImportExport = MapDataImportExport;