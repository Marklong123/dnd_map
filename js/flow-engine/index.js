/**
 * FlowEngine 主入口 - 整合所有子模块，提供统一API
 * 
 * 子模块：
 * - state.js     共享状态和常量
 * - scale.js     比例尺和距离计算
 * - viewport.js  视口控制
 * - nodes.js     节点渲染
 * - edges.js     边渲染和悬浮窗
 * - layout.js    自动布局算法
 * - minimap.js   小地图
 */

const FlowEngine = (() => {
  const { $ } = window.AppUtils;
  const S = window.FlowState;
  
  /**
   * 初始化引擎
   */
  function init(options = {}) {
    if (options.getMapData) S.getMapData = options.getMapData;
    if (options.getPlayerMode) S.getPlayerMode = options.getPlayerMode;
    if (options.onNodeSelect) S.onNodeSelect = options.onNodeSelect;
    if (options.onNodeClick) S.onNodeClick = options.onNodeClick;
    if (options.onSaveAll) S.onSaveAll = options.onSaveAll;
    
    S.ctr = $('flowContainer');
    S.vpEl = $('flowViewport');
    S.svg = $('flowEdges');
    S.nodesCtr = $('flowNodes');
    S.mmCanvas = $('flowMinimapCanvas');
    
    if (!S.ctr) return;
    
    // 创建边标签HTML层
    createEdgeLabelLayer();
    
    // 事件绑定
    S.ctr.addEventListener('pointerdown', onPtrDown);
    S.ctr.addEventListener('pointermove', onPtrMove);
    S.ctr.addEventListener('pointerup', onPtrUp);
    S.ctr.addEventListener('pointercancel', onPtrUp);
    S.ctr.addEventListener('wheel', window.FlowViewport.onWheel, { passive: false });
    
    $('btnZoomIn')?.addEventListener('click', () => window.FlowViewport.zoomBy(S.ZS));
    $('btnZoomOut')?.addEventListener('click', () => window.FlowViewport.zoomBy(-S.ZS));
    $('btnFitView')?.addEventListener('click', window.FlowViewport.fitView);
    
    // 小地图初始化
    if (S.mmCanvas) {
      const r = S.mmCanvas.parentElement.getBoundingClientRect();
      S.mmCanvas.width = r.width * 2;
      S.mmCanvas.height = r.height * 2;
      S.mmCanvas.style.width = r.width + 'px';
      S.mmCanvas.style.height = r.height + 'px';
    }
    
    // 创建比例尺和距离显示
    window.FlowScale.createScaleBar();
    window.FlowScale.createDragDistanceOverlay();
  }
  
  /**
   * 创建边标签HTML层
   */
  function createEdgeLabelLayer() {
    if (S.edgeLabelLayer) return;
    
    S.edgeLabelLayer = document.createElement('div');
    S.edgeLabelLayer.id = 'flowEdgeLabels';
    S.edgeLabelLayer.className = 'flow-edge-labels';
    S.edgeLabelLayer.style.cssText = `
      position: absolute;
      top: 0;
      left: 0;
      pointer-events: none;
      z-index: 100;
    `;
    
    if (S.vpEl) {
      S.vpEl.appendChild(S.edgeLabelLayer);
    }
  }
  
  // ========== 指针事件处理 ==========
  
  function onPtrDown(ev) {
    if (ev.target.closest('.flow-node,.flow-control-btn,.flow-edge-label-group,.flow-edge-label-html,.edge-popup,#flowEdgeLabels') || ev.button !== 0) return;
    S.pan = { x: ev.clientX, y: ev.clientY, vx: S.vp.x, vy: S.vp.y };
    S.ctr.classList.add('panning');
    S.ctr.setPointerCapture(ev.pointerId);
    if (!ev.target.closest('.flow-node')) window.FlowNodes.selectNode(null);
  }
  
  function onPtrMove(ev) {
    const mapData = S.getMapData();
    
    if (S.pan) {
      S.vp.x = S.pan.vx + ev.clientX - S.pan.x;
      S.vp.y = S.pan.vy + ev.clientY - S.pan.y;
      window.FlowViewport.updateTransform();
    }
    
    if (S.drag) {
      const dx = ev.clientX - S.drag.x, dy = ev.clientY - S.drag.y;
      if (Math.abs(dx) > 3 || Math.abs(dy) > 3) S.drag.moved = true;
      
      const n = mapData.nodes.find(x => x.id === S.drag.id);
      if (n) {
        n.x = S.drag.nx + dx / S.vp.z;
        n.y = S.drag.ny + dy / S.vp.z;
        window.FlowNodes.updateNodePosition(S.drag.id);
        window.FlowEdges.updateEdges();
        window.FlowMinimap.update();
        window.FlowScale.updateDragDistanceDisplay(S.drag.id);
        window.FlowEdges.updateEdgePopupRealtime(S.drag.id);
      }
    }
  }
  
  function onPtrUp() {
    if (S.pan) {
      S.pan = null;
      S.ctr.classList.remove('panning');
      window.FlowViewport.onViewportChange();
    }
    
    if (S.drag) {
      const dragId = S.drag.id;
      const wasMoved = S.drag.moved;
      S.nodeEls.get(dragId)?.classList.remove('dragging');
      
      if (wasMoved) {
        window.FlowEdges.updateEdgeDistancesForNode(dragId);
      }
      
      window.FlowScale.hideDragDistanceDisplay();
      S.drag = null;
      
      if (!wasMoved) {
        // 检查开发者模式
        if (window.UIHandlers && typeof window.UIHandlers.isDevModeEnabled === 'function' && window.UIHandlers.isDevModeEnabled()) {
          const mapData = S.getMapData();
          const node = mapData.nodes.find(n => n.id === dragId);
          if (node) {
            const nodeEl = S.nodeEls.get(dragId);
            if (nodeEl) {
              const rect = nodeEl.getBoundingClientRect();
              window.UIHandlers.showNodeStyleFloat(node.type, rect.right + 10, rect.top);
            }
          }
          window.FlowNodes.selectNode(dragId);
        } else {
          window.FlowNodes.selectNode(dragId);
          window.FlowEdges.toggleEdgeHighlight(dragId);
          if (S.onNodeClick) S.onNodeClick(dragId);
        }
      } else {
        if (S.onSaveAll) S.onSaveAll();
      }
    }
  }
  
  // ========== 渲染 ==========
  
  function render() {
    window.FlowNodes.render();
    window.FlowEdges.updateEdges();
    window.FlowMinimap.update();
    window.FlowViewport.updateZoomLabel();
  }
  
  function applyPlayerMode() {
    window.FlowNodes.applyPlayerMode();
    window.FlowEdges.updateEdges();
    window.FlowMinimap.update();
  }
  
  // ========== PL模式 ==========
  
  function setPLMode(enabled) {
    S.plModeEnabled = !!enabled;
    console.log('[FlowEngine] PL模式:', S.plModeEnabled ? '启用' : '禁用');
  }
  
  function isPLMode() {
    return S.plModeEnabled;
  }
  
  // ========== 导出API ==========
  
  return {
    init,
    render,
    applyPlayerMode,
    setPLMode,
    isPLMode,
    
    // 节点操作
    selectNode: (...args) => window.FlowNodes.selectNode(...args),
    setNodeTypeOpacity: (...args) => window.FlowNodes.setNodeTypeOpacity(...args),
    getNodeTypeOpacity: (...args) => window.FlowNodes.getNodeTypeOpacity(...args),
    getAllNodeTypeOpacities: () => window.FlowNodes.getAllNodeTypeOpacities(),
    loadNodeTypeOpacities: (...args) => window.FlowNodes.loadNodeTypeOpacities(...args),
    resetNodeTypeOpacities: () => window.FlowNodes.resetNodeTypeOpacities(),
    setNodeTypeSize: (...args) => window.FlowNodes.setNodeTypeSize(...args),
    getNodeTypeSize: (...args) => window.FlowNodes.getNodeTypeSize(...args),
    getAllNodeTypeSizes: () => window.FlowNodes.getAllNodeTypeSizes(),
    loadNodeTypeSizes: (...args) => window.FlowNodes.loadNodeTypeSizes(...args),
    resetNodeTypeSizes: () => window.FlowNodes.resetNodeTypeSizes(),
    getGlobalNodeOpacity: () => window.FlowNodes.getGlobalNodeOpacity(),
    setGlobalNodeOpacity: (...args) => window.FlowNodes.setGlobalNodeOpacity(...args),
    applyGlobalNodeOpacity: () => window.FlowNodes.applyGlobalNodeOpacity(),
    
    // 视口操作
    fitView: () => window.FlowViewport.fitView(),
    focusOnStart: (...args) => window.FlowViewport.focusOnStart(...args),
    centerToNode: (...args) => window.FlowViewport.centerToNode(...args),
    getNodeScreenPosition: (...args) => window.FlowViewport.getNodeScreenPosition(...args),
    getViewportState: () => window.FlowViewport.getViewportState(),
    setViewportState: (...args) => window.FlowViewport.setViewportState(...args),
    
    // 边操作
    updateEdges: () => window.FlowEdges.updateEdges(),
    toggleEdgeHighlight: (...args) => window.FlowEdges.toggleEdgeHighlight(...args),
    clearEdgeHighlight: () => window.FlowEdges.clearEdgeHighlight(),
    showEdgePopup: (...args) => window.FlowEdges.showEdgePopup(...args),
    hideEdgePopup: () => window.FlowEdges.hideEdgePopup(),
    
    // 布局
    autoLayout: () => window.FlowLayout.autoLayout(),
    logDistanceStats: () => window.FlowLayout.logDistanceStats(),
    
    // 比例尺
    getKmPerGrid: () => window.FlowScale.getKmPerGrid(),
    setKmPerGrid: (...args) => window.FlowScale.setKmPerGrid(...args),
    getTravelSpeed: () => window.FlowScale.getTravelSpeed(),
    setTravelSpeed: (...args) => window.FlowScale.setTravelSpeed(...args),
    
    // 小地图
    updateMinimap: () => window.FlowMinimap.update(),
    
    // 状态访问器
    get viewport() { return S.vp; },
    get selectedId() { return S.selId; },
    get highlightedId() { return S.highlightedNodeId; }
  };
})();

window.FlowEngine = FlowEngine;