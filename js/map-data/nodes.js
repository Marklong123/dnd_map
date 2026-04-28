/**
 * DND 图谱地图 - 节点模块
 * 节点选择、删除操作
 */

const MapDataNodes = (() => {
  const { $ } = window.AppUtils;
  
  // 清除选择
  function clearSelection() {
    const state = window.MapDataState;
    state.selectedNodeId = null;
    
    const selName = $('selName');
    const selType = $('selType');
    const selDiscovered = $('selDiscovered');
    const selSummary = $('selSummary');
    const selSecrets = $('selSecrets');
    const btnApplyNode = $('btnApplyNode');
    const btnToggleDiscover = $('btnToggleDiscover');
    const btnDeleteNode = $('btnDeleteNode');
    
    if (selName) selName.value = "";
    if (selType) selType.value = "poi";
    if (selDiscovered) selDiscovered.value = "true";
    if (selSummary) selSummary.value = "";
    if (selSecrets) selSecrets.value = "";
    
    [selName, selType, selDiscovered, selSummary, selSecrets, btnApplyNode, btnToggleDiscover, btnDeleteNode].forEach(el => {
      if (el) el.disabled = true;
    });
    
    if (selName) selName.placeholder = "未选择节点";
  }
  
  // 选中节点（仅更新面板UI，不触发FlowEngine选择以避免循环）
  function selectNode(nodeId) {
    const state = window.MapDataState;
    state.selectedNodeId = nodeId;
    const n = state.mapData.nodes.find(x => x.id === nodeId);
    if (!n) return;
    
    const selName = $('selName');
    const selType = $('selType');
    const selDiscovered = $('selDiscovered');
    const selSummary = $('selSummary');
    const selSecrets = $('selSecrets');
    const btnApplyNode = $('btnApplyNode');
    const btnToggleDiscover = $('btnToggleDiscover');
    const btnDeleteNode = $('btnDeleteNode');
    
    if (selName) selName.value = n.name || n.id;
    if (selType) selType.value = n.type || "poi";
    if (selDiscovered) selDiscovered.value = String(!!n.discovered);
    if (selSummary) selSummary.value = n.summary || "";
    if (selSecrets) selSecrets.value = n.secrets || "";
    
    [selName, selType, selDiscovered, selSummary, selSecrets, btnApplyNode, btnToggleDiscover, btnDeleteNode].forEach(el => {
      if (el) el.disabled = false;
    });
  }
  
  // 删除节点
  function deleteNode(nodeId) {
    const state = window.MapDataState;
    if (!nodeId) return;
    
    if (window.NodeMiniState && window.NodeMiniState.nodeId === nodeId) {
      window.NodeMiniState.close();
    }
    
    state.mapData.nodes = state.mapData.nodes.filter(n => n.id !== nodeId);
    state.mapData.edges = state.mapData.edges.filter(e => e.source !== nodeId && e.target !== nodeId);
    
    clearSelection();
    
    if (window.MapDataUI) {
      window.MapDataUI.render();
    }
    if (window.MapDataStorage) {
      window.MapDataStorage.saveAll();
    }
  }
  
  return {
    clearSelection,
    selectNode,
    deleteNode
  };
})();

window.MapDataNodes = MapDataNodes;