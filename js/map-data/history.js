/**
 * DND 图谱地图 - 历史记录模块
 * 撤销/重做功能
 */

const MapDataHistory = (() => {
  const { $ } = window.AppUtils;
  const { HISTORY_MAX_LENGTH } = window.AppConfig;
  
  // 获取内容字符串（用于历史记录比较）
  function getContentString() {
    const state = window.MapDataState;
    return JSON.stringify({ 
      mapData: state.mapData, 
      encounter: window.Encounter?.data || {}, 
      globalBg: { imgDataUrl: state.globalBg.imgDataUrl || "" }, 
      gridSettings: state.gridSettings 
    });
  }
  
  // 推入历史记录
  function pushHistory() {
    const state = window.MapDataState;
    if (state.isTimeTraveling) return;
    
    const current = getContentString();
    if (current === state.lastContentState) return;
    
    state.historyStack.push(state.lastContentState);
    if (state.historyStack.length > HISTORY_MAX_LENGTH) {
      state.historyStack.shift();
    }
    state.futureStack.length = 0;
    state.lastContentState = current;
    updateUndoUi();
  }
  
  // 恢复内容
  function restoreContent(jsonStr) {
    const state = window.MapDataState;
    try {
      const payload = JSON.parse(jsonStr);
      if (payload.mapData) state.mapData = payload.mapData;
      if (payload.encounter && window.Encounter) {
        window.Encounter.restore(payload.encounter);
      }
      if (payload.globalBg) Object.assign(state.globalBg, payload.globalBg);
      if (payload.gridSettings) Object.assign(state.gridSettings, payload.gridSettings);
      
      // 调用UI模块应用设置
      if (window.MapDataUI) {
        window.MapDataUI.applyGlobalBg();
        window.MapDataUI.applyGridSettings();
      }
      
      // 调用节点模块清除选择
      if (window.MapDataNodes) {
        window.MapDataNodes.clearSelection();
      }
      
      if (window.NodeMiniState) {
        window.NodeMiniState.close();
      }
      
      // 调用UI模块渲染
      if (window.MapDataUI) {
        window.MapDataUI.render();
      }
      
      if (window.Encounter) {
        window.Encounter.render();
      }
    } catch(e) { 
      console.error("Undo error", e); 
    }
  }
  
  // 执行撤销
  function performUndo() {
    const state = window.MapDataState;
    if (state.historyStack.length === 0) return;
    
    state.isTimeTraveling = true;
    state.futureStack.push(getContentString());
    const prevStr = state.historyStack.pop();
    state.lastContentState = prevStr;
    restoreContent(prevStr);
    state.isTimeTraveling = false;
    updateUndoUi();
    
    // 调用存储模块保存
    if (window.MapDataStorage) {
      window.MapDataStorage.saveAll(true);
    }
  }
  
  // 执行重做
  function performRedo() {
    const state = window.MapDataState;
    if (state.futureStack.length === 0) return;
    
    state.isTimeTraveling = true;
    state.historyStack.push(getContentString());
    const nextStr = state.futureStack.pop();
    state.lastContentState = nextStr;
    restoreContent(nextStr);
    state.isTimeTraveling = false;
    updateUndoUi();
    
    // 调用存储模块保存
    if (window.MapDataStorage) {
      window.MapDataStorage.saveAll(true);
    }
  }
  
  // 更新撤销/重做按钮状态
  function updateUndoUi() {
    const state = window.MapDataState;
    const btnUndo = $("btnUndo");
    const btnRedo = $("btnRedo");
    
    if (btnUndo) { 
      btnUndo.disabled = state.historyStack.length === 0; 
      btnUndo.textContent = `↶ 撤销 (${state.historyStack.length})`; 
    }
    if (btnRedo) {
      btnRedo.disabled = state.futureStack.length === 0;
    }
  }
  
  // 初始化历史记录
  function initHistory() {
    const state = window.MapDataState;
    state.lastContentState = getContentString();
    updateUndoUi();
  }
  
  return {
    getContentString,
    pushHistory,
    restoreContent,
    performUndo,
    performRedo,
    updateUndoUi,
    initHistory
  };
})();

window.MapDataHistory = MapDataHistory;