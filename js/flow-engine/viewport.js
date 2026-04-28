/**
 * FlowEngine 视口模块 - 缩放、平移、网格更新
 */

const FlowViewport = (() => {
  const { $ } = window.AppUtils;
  const S = window.FlowState;
  
  // 防抖定时器
  let viewportSaveTimer = null;
  
  /**
   * 更新视口变换
   */
  function updateTransform() {
    if (S.vpEl) {
      const transformStr = `translate(${S.vp.x}px,${S.vp.y}px) scale(${S.vp.z})`;
      S.vpEl.style.transform = transformStr;
    }
    updateGrid();
    updateRoadLabelOpacity();
    if (window.FlowScale) window.FlowScale.updateScaleBar();
    if (window.FlowMinimap) window.FlowMinimap.update();
  }
  
  /**
   * 更新网格背景
   */
  function updateGrid() {
    const grid = $('flowGrid');
    if (!grid) return;
    
    const baseGridSize = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--grid-size')) || 48;
    const scaledSize = baseGridSize * S.vp.z;
    
    grid.style.backgroundSize = `${scaledSize}px ${scaledSize}px`;
    
    const offsetX = S.vp.x % scaledSize;
    const offsetY = S.vp.y % scaledSize;
    grid.style.backgroundPosition = `${offsetX}px ${offsetY}px`;
  }
  
  /**
   * 根据缩放级别调整道路标签透明度
   */
  function updateRoadLabelOpacity() {
    if (!S.svg) return;
    
    let userOpacity = 1;
    if (window.MapData && window.MapData.gridSettings) {
      const userVal = window.MapData.gridSettings.roadLabelOpacity;
      if (typeof userVal === 'number') {
        userOpacity = userVal / 100;
      }
    }
    
    let zoomFactor;
    if (S.vp.z < 0.4) {
      zoomFactor = 0;
    } else if (S.vp.z < 0.7) {
      zoomFactor = (S.vp.z - 0.4) / 0.3;
    } else {
      zoomFactor = 1;
    }
    
    const finalOpacity = userOpacity * zoomFactor;
    S.svg.style.setProperty('--road-label-opacity', finalOpacity);
  }
  
  /**
   * 更新缩放标签
   */
  function updateZoomLabel() {
    const l = $('flowZoomLabel');
    if (l) l.textContent = Math.round(S.vp.z * 100) + '%';
  }
  
  /**
   * 按增量缩放
   */
  function zoomBy(delta) {
    const r = S.ctr.getBoundingClientRect();
    const cx = r.width / 2, cy = r.height / 2;
    const wx = (cx - S.vp.x) / S.vp.z;
    const wy = (cy - S.vp.y) / S.vp.z;
    
    S.vp.z = Math.max(S.MINZ, Math.min(S.MAXZ, S.vp.z + delta));
    S.vp.x = cx - wx * S.vp.z;
    S.vp.y = cy - wy * S.vp.z;
    
    updateTransform();
    updateZoomLabel();
  }
  
  /**
   * 自适应视图
   */
  function fitView() {
    const mapData = S.getMapData();
    const playerMode = S.getPlayerMode();
    
    if (!mapData.nodes.length) return;
    
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const n of mapData.nodes) {
      if (playerMode && !n.discovered) continue;
      x0 = Math.min(x0, n.x);
      x1 = Math.max(x1, n.x);
      y0 = Math.min(y0, n.y);
      y1 = Math.max(y1, n.y);
    }
    
    if (!Number.isFinite(x0)) return;
    
    const p = 80;
    const w = x1 - x0 + p * 2;
    const h = y1 - y0 + p * 2;
    const r = S.ctr.getBoundingClientRect();
    const s = Math.min(r.width / w, r.height / h, 1.5);
    
    S.vp.z = s;
    S.vp.x = r.width / 2 - ((x0 + x1) / 2) * s;
    S.vp.y = r.height / 2 - ((y0 + y1) / 2) * s;
    
    updateTransform();
    updateZoomLabel();
  }
  
  /**
   * 聚焦到起点
   */
  function focusOnStart(zoomLevel = 1.2) {
    const mapData = S.getMapData();
    if (!mapData.nodes.length || !S.ctr) return;
    
    const startNode = mapData.nodes.find(n => n.id === 'start' || n._isStart);
    const targetNode = startNode || mapData.nodes[0];
    
    if (!targetNode) return;
    
    const r = S.ctr.getBoundingClientRect();
    S.vp.z = Math.max(S.MINZ, Math.min(S.MAXZ, zoomLevel));
    S.vp.x = r.width / 2 - targetNode.x * S.vp.z;
    S.vp.y = r.height / 2 - targetNode.y * S.vp.z;
    
    updateTransform();
    updateZoomLabel();
    if (window.FlowMinimap) window.FlowMinimap.update();
  }
  
  /**
   * 居中到指定节点
   */
  function centerToNode(id) {
    const mapData = S.getMapData();
    const n = mapData.nodes.find(x => x.id === id);
    if (!n || !S.ctr) return;
    
    const r = S.ctr.getBoundingClientRect();
    S.vp.x = r.width / 2 - n.x * S.vp.z;
    S.vp.y = r.height / 2 - n.y * S.vp.z;
    
    updateTransform();
    if (window.FlowMinimap) window.FlowMinimap.update();
  }
  
  /**
   * 获取节点屏幕位置
   */
  function getNodeScreenPosition(id) {
    const mapData = S.getMapData();
    const n = mapData.nodes.find(x => x.id === id);
    if (!n || !S.ctr) return null;
    
    const r = S.ctr.getBoundingClientRect();
    return {
      x: n.x * S.vp.z + S.vp.x + r.left,
      y: n.y * S.vp.z + S.vp.y + r.top
    };
  }
  
  /**
   * 获取视口状态
   */
  function getViewportState() {
    return { x: S.vp.x, y: S.vp.y, z: S.vp.z };
  }
  
  /**
   * 设置视口状态
   */
  function setViewportState(state) {
    if (!state || typeof state !== 'object') return false;
    
    if (typeof state.x === 'number' && Number.isFinite(state.x)) {
      S.vp.x = state.x;
    }
    if (typeof state.y === 'number' && Number.isFinite(state.y)) {
      S.vp.y = state.y;
    }
    if (typeof state.z === 'number' && Number.isFinite(state.z)) {
      S.vp.z = Math.max(S.MINZ, Math.min(S.MAXZ, state.z));
    }
    
    updateTransform();
    updateZoomLabel();
    if (window.FlowMinimap) window.FlowMinimap.update();
    return true;
  }
  
  /**
   * 视口变化后的保存回调（防抖）
   */
  function onViewportChange() {
    clearTimeout(viewportSaveTimer);
    viewportSaveTimer = setTimeout(() => {
      if (S.onSaveAll) {
        if (window.MapData && typeof window.MapData.saveViewportState === 'function') {
          window.MapData.saveViewportState(getViewportState());
        }
      }
    }, 500);
  }
  
  /**
   * 滚轮缩放处理
   */
  function onWheel(ev) {
    ev.preventDefault();
    const r = S.ctr.getBoundingClientRect();
    const mx = ev.clientX - r.left;
    const my = ev.clientY - r.top;
    const wx = (mx - S.vp.x) / S.vp.z;
    const wy = (my - S.vp.y) / S.vp.z;
    const d = ev.deltaY > 0 ? -S.ZS : S.ZS;
    
    S.vp.z = Math.max(S.MINZ, Math.min(S.MAXZ, S.vp.z + d));
    S.vp.x = mx - wx * S.vp.z;
    S.vp.y = my - wy * S.vp.z;
    
    updateTransform();
    updateZoomLabel();
    if (window.FlowMinimap) window.FlowMinimap.update();
    onViewportChange();
  }
  
  return {
    updateTransform,
    updateGrid,
    updateRoadLabelOpacity,
    updateZoomLabel,
    zoomBy,
    fitView,
    focusOnStart,
    centerToNode,
    getNodeScreenPosition,
    getViewportState,
    setViewportState,
    onViewportChange,
    onWheel
  };
})();

window.FlowViewport = FlowViewport;