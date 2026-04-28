/**
 * FlowEngine 小地图模块 - 小地图渲染
 */

const FlowMinimap = (() => {
  const S = window.FlowState;
  
  /**
   * 更新小地图
   */
  function update() {
    const mapData = S.getMapData();
    if (!S.mmCanvas || !mapData.nodes.length) return;
    
    const ctx = S.mmCanvas.getContext('2d');
    const w = S.mmCanvas.width, h = S.mmCanvas.height;
    ctx.clearRect(0, 0, w, h);
    
    // 迷雾战争：PL模式下只考虑已发现节点
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const n of mapData.nodes) {
      if (S.plModeEnabled && !n.discovered) continue;
      x0 = Math.min(x0, n.x);
      x1 = Math.max(x1, n.x);
      y0 = Math.min(y0, n.y);
      y1 = Math.max(y1, n.y);
    }
    
    if (!Number.isFinite(x0)) return;
    
    const p = 40;
    const ww = x1 - x0 + p * 2;
    const hh = y1 - y0 + p * 2;
    const sc = Math.min(w / ww, h / hh) * 0.9;
    const ox = (w - ww * sc) / 2 - x0 * sc + p * sc;
    const oy = (h - hh * sc) / 2 - y0 * sc + p * sc;
    
    // 绘制边
    ctx.strokeStyle = '#8b7355';
    ctx.lineWidth = 1;
    for (const e of mapData.edges) {
      const s = mapData.nodes.find(n => n.id === e.source);
      const t = mapData.nodes.find(n => n.id === e.target);
      if (!s || !t) continue;
      
      // 迷雾战争：只绘制两端都已发现的边
      if (S.plModeEnabled && (!s.discovered || !t.discovered)) continue;
      
      ctx.beginPath();
      ctx.moveTo(s.x * sc + ox, s.y * sc + oy);
      ctx.lineTo(t.x * sc + ox, t.y * sc + oy);
      ctx.stroke();
    }
    
    // 绘制节点
    for (const n of mapData.nodes) {
      if (S.plModeEnabled && !n.discovered) continue;
      
      ctx.fillStyle = n.discovered ? '#8b4513' : '#a0a0a0';
      ctx.beginPath();
      ctx.arc(n.x * sc + ox, n.y * sc + oy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // 绘制视口框
    if (S.ctr) {
      const r = S.ctr.getBoundingClientRect();
      const vx = (-S.vp.x / S.vp.z) * sc + ox;
      const vy = (-S.vp.y / S.vp.z) * sc + oy;
      const vw = (r.width / S.vp.z) * sc;
      const vh = (r.height / S.vp.z) * sc;
      
      ctx.strokeStyle = '#8b4513';
      ctx.lineWidth = 2;
      ctx.strokeRect(vx, vy, vw, vh);
    }
  }
  
  return {
    update
  };
})();

window.FlowMinimap = FlowMinimap;