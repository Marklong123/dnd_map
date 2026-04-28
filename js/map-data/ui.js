/**
 * DND 图谱地图 - UI模块
 * 应用设置、渲染、元数据刷新
 */

const MapDataUI = (() => {
  const { $ } = window.AppUtils;
  
  // 应用全局背景
  function applyGlobalBg() {
    const state = window.MapDataState;
    document.documentElement.style.setProperty(
      '--globalBgImage', 
      state.globalBg.imgDataUrl ? `url(${state.globalBg.imgDataUrl})` : 'none'
    );
  }
  
  // 应用网格设置
  function applyGridSettings() {
    const state = window.MapDataState;
    document.documentElement.style.setProperty('--grid-opacity', (state.gridSettings.opacity / 100).toString());
    
    const gridOpacity = $('gridOpacity');
    const gridOpacityVal = $('gridOpacityVal');
    
    if (gridOpacity) {
      gridOpacity.value = state.gridSettings.opacity;
      if (gridOpacityVal) gridOpacityVal.textContent = state.gridSettings.opacity + '%';
    }
    
    // 应用道路名称透明度设置
    const roadLabelOpacity = state.gridSettings.roadLabelOpacity !== undefined ? state.gridSettings.roadLabelOpacity : 100;
    document.documentElement.style.setProperty('--road-label-opacity', roadLabelOpacity / 100);
    
    const roadLabelOpacityEl = $('roadLabelOpacity');
    const roadLabelOpacityVal = $('roadLabelOpacityVal');
    if (roadLabelOpacityEl) {
      roadLabelOpacityEl.value = roadLabelOpacity;
      if (roadLabelOpacityVal) roadLabelOpacityVal.textContent = roadLabelOpacity + '%';
    }
    
    // 应用节点类型透明度设置
    if (state.gridSettings.nodeTypeOpacities && Object.keys(state.gridSettings.nodeTypeOpacities).length > 0) {
      if (window.FlowEngine && typeof window.FlowEngine.loadNodeTypeOpacities === 'function') {
        window.FlowEngine.loadNodeTypeOpacities(state.gridSettings.nodeTypeOpacities);
      }
    }
    
    // 应用节点类型大小设置
    if (state.gridSettings.nodeTypeSizes && Object.keys(state.gridSettings.nodeTypeSizes).length > 0) {
      if (window.FlowEngine && typeof window.FlowEngine.loadNodeTypeSizes === 'function') {
        window.FlowEngine.loadNodeTypeSizes(state.gridSettings.nodeTypeSizes);
      }
    }
  }
  
  // 渲染地图
  function render() {
    const state = window.MapDataState;
    refreshMeta();
    
    if (window.FlowEngine) {
      window.FlowEngine.render();
      const missingPos = state.mapData.nodes.some(n => !Number.isFinite(n.x) || !Number.isFinite(n.y));
      if (missingPos) {
        window.FlowEngine.autoLayout();
      } else {
        window.FlowEngine.fitView();
      }
      window.FlowEngine.applyPlayerMode();
    }
    
    if (window.Encounter) {
      window.Encounter.render();
    }
  }
  
  // 刷新元数据显示
  function refreshMeta() {
    const state = window.MapDataState;
    const mapMeta = $('mapMeta');
    const aiEndpoint = $('aiEndpoint');
    const aiModelView = $('aiModelView');
    const encMeta = $('encMeta');
    const model = $('model');
    const baseUrl = $('baseUrl');
    
    if (mapMeta) mapMeta.textContent = `${state.mapData.nodes.length} / ${state.mapData.edges.length}`;
    
    if (aiEndpoint) {
      const { ensureV1 } = window.AppUtils;
      const base = ensureV1(baseUrl?.value?.trim());
      aiEndpoint.textContent = base ? base + "/chat/completions" : "—";
    }
    
    if (aiModelView) aiModelView.textContent = model?.value?.trim() || "—";
    
    if (encMeta && window.Encounter) {
      encMeta.textContent = `${window.Encounter.data.tokens.length} tokens`;
    }
  }
  
  // 保存视口状态
  function saveViewportState(vstate) {
    const state = window.MapDataState;
    if (!vstate || typeof vstate !== 'object') return;
    state.viewportState = vstate;
    if (window.MapDataStorage) {
      window.MapDataStorage.saveAll(true);
    }
  }
  
  // 获取保存的视口状态
  function getViewportState() {
    return window.MapDataState.viewportState;
  }
  
  // 恢复视口状态到 FlowEngine
  function restoreViewportState() {
    const state = window.MapDataState;
    if (window.FlowEngine && typeof window.FlowEngine.setViewportState === 'function') {
      const hasValidState = state.viewportState &&
        (state.viewportState.x !== 0 || state.viewportState.y !== 0 || state.viewportState.z !== 1);
      if (hasValidState) {
        window.FlowEngine.setViewportState(state.viewportState);
        return true;
      }
    }
    return false;
  }
  
  return {
    applyGlobalBg,
    applyGridSettings,
    render,
    refreshMeta,
    saveViewportState,
    getViewportState,
    restoreViewportState
  };
})();

window.MapDataUI = MapDataUI;