/**
 * FlowEngine 比例尺模块 - 距离计算、比例尺UI、行进时间
 */

const FlowScale = (() => {
  const { $, showToast } = window.AppUtils;
  const S = window.FlowState;
  
  /**
   * 获取每格代表的公里数
   */
  function getKmPerGrid() {
    return window.MapData?.gridSettings?.kmPerGrid || 25;
  }
  
  /**
   * 设置每格代表的公里数
   */
  function setKmPerGrid(value) {
    const newValue = Math.max(0.1, Math.min(500, Math.round(value * 10) / 10));
    if (window.MapData && window.MapData.gridSettings) {
      window.MapData.gridSettings.kmPerGrid = newValue;
    }
    if (S.onSaveAll) S.onSaveAll();
    updateScaleBar();
    return newValue;
  }
  
  /**
   * 获取自定义行进速度（公里/天）
   */
  function getTravelSpeed() {
    return window.MapData?.gridSettings?.travelSpeed || 30;
  }
  
  /**
   * 设置自定义行进速度
   */
  function setTravelSpeed(value) {
    const newValue = Math.max(5, Math.min(200, Math.round(value)));
    if (window.MapData && window.MapData.gridSettings) {
      window.MapData.gridSettings.travelSpeed = newValue;
    }
    if (S.onSaveAll) S.onSaveAll();
    refreshEdgePopupSpeed();
    return newValue;
  }
  
  /**
   * 获取地形实际速度
   */
  function getTerrainSpeed(terrain) {
    const baseSpeed = getTravelSpeed();
    const terrainInfo = S.TERRAIN_INFO[terrain] || S.TERRAIN_INFO.trail;
    return Math.round(baseSpeed * terrainInfo.speedFactor);
  }
  
  /**
   * 计算行进时间
   */
  function calculateTravelTime(distance, terrain) {
    const terrainInfo = S.TERRAIN_INFO[terrain] || S.TERRAIN_INFO.trail;
    
    if (terrain === 'portal' || terrainInfo.speedFactor === 0) {
      return { text: '瞬间', detail: '魔法传送', hours: 0, days: 0, speed: 0 };
    }
    
    const speed = getTerrainSpeed(terrain);
    const totalDays = distance / speed;
    const days = Math.floor(totalDays);
    const remainingHours = Math.round((totalDays - days) * 8);
    
    let text;
    if (totalDays < 0.125) {
      text = '不足1小时';
    } else if (days === 0) {
      text = `约${remainingHours}小时`;
    } else if (remainingHours === 0) {
      text = `${days}天`;
    } else {
      text = `${days}天${remainingHours}小时`;
    }
    
    const detail = `按${terrainInfo.name}速度（${speed}km/天）计算`;
    return { text, detail, hours: totalDays * 8, days: totalDays, speed };
  }
  
  /**
   * 像素距离转公里
   */
  function pixelsToKm(pixelDistance) {
    const gridSize = window.MapData?.gridSettings?.size || 48;
    const KM_PER_GRID = getKmPerGrid();
    const PIXELS_PER_KM = gridSize / KM_PER_GRID;
    return pixelDistance / PIXELS_PER_KM;
  }
  
  /**
   * 刷新道路悬浮窗的速度显示
   */
  function refreshEdgePopupSpeed() {
    if (!S.edgePopup || !S.currentEdgeData) return;
    
    const mapData = S.getMapData();
    const sourceNode = mapData.nodes.find(n => n.id === S.currentEdgeData.source);
    const targetNode = mapData.nodes.find(n => n.id === S.currentEdgeData.target);
    
    if (!sourceNode || !targetNode) return;
    
    const dx = targetNode.x - sourceNode.x;
    const dy = targetNode.y - sourceNode.y;
    const pixelDist = Math.sqrt(dx * dx + dy * dy);
    const realtimeDistance = Math.round(pixelsToKm(pixelDist));
    
    const terrainKey = S.currentEdgeData.terrain || 'trail';
    const travelTime = calculateTravelTime(realtimeDistance, terrainKey);
    
    const timeEl = S.edgePopup.querySelector('.edge-popup-time');
    if (timeEl) {
      timeEl.textContent = travelTime.text;
      timeEl.classList.add('updating');
      setTimeout(() => timeEl.classList.remove('updating'), 300);
    }
    
    const speedHint = S.edgePopup.querySelector('.edge-popup-speed-hint');
    if (speedHint) {
      speedHint.textContent = `行进速度：${travelTime.speed} km/天`;
      speedHint.classList.add('updating');
      setTimeout(() => speedHint.classList.remove('updating'), 300);
    }
  }
  
  /**
   * 创建比例尺元素
   */
  function createScaleBar() {
    if (S.scaleBar) return;
    
    const kmPerGrid = getKmPerGrid();
    
    S.scaleBar = document.createElement('div');
    S.scaleBar.className = 'flow-scale-bar';
    S.scaleBar.innerHTML = `
      <div class="scale-bar-header">
        <span class="scale-bar-drag-handle">⋮⋮</span>
        <span class="scale-bar-title">比例尺</span>
      </div>
      <div class="scale-bar-line"></div>
      <div class="scale-bar-label">
        1格 = <span class="scale-value">${kmPerGrid}</span> 公里
      </div>
      <div class="scale-bar-edit">
        <label>每格 <input type="number" class="scale-input" min="0.1" max="500" step="0.1" value="${kmPerGrid}"> km</label>
        <button class="scale-apply-btn">应用</button>
      </div>
      <div class="scale-bar-hint">💡 修改后点击「地图整理」生效</div>
    `;
    
    if (S.ctr) {
      S.ctr.appendChild(S.scaleBar);
    }
    
    restoreScaleBarPosition();
    setupScaleBarDrag();
    setupScaleBarEdit();
    updateScaleBar();
  }
  
  /**
   * 设置比例尺拖拽功能
   */
  function setupScaleBarDrag() {
    if (!S.scaleBar) return;
    
    const header = S.scaleBar.querySelector('.scale-bar-header');
    if (!header) return;
    
    header.addEventListener('pointerdown', (ev) => {
      if (ev.button !== 0) return;
      ev.stopPropagation();
      ev.preventDefault();
      
      const rect = S.scaleBar.getBoundingClientRect();
      const ctrRect = S.ctr.getBoundingClientRect();
      
      S.scaleBarDrag = {
        startX: ev.clientX,
        startY: ev.clientY,
        startLeft: rect.left - ctrRect.left,
        startBottom: ctrRect.bottom - rect.bottom
      };
      
      S.scaleBar.classList.add('dragging');
      header.setPointerCapture(ev.pointerId);
    });
    
    header.addEventListener('pointermove', (ev) => {
      if (!S.scaleBarDrag) return;
      
      const dx = ev.clientX - S.scaleBarDrag.startX;
      const dy = ev.clientY - S.scaleBarDrag.startY;
      
      const ctrRect = S.ctr.getBoundingClientRect();
      const newLeft = Math.max(8, Math.min(ctrRect.width - 120, S.scaleBarDrag.startLeft + dx));
      const newBottom = Math.max(8, Math.min(ctrRect.height - 80, S.scaleBarDrag.startBottom - dy));
      
      S.scaleBar.style.left = newLeft + 'px';
      S.scaleBar.style.bottom = newBottom + 'px';
      S.scaleBar.style.right = 'auto';
      S.scaleBar.style.top = 'auto';
    });
    
    header.addEventListener('pointerup', () => {
      if (S.scaleBarDrag) {
        S.scaleBar.classList.remove('dragging');
        saveScaleBarPosition();
        S.scaleBarDrag = null;
      }
    });
    
    header.addEventListener('pointercancel', () => {
      if (S.scaleBarDrag) {
        S.scaleBar.classList.remove('dragging');
        S.scaleBarDrag = null;
      }
    });
  }
  
  /**
   * 保存比例尺位置
   */
  function saveScaleBarPosition() {
    if (!S.scaleBar) return;
    try {
      const pos = {
        left: S.scaleBar.style.left,
        bottom: S.scaleBar.style.bottom
      };
      localStorage.setItem('dnd-map-scale-bar-pos', JSON.stringify(pos));
    } catch (e) {
      console.warn('[FlowScale] 无法保存比例尺位置:', e);
    }
  }
  
  /**
   * 恢复比例尺位置
   */
  function restoreScaleBarPosition() {
    if (!S.scaleBar) return;
    try {
      const saved = localStorage.getItem('dnd-map-scale-bar-pos');
      if (saved) {
        const pos = JSON.parse(saved);
        if (pos.left) S.scaleBar.style.left = pos.left;
        if (pos.bottom) S.scaleBar.style.bottom = pos.bottom;
        S.scaleBar.style.right = 'auto';
        S.scaleBar.style.top = 'auto';
      }
    } catch (e) {
      console.warn('[FlowScale] 无法恢复比例尺位置:', e);
    }
  }
  
  /**
   * 设置比例尺编辑功能
   */
  function setupScaleBarEdit() {
    if (!S.scaleBar) return;
    
    const input = S.scaleBar.querySelector('.scale-input');
    const applyBtn = S.scaleBar.querySelector('.scale-apply-btn');
    
    if (!applyBtn || !input) {
      console.warn('[FlowScale] 比例尺编辑元素未找到');
      return;
    }
    
    const applyScale = () => {
      const newValue = parseFloat(input.value);
      if (!isNaN(newValue) && newValue >= 0.1 && newValue <= 500) {
        const applied = setKmPerGrid(newValue);
        input.value = applied;
        showToast(`比例尺已更新：1格 = ${applied}km，请点击「地图整理」应用新比例`);
      } else {
        showToast('请输入0.1-500之间的数字');
      }
    };
    
    applyBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      ev.preventDefault();
      applyScale();
    });
    
    applyBtn.addEventListener('mousedown', (ev) => {
      ev.stopPropagation();
    });
    
    input.addEventListener('keydown', (ev) => {
      if (ev.key === 'Enter') {
        ev.preventDefault();
        applyScale();
      }
      ev.stopPropagation();
    });
    
    input.addEventListener('click', (ev) => ev.stopPropagation());
    input.addEventListener('mousedown', (ev) => ev.stopPropagation());
  }
  
  /**
   * 更新比例尺显示
   */
  function updateScaleBar() {
    if (!S.scaleBar) return;
    
    const gridSize = window.MapData?.gridSettings?.size || 48;
    const KM_PER_GRID = getKmPerGrid();
    const vp = S.vp;
    
    const pixelLength = gridSize * vp.z;
    let displayKm = KM_PER_GRID;
    let displayLength = pixelLength;
    
    if (pixelLength < 30) {
      const gridCount = Math.ceil(30 / (gridSize * vp.z));
      displayKm = KM_PER_GRID * gridCount;
      displayLength = gridSize * gridCount * vp.z;
    } else if (pixelLength > 120) {
      const fraction = 120 / pixelLength;
      displayKm = Math.max(1, Math.round(KM_PER_GRID * fraction));
      displayLength = (gridSize / KM_PER_GRID) * displayKm * vp.z;
    }
    
    const line = S.scaleBar.querySelector('.scale-bar-line');
    if (line) {
      line.style.width = displayLength + 'px';
    }
    
    const valueSpan = S.scaleBar.querySelector('.scale-value');
    if (valueSpan) {
      valueSpan.textContent = KM_PER_GRID;
    }
    
    const input = S.scaleBar.querySelector('.scale-input');
    if (input && document.activeElement !== input) {
      input.value = KM_PER_GRID;
    }
  }
  
  /**
   * 创建拖动距离显示层
   */
  function createDragDistanceOverlay() {
    if (S.dragDistanceOverlay) return;
    
    S.dragDistanceOverlay = document.createElement('div');
    S.dragDistanceOverlay.className = 'drag-distance-overlay';
    S.dragDistanceOverlay.style.display = 'none';
    
    if (S.ctr) {
      S.ctr.appendChild(S.dragDistanceOverlay);
    }
  }
  
  /**
   * 更新拖动时的距离显示
   */
  function updateDragDistanceDisplay(nodeId) {
    if (!S.dragDistanceOverlay) return;
    
    const mapData = S.getMapData();
    const draggedNode = mapData.nodes.find(n => n.id === nodeId);
    if (!draggedNode) {
      S.dragDistanceOverlay.style.display = 'none';
      return;
    }
    
    const relatedEdges = mapData.edges.filter(e => e.source === nodeId || e.target === nodeId);
    
    if (relatedEdges.length === 0) {
      S.dragDistanceOverlay.style.display = 'none';
      return;
    }
    
    S.dragDistanceOverlay.innerHTML = '';
    S.dragDistanceOverlay.style.display = 'block';
    
    const vp = S.vp;
    
    for (const edge of relatedEdges) {
      const otherNodeId = edge.source === nodeId ? edge.target : edge.source;
      const otherNode = mapData.nodes.find(n => n.id === otherNodeId);
      if (!otherNode) continue;
      
      const dx = draggedNode.x - otherNode.x;
      const dy = draggedNode.y - otherNode.y;
      const pixelDist = Math.sqrt(dx * dx + dy * dy);
      
      const kmDist = pixelsToKm(pixelDist);
      const roundedDist = Math.round(kmDist);
      
      const originalDist = edge.distance || 50;
      const distDiff = roundedDist - originalDist;
      const diffSign = distDiff >= 0 ? '+' : '';
      const diffClass = distDiff >= 0 ? 'increase' : 'decrease';
      
      const terrainKey = edge.terrain || 'trail';
      const travelTime = calculateTravelTime(roundedDist, terrainKey);
      
      const midX = (draggedNode.x + otherNode.x) / 2;
      const midY = (draggedNode.y + otherNode.y) / 2;
      const screenX = midX * vp.z + vp.x;
      const screenY = midY * vp.z + vp.y;
      
      const label = document.createElement('div');
      label.className = `drag-distance-label ${diffClass}`;
      label.innerHTML = `
        <div class="drag-dist-value">${roundedDist} km</div>
        <div class="drag-dist-diff">${diffSign}${distDiff}</div>
        <div class="drag-dist-time">⏱ ${travelTime.text}</div>
      `;
      label.style.left = screenX + 'px';
      label.style.top = screenY + 'px';
      
      S.dragDistanceOverlay.appendChild(label);
    }
  }
  
  /**
   * 隐藏拖动距离显示
   */
  function hideDragDistanceDisplay() {
    if (S.dragDistanceOverlay) {
      S.dragDistanceOverlay.style.display = 'none';
      S.dragDistanceOverlay.innerHTML = '';
    }
  }
  
  return {
    getKmPerGrid,
    setKmPerGrid,
    getTravelSpeed,
    setTravelSpeed,
    getTerrainSpeed,
    calculateTravelTime,
    pixelsToKm,
    refreshEdgePopupSpeed,
    createScaleBar,
    updateScaleBar,
    createDragDistanceOverlay,
    updateDragDistanceDisplay,
    hideDragDistanceDisplay
  };
})();

window.FlowScale = FlowScale;