/**
 * FlowEngine 节点模块 - 节点渲染、选择、透明度控制
 */

const FlowNodes = (() => {
  const S = window.FlowState;
  const { NODE_SIZE_SCALE, NODE_TYPE_OPACITY, NODE_ALTITUDE_LEVEL, NODE_BASE_RADIUS, getNodeIcons } = window.AppConfig;
  
  /**
   * 创建节点元素
   */
  function mkNode(n) {
    const icons = getNodeIcons();
    const d = document.createElement('div');
    d.className = 'flow-node';
    d.dataset.id = n.id;
    d.dataset.type = n.type || 'poi';
    
    if (n._isStart || n.id === 'start') d.classList.add('start-node');
    if (n._isEnd) d.classList.add('end-node');
    
    // 节点大小
    const scale = S.nodeTypeSizeOverrides[n.type] ?? NODE_SIZE_SCALE[n.type] ?? 1.0;
    d.style.setProperty('--node-scale', scale);
    if (scale !== 1.0) {
      d.classList.add('scaled-node');
    }
    
    // 海拔阴影
    const altitudeLevel = NODE_ALTITUDE_LEVEL[n.type] || 3;
    d.classList.add(`altitude-${altitudeLevel}`);
    
    // 图标
    const ic = document.createElement('div');
    ic.className = 'flow-node-icon';
    ic.innerHTML = icons[n.type] || icons.poi;
    
    // 透明度
    const typeOpacity = S.nodeTypeOpacityOverrides[n.type] ?? NODE_TYPE_OPACITY[n.type] ?? 0.45;
    ic.style.opacity = typeOpacity;
    d.appendChild(ic);
    
    // 标签
    const lb = document.createElement('div');
    lb.className = 'flow-node-label';
    lb.textContent = n.name || n.id;
    d.appendChild(lb);
    
    d.style.left = n.x + 'px';
    d.style.top = n.y + 'px';
    
    const playerMode = S.getPlayerMode();
    if (!n.discovered && playerMode) {
      d.classList.add('hidden');
      d.style.display = 'none';
    }
    
    // 交互事件
    d.addEventListener('pointerdown', ev => {
      if (ev.button !== 0) return;
      ev.stopPropagation();
      
      // PL模式禁止拖拽
      if (S.plModeEnabled) {
        selectNode(n.id);
        if (window.FlowEdges) window.FlowEdges.toggleEdgeHighlight(n.id);
        if (S.onNodeClick) S.onNodeClick(n.id);
        return;
      }
      
      S.drag = { id: n.id, x: ev.clientX, y: ev.clientY, nx: n.x, ny: n.y, moved: false };
      S.nodeEls.get(n.id)?.classList.add('dragging');
      S.ctr.setPointerCapture(ev.pointerId);
    });
    
    return d;
  }
  
  /**
   * 选中节点
   */
  function selectNode(id) {
    if (S.selId) S.nodeEls.get(S.selId)?.classList.remove('selected');
    S.selId = id;
    if (id) {
      S.nodeEls.get(id)?.classList.add('selected');
      if (S.onNodeSelect) S.onNodeSelect(id);
    } else {
      if (window.FlowEdges) window.FlowEdges.clearEdgeHighlight();
    }
  }
  
  /**
   * 更新节点位置
   */
  function updateNodePosition(id) {
    const mapData = S.getMapData();
    const n = mapData.nodes.find(x => x.id === id);
    const el = S.nodeEls.get(id);
    if (n && el) {
      el.style.left = n.x + 'px';
      el.style.top = n.y + 'px';
    }
  }
  
  /**
   * 获取节点半径
   */
  function getNodeRadius(node) {
    const scale = NODE_SIZE_SCALE[node.type] || 1.0;
    return (NODE_BASE_RADIUS || 40) * scale;
  }
  
  /**
   * 渲染所有节点
   */
  function render() {
    const mapData = S.getMapData();
    
    if (!S.nodesCtr) {
      console.error('[FlowNodes.render] nodesCtr 不存在');
      return;
    }
    
    S.nodesCtr.innerHTML = '';
    S.nodeEls.clear();
    
    if (!mapData?.nodes?.length) {
      console.warn('[FlowNodes.render] 没有节点数据');
      return;
    }
    
    for (const n of mapData.nodes) {
      // PL模式跳过未发现节点
      if (S.plModeEnabled && !n.discovered) continue;
      
      const el = mkNode(n);
      S.nodesCtr.appendChild(el);
      S.nodeEls.set(n.id, el);
    }
    
    if (S.selId) S.nodeEls.get(S.selId)?.classList.add('selected');
  }
  
  /**
   * 应用玩家模式可见性
   */
  function applyPlayerMode() {
    const mapData = S.getMapData();
    const pm = S.getPlayerMode();
    
    for (const [id, el] of S.nodeEls) {
      const n = mapData.nodes.find(x => x.id === id);
      if (!n) continue;
      
      if (pm && !n.discovered) {
        el.classList.add('hidden');
        el.style.display = 'none';
      } else {
        el.classList.remove('hidden');
        el.style.display = '';
      }
    }
  }
  
  // ========== 透明度控制 ==========
  
  function setNodeTypeOpacity(type, opacity) {
    const clampedOpacity = Math.max(0.1, Math.min(0.9, opacity));
    S.nodeTypeOpacityOverrides[type] = clampedOpacity;
    
    for (const [id, el] of S.nodeEls) {
      if (el.dataset.type === type) {
        const icon = el.querySelector('.flow-node-icon');
        if (icon) icon.style.opacity = clampedOpacity;
      }
    }
  }
  
  function getNodeTypeOpacity(type) {
    return S.nodeTypeOpacityOverrides[type] ?? NODE_TYPE_OPACITY[type] ?? 0.45;
  }
  
  function getAllNodeTypeOpacities() {
    const result = {};
    const types = Object.keys(NODE_TYPE_OPACITY);
    for (const type of types) {
      result[type] = S.nodeTypeOpacityOverrides[type] ?? NODE_TYPE_OPACITY[type];
    }
    return result;
  }
  
  function loadNodeTypeOpacities(opacities) {
    if (!opacities || typeof opacities !== 'object') return;
    S.nodeTypeOpacityOverrides = { ...opacities };
    render();
  }
  
  function resetNodeTypeOpacities() {
    S.nodeTypeOpacityOverrides = {};
    render();
  }
  
  // ========== 大小控制 ==========
  
  function setNodeTypeSize(type, scale) {
    const clampedScale = Math.max(0.5, Math.min(2.0, scale));
    S.nodeTypeSizeOverrides[type] = clampedScale;
    
    for (const [id, el] of S.nodeEls) {
      if (el.dataset.type === type) {
        el.style.setProperty('--node-scale', clampedScale);
        if (clampedScale !== 1.0) {
          el.classList.add('scaled-node');
        } else {
          el.classList.remove('scaled-node');
        }
      }
    }
  }
  
  function getNodeTypeSize(type) {
    return S.nodeTypeSizeOverrides[type] ?? NODE_SIZE_SCALE[type] ?? 1.0;
  }
  
  function getAllNodeTypeSizes() {
    const result = {};
    const types = Object.keys(NODE_SIZE_SCALE);
    for (const type of types) {
      result[type] = S.nodeTypeSizeOverrides[type] ?? NODE_SIZE_SCALE[type];
    }
    return result;
  }
  
  function loadNodeTypeSizes(sizes) {
    if (!sizes || typeof sizes !== 'object') return;
    S.nodeTypeSizeOverrides = { ...sizes };
    render();
  }
  
  function resetNodeTypeSizes() {
    S.nodeTypeSizeOverrides = {};
    render();
  }
  
  // ========== 全局透明度 ==========
  
  function getGlobalNodeOpacity() {
    return window.MapData?.gridSettings?.globalNodeOpacity ?? 1.0;
  }
  
  function setGlobalNodeOpacity(value) {
    const newValue = Math.max(0.5, Math.min(2.0, Math.round(value * 100) / 100));
    S.globalNodeOpacityBoost = newValue;
    if (window.MapData && window.MapData.gridSettings) {
      window.MapData.gridSettings.globalNodeOpacity = newValue;
    }
    applyGlobalNodeOpacity();
    if (S.onSaveAll) S.onSaveAll();
    return newValue;
  }
  
  function applyGlobalNodeOpacity() {
    const boost = getGlobalNodeOpacity();
    for (const [id, el] of S.nodeEls) {
      const icon = el.querySelector('.flow-node-icon');
      if (icon) {
        const type = el.dataset.type;
        const typeOpacity = S.nodeTypeOpacityOverrides[type] ?? NODE_TYPE_OPACITY[type] ?? 0.45;
        const finalOpacity = Math.min(1.0, typeOpacity * boost);
        icon.style.opacity = finalOpacity;
      }
    }
  }
  
  return {
    mkNode,
    selectNode,
    updateNodePosition,
    getNodeRadius,
    render,
    applyPlayerMode,
    setNodeTypeOpacity,
    getNodeTypeOpacity,
    getAllNodeTypeOpacities,
    loadNodeTypeOpacities,
    resetNodeTypeOpacities,
    setNodeTypeSize,
    getNodeTypeSize,
    getAllNodeTypeSizes,
    loadNodeTypeSizes,
    resetNodeTypeSizes,
    getGlobalNodeOpacity,
    setGlobalNodeOpacity,
    applyGlobalNodeOpacity
  };
})();

window.FlowNodes = FlowNodes;