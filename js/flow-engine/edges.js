/**
 * FlowEngine 边模块 - 边渲染、悬浮窗、高亮
 */

const FlowEdges = (() => {
  const S = window.FlowState;

  // 边悬浮窗拖拽状态
  let edgePopupDrag = null;

  /**
   * 计算边线的起点和终点（从节点边缘开始）
   */
  function getEdgeEndpoints(source, target) {
    const dx = target.x - source.x;
    const dy = target.y - source.y;
    const dist = Math.sqrt(dx * dx + dy * dy);

    if (dist < 1) {
      return { sx: source.x, sy: source.y, tx: target.x, ty: target.y };
    }

    const nx = dx / dist;
    const ny = dy / dist;

    // 使用实际图标尺寸(80px)的一半 + 边距，确保边不穿过图标
    const baseRadius = 45; // 80px/2 + 5px边距
    const scaleSource = window.AppConfig?.NODE_SIZE_SCALE?.[source.type] || 1.0;
    const scaleTarget = window.AppConfig?.NODE_SIZE_SCALE?.[target.type] || 1.0;
    const rSource = baseRadius * scaleSource;
    const rTarget = baseRadius * scaleTarget;

    return {
      sx: source.x + nx * rSource,
      sy: source.y + ny * rSource,
      tx: target.x - nx * rTarget,
      ty: target.y - ny * rTarget
    };
  }

  /**
   * 计算同一对节点之间边的偏移索引
   */
  function computeEdgeOffsets(edges, nodes) {
    const pairMap = new Map();

    for (const e of edges) {
      const pair = [e.source, e.target].sort().join('|');
      if (!pairMap.has(pair)) {
        pairMap.set(pair, []);
      }
      pairMap.get(pair).push(e);
    }

    const offsetMap = new Map();

    for (const [pair, edgeList] of pairMap) {
      const count = edgeList.length;
      edgeList.forEach((e, idx) => {
        const offset = count === 1 ? 0 : (idx - (count - 1) / 2);
        offsetMap.set(e.id, offset);
      });
    }

    return offsetMap;
  }

  /**
   * 计算节点的连接数
   */
  function computeNodeDegrees(edges) {
    const degrees = new Map();
    for (const e of edges) {
      degrees.set(e.source, (degrees.get(e.source) || 0) + 1);
      degrees.set(e.target, (degrees.get(e.target) || 0) + 1);
    }
    return degrees;
  }

  /**
   * 更新所有边
   */
  function updateEdges() {
    const mapData = S.getMapData();
    const playerMode = S.getPlayerMode();
    if (!S.svg) return;

    // 清空（保留defs）
    const defs = S.svg.querySelector('defs');
    const children = Array.from(S.svg.children);
    for (const child of children) {
      if (child.tagName.toLowerCase() !== 'defs') {
        S.svg.removeChild(child);
      }
    }
    S.edgeEls.clear();

    // 清空边标签HTML层
    if (S.edgeLabelLayer) {
      S.edgeLabelLayer.innerHTML = '';
    }

    const edgeOffsets = computeEdgeOffsets(mapData.edges, mapData.nodes);
    const nodeDegrees = computeNodeDegrees(mapData.edges);

    const labelPositions = [];
    const OFFSET_SPACING = 18; // 增大多边间距，避免道路重叠

    for (const e of mapData.edges) {
      const s = mapData.nodes.find(x => x.id === e.source);
      const t = mapData.nodes.find(x => x.id === e.target);
      if (!s || !t) continue;

      // 迷雾战争
      if ((playerMode || S.plModeEnabled) && (!s.discovered || !t.discovered)) continue;

      const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');

      const offsetIndex = edgeOffsets.get(e.id) || 0;

      const ep = getEdgeEndpoints(s, t);
      let sx = ep.sx + S.SVG_OFFSET;
      let sy = ep.sy + S.SVG_OFFSET;
      let tx = ep.tx + S.SVG_OFFSET;
      let ty = ep.ty + S.SVG_OFFSET;

      const dx = tx - sx;
      const dy = ty - sy;
      const dist = Math.sqrt(dx * dx + dy * dy);

      const perpX = -dy / dist;
      const perpY = dx / dist;
      const offsetAmount = offsetIndex * OFFSET_SPACING;

      sx += perpX * offsetAmount;
      sy += perpY * offsetAmount;
      tx += perpX * offsetAmount;
      ty += perpY * offsetAmount;

      const sourceDegree = nodeDegrees.get(e.source) || 1;
      const targetDegree = nodeDegrees.get(e.target) || 1;
      const avgDegree = (sourceDegree + targetDegree) / 2;

      const curveFactor = Math.min(0.6, 0.25 + avgDegree * 0.04); // 增加曲线弧度
      const c = Math.min(dist * curveFactor, 80);

      let cx1, cy1, cx2, cy2;

      const bendDirection = offsetIndex !== 0 ? Math.sign(offsetIndex) :
        (Math.abs(dx) > Math.abs(dy) ? 1 : -1);
      const bendAmount = c * (1 + Math.abs(offsetIndex) * 0.3);

      if (Math.abs(dx) > Math.abs(dy)) {
        cx1 = sx + bendAmount;
        cy1 = sy + bendDirection * bendAmount * 0.3;
        cx2 = tx - bendAmount;
        cy2 = ty + bendDirection * bendAmount * 0.3;
      } else {
        cx1 = sx + bendDirection * bendAmount * 0.3;
        cy1 = sy + (dy > 0 ? bendAmount : -bendAmount);
        cx2 = tx + bendDirection * bendAmount * 0.3;
        cy2 = ty - (dy > 0 ? bendAmount : -bendAmount);
      }

      const pth = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      const terrainType = e.terrain || 'trail';
      pth.setAttribute('class', `flow-edge terrain-${terrainType}`);
      pth.setAttribute('d', `M ${sx} ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${tx} ${ty}`);

      pth.setAttribute('data-edge-id', e.id);
      pth.setAttribute('data-source', e.source);
      pth.setAttribute('data-target', e.target);
      pth.setAttribute('data-label', e.label || '');
      pth.setAttribute('data-distance', e.distance || '');
      pth.setAttribute('data-terrain', terrainType);

      pth.style.pointerEvents = 'stroke';
      pth.style.cursor = 'pointer';

      // 点击区域
      const hitArea = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      hitArea.setAttribute('d', `M ${sx} ${sy} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${tx} ${ty}`);
      hitArea.setAttribute('fill', 'none');
      hitArea.setAttribute('stroke', 'transparent');
      hitArea.setAttribute('stroke-width', '15');
      hitArea.style.pointerEvents = 'stroke';
      hitArea.style.cursor = 'pointer';

      hitArea.addEventListener('click', (ev) => {
        ev.stopPropagation();
        ev.preventDefault();
        showEdgePopup(e, ev.clientX, ev.clientY);
      });

      hitArea.addEventListener('mouseenter', () => pth.classList.add('hovered'));
      hitArea.addEventListener('mouseleave', () => pth.classList.remove('hovered'));

      g.appendChild(pth);
      g.appendChild(hitArea);

      // 标签
      const edgeDistance = e.distance || 10;
      const MIN_LABEL_DISTANCE = 5;
      const shouldShowLabel = e.label && dist > 0 && (edgeDistance >= MIN_LABEL_DISTANCE || S.vp.z >= 0.8);

      if (shouldShowLabel) {
        const t_param = 0.5;
        const mt = 1 - t_param;
        let labelX = mt * mt * mt * sx + 3 * mt * mt * t_param * cx1 + 3 * mt * t_param * t_param * cx2 + t_param * t_param * t_param * tx;
        let labelY = mt * mt * mt * sy + 3 * mt * mt * t_param * cy1 + 3 * mt * t_param * t_param * cy2 + t_param * t_param * t_param * ty;

        const MIN_LABEL_SPACING = 50 / S.vp.z;

        for (const pos of labelPositions) {
          const distToExisting = Math.sqrt(Math.pow(labelX - pos.x, 2) + Math.pow(labelY - pos.y, 2));
          if (distToExisting < MIN_LABEL_SPACING && dist > 0) {
            const t_new = Math.max(0.1, Math.min(0.9, 0.5 + 20 / dist * 0.3));
            const mt_new = 1 - t_new;
            labelX = mt_new * mt_new * mt_new * sx + 3 * mt_new * mt_new * t_new * cx1 + 3 * mt_new * t_new * t_new * cx2 + t_new * t_new * t_new * tx;
            labelY = mt_new * mt_new * mt_new * sy + 3 * mt_new * mt_new * t_new * cy1 + 3 * mt_new * t_new * t_new * cy2 + t_new * t_new * t_new * ty;
          }
        }

        if (isFinite(labelX) && isFinite(labelY)) {
          labelPositions.push({ x: labelX, y: labelY });

          if (S.edgeLabelLayer) {
            const realX = labelX - S.SVG_OFFSET;
            const realY = labelY - S.SVG_OFFSET;

            const labelDiv = document.createElement('div');
            labelDiv.className = 'flow-edge-label-html';
            labelDiv.style.cssText = `
              position: absolute;
              left: ${realX}px;
              top: ${realY}px;
              transform: translate(-50%, -50%);
              background: #f5e6c8;
              border: 1px solid #c4b5a0;
              border-radius: 3px;
              padding: 2px 8px;
              font-size: 11px;
              font-style: italic;
              color: #5d4e37;
              cursor: pointer;
              pointer-events: auto;
              white-space: nowrap;
              opacity: var(--road-label-opacity, 1);
              transition: all 0.15s ease;
              z-index: 10;
            `;
            labelDiv.textContent = e.label;
            labelDiv.dataset.edgeId = e.id;

            labelDiv.addEventListener('click', (ev) => {
              ev.stopPropagation();
              ev.preventDefault();
              showEdgePopup(e, ev.clientX, ev.clientY);
            });

            labelDiv.addEventListener('mouseenter', () => {
              labelDiv.style.background = '#e6ddd3';
              labelDiv.style.color = '#3d2a1a';
              labelDiv.style.transform = 'translate(-50%, -50%) scale(1.05)';
              pth.classList.add('hovered');
            });
            labelDiv.addEventListener('mouseleave', () => {
              labelDiv.style.background = '#f5e6c8';
              labelDiv.style.color = '#5d4e37';
              labelDiv.style.transform = 'translate(-50%, -50%)';
              pth.classList.remove('hovered');
            });

            S.edgeLabelLayer.appendChild(labelDiv);
          }
        }
      }

      S.svg.appendChild(g);
      S.edgeEls.set(e.id, g);
    }
  }

  /**
   * 高亮指定节点的边
   */
  function highlightEdgesForNode(nodeId) {
    const mapData = S.getMapData();
    S.highlightedNodeId = nodeId;

    for (const [eid, g] of S.edgeEls) {
      const path = g.querySelector('path');
      if (path) path.classList.remove('highlighted');
    }

    for (const e of mapData.edges) {
      if (e.source === nodeId || e.target === nodeId) {
        const g = S.edgeEls.get(e.id);
        if (g) {
          const path = g.querySelector('path');
          if (path) path.classList.add('highlighted');
        }
      }
    }
  }

  /**
   * 清除边高亮
   */
  function clearEdgeHighlight() {
    S.highlightedNodeId = null;
    for (const [eid, g] of S.edgeEls) {
      const path = g.querySelector('path');
      if (path) path.classList.remove('highlighted');
    }
  }

  /**
   * 切换边高亮
   */
  function toggleEdgeHighlight(nodeId) {
    if (S.highlightedNodeId === nodeId) {
      clearEdgeHighlight();
    } else {
      highlightEdgesForNode(nodeId);
    }
  }

  /**
   * 更新拖动节点后的边距离
   */
  function updateEdgeDistancesForNode(nodeId) {
    const mapData = S.getMapData();
    const node = mapData.nodes.find(n => n.id === nodeId);
    if (!node) return;

    const relatedEdges = mapData.edges.filter(e => e.source === nodeId || e.target === nodeId);

    for (const edge of relatedEdges) {
      const otherNodeId = edge.source === nodeId ? edge.target : edge.source;
      const otherNode = mapData.nodes.find(n => n.id === otherNodeId);
      if (!otherNode) continue;

      const dx = node.x - otherNode.x;
      const dy = node.y - otherNode.y;
      const pixelDist = Math.sqrt(dx * dx + dy * dy);

      const newDistance = Math.round(window.FlowScale.pixelsToKm(pixelDist));
      edge.distance = Math.max(1, newDistance);
    }

    updateEdges();
  }

  // ========== 边悬浮窗 ==========

  function showEdgePopup(edge, clientX, clientY) {
    const mapData = S.getMapData();

    if (S.edgePopup) {
      S.edgePopup.remove();
      S.edgePopup = null;
    }

    const sourceNode = mapData.nodes.find(n => n.id === edge.source);
    const targetNode = mapData.nodes.find(n => n.id === edge.target);

    if (!sourceNode || !targetNode) return;

    S.currentEdgeData = edge;

    const dx = targetNode.x - sourceNode.x;
    const dy = targetNode.y - sourceNode.y;
    const pixelDist = Math.sqrt(dx * dx + dy * dy);
    const realtimeDistance = Math.round(window.FlowScale.pixelsToKm(pixelDist));

    const terrainKey = edge.terrain || 'trail';
    const terrainInfo = S.TERRAIN_INFO[terrainKey] || S.TERRAIN_INFO.trail;
    const travelTime = window.FlowScale.calculateTravelTime(realtimeDistance, terrainKey);

    const roadName = edge.label || edge.name || '路径';

    S.edgePopup = document.createElement('div');
    S.edgePopup.className = 'edge-popup';
    S.edgePopup.innerHTML = `
      <div class="edge-popup-header" style="cursor: grab;">
        <span class="edge-popup-icon">${terrainInfo.icon}</span>
        <span class="edge-popup-title">${roadName}</span>
        <button class="edge-popup-close" title="关闭 (Esc)">×</button>
      </div>
      <div class="edge-popup-route">
        <span class="edge-popup-node">${sourceNode.name || sourceNode.id}</span>
        <span class="edge-popup-arrow">→</span>
        <span class="edge-popup-node">${targetNode.name || targetNode.id}</span>
      </div>
      <div class="edge-popup-info">
        <div class="edge-popup-row">
          <span class="edge-popup-label">📏 距离</span>
          <span class="edge-popup-value edge-popup-distance">${realtimeDistance} km</span>
        </div>
        <div class="edge-popup-row">
          <span class="edge-popup-label">🗺️ 地形</span>
          <span class="edge-popup-value">${terrainInfo.name} - ${terrainInfo.desc}</span>
        </div>
        <div class="edge-popup-row">
          <span class="edge-popup-label">⏱️ 行程</span>
          <span class="edge-popup-value edge-popup-time">${travelTime.text}</span>
        </div>
        <div class="edge-popup-speed-hint">行进速度：${travelTime.speed} km/天</div>
      </div>
    `;

    document.body.appendChild(S.edgePopup);

    const popupRect = S.edgePopup.getBoundingClientRect();
    let left = clientX + 15;
    let top = clientY + 15;

    if (left + popupRect.width > window.innerWidth - 20) {
      left = clientX - popupRect.width - 15;
    }
    if (top + popupRect.height > window.innerHeight - 20) {
      top = clientY - popupRect.height - 15;
    }

    S.edgePopup.style.left = left + 'px';
    S.edgePopup.style.top = top + 'px';

    S.currentEdgeId = edge.id;

    // 关闭按钮
    const closeBtn = S.edgePopup.querySelector('.edge-popup-close');
    if (closeBtn) {
      closeBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        hideEdgePopup();
      });
    }

    // 拖拽功能
    const header = S.edgePopup.querySelector('.edge-popup-header');
    if (header) {
      header.addEventListener('pointerdown', (ev) => {
        if (ev.target.closest('.edge-popup-close')) return;
        ev.preventDefault();
        ev.stopPropagation();

        const rect = S.edgePopup.getBoundingClientRect();
        edgePopupDrag = {
          startX: ev.clientX,
          startY: ev.clientY,
          startLeft: rect.left,
          startTop: rect.top
        };

        header.style.cursor = 'grabbing';
        header.setPointerCapture(ev.pointerId);
      });

      header.addEventListener('pointermove', (ev) => {
        if (!edgePopupDrag) return;

        const dx = ev.clientX - edgePopupDrag.startX;
        const dy = ev.clientY - edgePopupDrag.startY;

        S.edgePopup.style.left = (edgePopupDrag.startLeft + dx) + 'px';
        S.edgePopup.style.top = (edgePopupDrag.startTop + dy) + 'px';
      });

      header.addEventListener('pointerup', () => {
        if (edgePopupDrag) {
          header.style.cursor = 'grab';
          edgePopupDrag = null;
        }
      });

      header.addEventListener('pointercancel', () => {
        if (edgePopupDrag) {
          header.style.cursor = 'grab';
          edgePopupDrag = null;
        }
      });
    }

    S.edgePopup.addEventListener('click', (ev) => ev.stopPropagation());

    // ESC关闭
    const escHandler = (ev) => {
      if (ev.key === 'Escape' && S.edgePopup) {
        hideEdgePopup();
        document.removeEventListener('keydown', escHandler);
      }
    };
    document.addEventListener('keydown', escHandler);
  }

  function hideEdgePopup() {
    if (S.edgePopup) {
      S.edgePopup.remove();
      S.edgePopup = null;
      S.currentEdgeId = null;
      S.currentEdgeData = null;
    }
  }

  function updateEdgePopupRealtime(draggedNodeId) {
    if (!S.edgePopup || !S.currentEdgeData) return;

    if (S.currentEdgeData.source !== draggedNodeId && S.currentEdgeData.target !== draggedNodeId) {
      return;
    }

    const mapData = S.getMapData();
    const sourceNode = mapData.nodes.find(n => n.id === S.currentEdgeData.source);
    const targetNode = mapData.nodes.find(n => n.id === S.currentEdgeData.target);

    if (!sourceNode || !targetNode) return;

    const dx = targetNode.x - sourceNode.x;
    const dy = targetNode.y - sourceNode.y;
    const pixelDist = Math.sqrt(dx * dx + dy * dy);
    const realtimeDistance = Math.round(window.FlowScale.pixelsToKm(pixelDist));

    const terrainKey = S.currentEdgeData.terrain || 'trail';
    const travelTime = window.FlowScale.calculateTravelTime(realtimeDistance, terrainKey);

    const distanceEl = S.edgePopup.querySelector('.edge-popup-distance');
    if (distanceEl) {
      distanceEl.textContent = `${realtimeDistance} km`;
      distanceEl.classList.add('updating');
      setTimeout(() => distanceEl.classList.remove('updating'), 200);
    }

    const timeEl = S.edgePopup.querySelector('.edge-popup-time');
    if (timeEl) {
      timeEl.textContent = travelTime.text;
      timeEl.classList.add('updating');
      setTimeout(() => timeEl.classList.remove('updating'), 200);
    }
  }

  return {
    getEdgeEndpoints,
    computeEdgeOffsets,
    computeNodeDegrees,
    updateEdges,
    highlightEdgesForNode,
    clearEdgeHighlight,
    toggleEdgeHighlight,
    updateEdgeDistancesForNode,
    showEdgePopup,
    hideEdgePopup,
    updateEdgePopupRealtime
  };
})();

window.FlowEdges = FlowEdges;