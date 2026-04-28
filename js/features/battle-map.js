/**
 * DND 图谱地图 - 战斗地图模块（优化版网格地图）
 * 带入口标记、图标显示和更好的视觉效果
 */

const BattleMap = (() => {
  const { $, clampNum, showToast } = window.AppUtils;
  
  const el = { 
    c: null, 
    hudZoom: null, 
    hudPos: null, 
    hudShift: null, 
    mask: null, 
    winTitle: null, 
    winBody: null, 
    winClose: null 
  };
  
  let data = null;
  let camera = { xPx: 0, yPx: 0, zoom: 1 };
  let dragState = null;
  let selectedEnt = null;
  
  // 实体类型配置（带图标和颜色）- 更美观的配色
  const ENT_TYPES = {
    entrance: { icon: '🚪', label: '入口', color: '#10b981', bgColor: 'rgba(16,185,129,0.35)', gradient: ['#10b981', '#059669'] },
    exit: { icon: '🚪', label: '出口', color: '#f43f5e', bgColor: 'rgba(244,63,94,0.35)', gradient: ['#f43f5e', '#e11d48'] },
    npc: { icon: '👤', label: 'NPC', color: '#3b82f6', bgColor: 'rgba(59,130,246,0.35)', gradient: ['#3b82f6', '#2563eb'] },
    enemy: { icon: '👹', label: '敌人', color: '#ef4444', bgColor: 'rgba(239,68,68,0.4)', gradient: ['#ef4444', '#dc2626'] },
    player: { icon: '⭐', label: '玩家', color: '#f59e0b', bgColor: 'rgba(245,158,11,0.4)', gradient: ['#fbbf24', '#f59e0b'] },
    item: { icon: '📦', label: '物品', color: '#8b5cf6', bgColor: 'rgba(139,92,246,0.3)', gradient: ['#a78bfa', '#8b5cf6'] },
    treasure: { icon: '💎', label: '宝藏', color: '#ec4899', bgColor: 'rgba(236,72,153,0.35)', gradient: ['#f472b6', '#ec4899'] },
    trap: { icon: '⚠️', label: '陷阱', color: '#f97316', bgColor: 'rgba(249,115,22,0.35)', gradient: ['#fb923c', '#f97316'] },
    poi: { icon: '📍', label: '兴趣点', color: '#06b6d4', bgColor: 'rgba(6,182,212,0.3)', gradient: ['#22d3ee', '#06b6d4'] },
    furniture: { icon: '🪑', label: '家具', color: '#78716c', bgColor: 'rgba(120,113,108,0.4)', gradient: ['#a8a29e', '#78716c'] },
    wall: { icon: '🧱', label: '墙壁', color: '#57534e', bgColor: 'rgba(87,83,78,0.6)', gradient: ['#78716c', '#57534e'] }
  };
  
  const DPR = () => Math.max(1, Math.min(3, window.devicePixelRatio || 1));
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const snap = (v, step) => Math.round(v/step)*step;
  
  function ensureDefaultBattleMap(n) {
    if (n.battleMap && typeof n.battleMap === 'object' && n.battleMap.gridPx) return;
    n.battleMap = {
      cellMeters: 1.5,
      gridPx: 48,
      subdiv: 2,
      worldMeters: 18,
      nodes: [],
      ents: [
        // 默认添加入口
        { id: 'entrance_1', kind: 'entrance', name: '入口', xM: 1, yM: 9, wM: 1, hM: 1, drag: true, click: true }
      ],
      paths: [] // 道路连接 [{from: 'id1', to: 'id2'}]
    };
  }
  
  // 绘制实体之间的道路
  function drawPaths(ctx) {
    if (!data || !data.paths || !data.ents) return;
    
    // 自动生成从入口到其他实体的道路
    const entrance = data.ents.find(e => e.kind === 'entrance');
    if (!entrance) return;
    
    // 找到所有非墙壁、非家具的重要实体
    const importantEnts = data.ents.filter(e =>
      e.id !== entrance.id &&
      !['wall', 'furniture'].includes(e.kind)
    );
    
    for (const target of importantEnts) {
      drawPath(ctx, entrance, target);
    }
    
    // 绘制自定义路径
    for (const path of (data.paths || [])) {
      const from = data.ents.find(e => e.id === path.from);
      const to = data.ents.find(e => e.id === path.to);
      if (from && to) {
        drawPath(ctx, from, to, true);
      }
    }
  }
  
  // 绘制单条道路
  function drawPath(ctx, from, to, isCustom = false) {
    const fromX = from.xM * data.gridPx;
    const fromY = from.yM * data.gridPx;
    const toX = to.xM * data.gridPx;
    const toY = to.yM * data.gridPx;
    
    const screenFrom = worldToScreen(fromX, fromY);
    const screenTo = worldToScreen(toX, toY);
    
    // 绘制虚线道路
    ctx.save();
    ctx.setLineDash([6, 4]);
    ctx.lineDashOffset = 0;
    
    // 道路阴影
    ctx.strokeStyle = 'rgba(74,55,40,0.15)';
    ctx.lineWidth = 6 * camera.zoom;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(screenFrom.x, screenFrom.y);
    
    // 贝塞尔曲线使道路更自然
    const midX = (screenFrom.x + screenTo.x) / 2;
    const midY = (screenFrom.y + screenTo.y) / 2;
    const dx = screenTo.x - screenFrom.x;
    const dy = screenTo.y - screenFrom.y;
    const offset = Math.min(30, Math.sqrt(dx*dx + dy*dy) * 0.2);
    
    ctx.quadraticCurveTo(
      midX + (Math.random() - 0.5) * offset,
      midY + (Math.random() - 0.5) * offset,
      screenTo.x, screenTo.y
    );
    ctx.stroke();
    
    // 道路主体
    ctx.strokeStyle = isCustom ? 'rgba(139,90,43,0.5)' : 'rgba(101,67,33,0.3)';
    ctx.lineWidth = 3 * camera.zoom;
    ctx.beginPath();
    ctx.moveTo(screenFrom.x, screenFrom.y);
    ctx.lineTo(screenTo.x, screenTo.y);
    ctx.stroke();
    
    ctx.restore();
  }
  
  function worldSizePx() { 
    if (!data) return { w: 0, h: 0 }; 
    const px = data.worldMeters * data.gridPx; 
    return { w: px, h: px }; 
  }
  
  function worldToScreen(wx, wy) { 
    return { 
      x: (wx - camera.xPx) * camera.zoom, 
      y: (wy - camera.yPx) * camera.zoom 
    }; 
  }
  
  function screenToWorld(sx, sy) { 
    return { 
      x: sx / camera.zoom + camera.xPx, 
      y: sy / camera.zoom + camera.yPx 
    }; 
  }
  
  function resize() {
    const dpr = DPR();
    const r = el.c.getBoundingClientRect();
    const w = Math.max(1, Math.round(r.width * dpr));
    const h = Math.max(1, Math.round(r.height * dpr));
    if (el.c.width !== w || el.c.height !== h) { 
      el.c.width = w; 
      el.c.height = h; 
    }
  }
  
  function clampCamera() {
    const dpr = DPR();
    const viewW = (el.c.width / dpr) / camera.zoom;
    const viewH = (el.c.height / dpr) / camera.zoom;
    const W = worldSizePx();
    camera.xPx = clamp(camera.xPx, 0, Math.max(0, W.w - viewW)); 
    camera.yPx = clamp(camera.yPx, 0, Math.max(0, W.h - viewH));
  }
  
  function canvasPos(ev) { 
    const r = el.c.getBoundingClientRect();
    return { sx: (ev.clientX - r.left), sy: (ev.clientY - r.top) }; 
  }
  
  function entRectPx(e) { 
    const x = e.xM * data.gridPx;
    const y = e.yM * data.gridPx;
    const w = e.wM * data.gridPx;
    const h = e.hM * data.gridPx; 
    return { x, y, w, h, x0: x-w/2, y0: y-h/2 }; 
  }
  
  function hit(wx, wy) { 
    for (let i=data.ents.length-1; i>=0; i--) { 
      const e = data.ents[i];
      const r = entRectPx(e); 
      if (wx>=r.x0 && wx<=r.x0+r.w && wy>=r.y0 && wy<=r.y0+r.h) return e; 
    } 
    return null; 
  }
  
  function openPopup(ent) {
    const typeConfig = ENT_TYPES[ent.kind] || ENT_TYPES.poi;
    const n = (data.nodes || []).find(x => x.id === ent.nodeId);
    const displayName = ent.name || n?.name || "对象";
    
    el.winTitle.innerHTML = `<span style="margin-right:6px;">${typeConfig.icon}</span>${displayName}`;
    
    const lines = []; 
    lines.push(`类型：${typeConfig.label}`);
    if (n?.name && n.name !== displayName) lines.push(`关联：${n.name}`); 
    lines.push('');
    lines.push(String(n?.desc || ent.desc || "（点击编辑添加描述）")); 
    
    el.winBody.textContent = lines.join("\n"); 
    el.mask.classList.remove('hidden');
    selectedEnt = ent;
  }
  
  function closePopup() { 
    el.mask.classList.add('hidden');
    selectedEnt = null;
  }
  
  function draw() {
    if (!data || !el.c) return;
    resize();
    clampCamera();
    
    const dpr = DPR();
    const ctx = el.c.getContext('2d', { alpha:false });
    ctx.setTransform(dpr,0,0,dpr,0,0);
    
    const cw = el.c.width / dpr;
    const ch = el.c.height / dpr;
    
    // 背景 - 羊皮纸风格
    const bgGrad = ctx.createLinearGradient(0, 0, cw, ch);
    bgGrad.addColorStop(0, '#f5e6d3');
    bgGrad.addColorStop(0.3, '#e8d4bc');
    bgGrad.addColorStop(0.7, '#dcc9a9');
    bgGrad.addColorStop(1, '#d4bc98');
    ctx.fillStyle = bgGrad;
    ctx.fillRect(0,0,cw,ch);
    
    // 添加羊皮纸纹理效果
    ctx.fillStyle = 'rgba(139,90,43,0.04)';
    for (let i = 0; i < 80; i++) {
      const x = Math.random() * cw;
      const y = Math.random() * ch;
      const r = Math.random() * 4 + 1;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    
    // 添加污渍效果
    ctx.fillStyle = 'rgba(101,67,33,0.03)';
    for (let i = 0; i < 15; i++) {
      const x = Math.random() * cw;
      const y = Math.random() * ch;
      const r = Math.random() * 30 + 10;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    
    const minor = Math.max(6, data.gridPx / Math.max(1, data.subdiv || 1));
    const major = data.gridPx;
    const viewW = cw / camera.zoom;
    const viewH = ch / camera.zoom;
    const x0m = Math.floor(camera.xPx / minor) * minor;
    const y0m = Math.floor(camera.yPx / minor) * minor;
    const x1m = Math.ceil((camera.xPx + viewW) / minor) * minor;
    const y1m = Math.ceil((camera.yPx + viewH) / minor) * minor;
    
    // 绘制小网格 - 深棕色
    ctx.lineWidth = 0.5;
    ctx.strokeStyle = 'rgba(101,67,33,0.2)';
    for (let x=x0m; x<=x1m; x+=minor) {
      const a=worldToScreen(x,0);
      const b=worldToScreen(x, worldSizePx().h);
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    for (let y=y0m; y<=y1m; y+=minor) {
      const a=worldToScreen(0,y);
      const b=worldToScreen(worldSizePx().w, y);
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    
    // 绘制大网格 - 更深的棕色
    const X0 = Math.floor(camera.xPx / major) * major;
    const Y0 = Math.floor(camera.yPx / major) * major;
    const X1 = Math.ceil((camera.xPx + viewW) / major) * major;
    const Y1 = Math.ceil((camera.yPx + viewH) / major) * major;
    
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = 'rgba(74,55,40,0.35)';
    for (let x=X0; x<=X1; x+=major) {
      const a=worldToScreen(x,0);
      const b=worldToScreen(x, worldSizePx().h);
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    for (let y=Y0; y<=Y1; y+=major) {
      const a=worldToScreen(0,y);
      const b=worldToScreen(worldSizePx().w, y);
      ctx.beginPath();
      ctx.moveTo(a.x,a.y);
      ctx.lineTo(b.x,b.y);
      ctx.stroke();
    }
    
    // 绘制实体之间的道路/连接线
    drawPaths(ctx);
    
    // 绘制地图边界 - 装饰性边框
    const bounds = worldToScreen(0, 0);
    const boundsSize = worldSizePx();
    const bw = boundsSize.w * camera.zoom;
    const bh = boundsSize.h * camera.zoom;
    
    // 外发光效果
    ctx.shadowColor = 'rgba(212,180,140,0.3)';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = 'rgba(184,149,108,0.6)';
    ctx.lineWidth = 2;
    ctx.strokeRect(bounds.x, bounds.y, bw, bh);
    ctx.shadowBlur = 0;
    
    // 角落装饰
    const cornerSize = 12 * camera.zoom;
    ctx.strokeStyle = 'rgba(212,180,140,0.8)';
    ctx.lineWidth = 2;
    [[bounds.x, bounds.y, 1, 1], [bounds.x + bw, bounds.y, -1, 1],
     [bounds.x, bounds.y + bh, 1, -1], [bounds.x + bw, bounds.y + bh, -1, -1]].forEach(([x, y, dx, dy]) => {
      ctx.beginPath();
      ctx.moveTo(x, y + cornerSize * dy);
      ctx.lineTo(x, y);
      ctx.lineTo(x + cornerSize * dx, y);
      ctx.stroke();
    });
    
    // 绘制实体
    for (const e of data.ents) {
      const r = entRectPx(e);
      const lt = worldToScreen(r.x0, r.y0);
      const rw = r.w * camera.zoom;
      const rh = r.h * camera.zoom;
      
      const typeConfig = ENT_TYPES[e.kind] || ENT_TYPES.poi;
      const isSelected = selectedEnt && selectedEnt.id === e.id;
      
      // 阴影
      ctx.shadowColor = 'rgba(0,0,0,0.4)';
      ctx.shadowBlur = 6;
      ctx.shadowOffsetX = 2;
      ctx.shadowOffsetY = 2;
      
      // 圆角矩形背景
      const radius = Math.min(8, rw * 0.15, rh * 0.15);
      ctx.beginPath();
      ctx.roundRect(lt.x, lt.y, rw, rh, radius);
      
      // 渐变填充
      const grad = ctx.createLinearGradient(lt.x, lt.y, lt.x, lt.y + rh);
      grad.addColorStop(0, typeConfig.gradient[0] + 'cc');
      grad.addColorStop(1, typeConfig.gradient[1] + 'cc');
      ctx.fillStyle = grad;
      ctx.fill();
      
      ctx.shadowBlur = 0;
      ctx.shadowOffsetX = 0;
      ctx.shadowOffsetY = 0;
      
      // 内部高光
      ctx.beginPath();
      ctx.roundRect(lt.x + 1, lt.y + 1, rw - 2, rh * 0.4, [radius, radius, 0, 0]);
      ctx.fillStyle = 'rgba(255,255,255,0.15)';
      ctx.fill();
      
      // 边框
      ctx.beginPath();
      ctx.roundRect(lt.x, lt.y, rw, rh, radius);
      if (isSelected) {
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#fbbf24';
        ctx.shadowBlur = 8;
      } else {
        ctx.strokeStyle = 'rgba(255,255,255,0.3)';
        ctx.lineWidth = 1;
      }
      ctx.stroke();
      ctx.shadowBlur = 0;
      
      // 图标 - 带阴影
      const iconSize = Math.max(16, Math.round(24 * camera.zoom));
      ctx.font = `${iconSize}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      
      // 图标阴影
      ctx.fillStyle = 'rgba(0,0,0,0.3)';
      ctx.fillText(typeConfig.icon, lt.x + rw/2 + 1, lt.y + rh/2 - (rh > 50 ? 10 : 0) + 1);
      
      // 图标
      ctx.fillStyle = 'white';
      ctx.fillText(typeConfig.icon, lt.x + rw/2, lt.y + rh/2 - (rh > 50 ? 10 : 0));
      
      // 名称（如果空间足够）
      if (rh > 45 && rw > 50) {
        ctx.fillStyle = 'rgba(255,255,255,0.95)';
        ctx.font = `700 ${Math.max(10, Math.round(12*camera.zoom))}px system-ui`;
        ctx.textBaseline = 'top';
        
        // 文字阴影
        ctx.shadowColor = 'rgba(0,0,0,0.5)';
        ctx.shadowBlur = 2;
        
        const labelName = e.name || typeConfig.label;
        const maxWidth = rw - 10;
        ctx.fillText(labelName.slice(0, 10), lt.x + rw/2, lt.y + rh/2 + 8, maxWidth);
        ctx.shadowBlur = 0;
      }
    }
    
    // HUD更新
    el.hudZoom.textContent = `${Math.round(camera.zoom * 100)}%`;
    el.hudPos.textContent = `${Math.round(camera.xPx)},${Math.round(camera.yPx)}`;
  }
  
  function mount() {
    el.c = $('bmCanvas'); 
    el.hudZoom = $('bmHudZoom'); 
    el.hudPos = $('bmHudPos'); 
    el.hudShift = $('bmHudShift');
    el.mask = $('bmMask'); 
    el.winTitle = $('bmWinTitle'); 
    el.winBody = $('bmWinBody'); 
    el.winClose = $('bmWinClose');
    
    if (!el.c) return;
    
    el.winClose?.addEventListener('click', closePopup); 
    el.mask?.addEventListener('click', (ev) => { 
      if (ev.target===el.mask) closePopup(); 
    });
    
    el.c.addEventListener('pointerdown', (ev) => {
      if (!data) return; 
      const { sx, sy } = canvasPos(ev); 
      const w = screenToWorld(sx, sy); 
      const e = hit(w.x, w.y);
      
      if (e && e.drag) { 
        dragState = { mode:'ent', id:e.id, sx, sy, wx0:w.x, wy0:w.y, ex0:e.xM, ey0:e.yM, moved:false }; 
        selectedEnt = e;
      } else { 
        dragState = { mode:'pan', sx, sy, camX:camera.xPx, camY:camera.yPx }; 
        el.c.classList.add('panning'); 
      }
      el.c.setPointerCapture(ev.pointerId); 
      draw();
    });
    
    el.c.addEventListener('pointermove', (ev) => {
      if (!dragState || !data) return; 
      const { sx, sy } = canvasPos(ev);
      
      if (dragState.mode==='pan') { 
        const dx = (sx - dragState.sx) / camera.zoom;
        const dy = (sy - dragState.sy) / camera.zoom; 
        camera.xPx = dragState.camX - dx; 
        camera.yPx = dragState.camY - dy; 
        clampCamera(); 
        draw(); 
        return; 
      }
      
      const e = data.ents.find(x => x.id===dragState.id); 
      if (!e) return;
      
      const w = screenToWorld(sx, sy); 
      let nx = dragState.ex0 + (w.x - dragState.wx0) / data.gridPx;
      let ny = dragState.ey0 + (w.y - dragState.wy0) / data.gridPx;
      
      if (Math.abs(nx-dragState.ex0)+Math.abs(ny-dragState.ey0) > 0.03) dragState.moved = true;
      
      if (!ev.shiftKey) { 
        const stepM = 1 / Math.max(1, data.subdiv || 1); 
        nx = snap(nx, stepM); 
        ny = snap(ny, stepM); 
      }
      
      el.hudShift.style.display = ev.shiftKey ? 'inline-flex' : 'none'; 
      e.xM = clamp(nx, 0.5, data.worldMeters - 0.5); 
      e.yM = clamp(ny, 0.5, data.worldMeters - 0.5); 
      draw();
    });
    
    function finish(ev) { 
      if (!dragState || !data) return; 
      const wasPan = dragState.mode==='pan';
      const wasClick = dragState.mode==='ent' && !dragState.moved; 
      el.c.classList.remove('panning'); 
      dragState = null; 
      draw(); 
      
      if (window.MapData?.saveImmediate) {
        window.MapData.saveImmediate();
      }
      
      if (!wasPan && wasClick) { 
        const { sx, sy } = canvasPos(ev); 
        const w = screenToWorld(sx, sy); 
        const e = hit(w.x, w.y); 
        if (e) openPopup(e); 
      } 
    }
    
    el.c.addEventListener('pointerup', finish); 
    el.c.addEventListener('pointercancel', () => { 
      el.c.classList.remove('panning'); 
      dragState=null; 
      draw(); 
    });
    
    el.c.addEventListener('wheel', (ev) => { 
      if (!data) return; 
      ev.preventDefault(); 
      const { sx, sy } = canvasPos(ev); 
      const before = screenToWorld(sx, sy); 
      const factor = ev.deltaY > 0 ? 0.9 : 1.1; 
      camera.zoom = clamp(camera.zoom * factor, 0.4, 3); 
      const after = screenToWorld(sx, sy); 
      camera.xPx += (before.x - after.x); 
      camera.yPx += (before.y - after.y); 
      clampCamera(); 
      draw(); 
      
      if (window.MapData?.saveImmediate) {
        window.MapData.saveImmediate();
      }
    }, { passive:false });
    
    // 双击添加实体
    el.c.addEventListener('dblclick', (ev) => {
      if (!data) return;
      const { sx, sy } = canvasPos(ev);
      const w = screenToWorld(sx, sy);
      const existingEnt = hit(w.x, w.y);
      
      if (existingEnt) {
        // 双击已有实体 - 打开编辑
        openEditDialog(existingEnt);
      } else {
        // 双击空白处 - 添加新实体
        const gridX = snap(w.x / data.gridPx, 0.5);
        const gridY = snap(w.y / data.gridPx, 0.5);
        if (gridX > 0 && gridX < data.worldMeters && gridY > 0 && gridY < data.worldMeters) {
          openAddDialog(gridX, gridY);
        }
      }
    });
    
    window.addEventListener('resize', () => draw());
  }
  
  // 添加实体对话框
  function openAddDialog(xM, yM) {
    const typeOptions = Object.entries(ENT_TYPES).map(([k, v]) => 
      `<option value="${k}">${v.icon} ${v.label}</option>`
    ).join('');
    
    const modal = document.createElement('div');
    modal.className = 'bm-modal';
    modal.innerHTML = `
      <div class="bm-modal-backdrop"></div>
      <div class="bm-modal-content">
        <div class="bm-modal-header">添加标记</div>
        <div class="bm-modal-body">
          <label>类型</label>
          <select id="bmEntType">${typeOptions}</select>
          <label>名称</label>
          <input type="text" id="bmEntName" placeholder="标记名称"/>
          <label>描述</label>
          <textarea id="bmEntDesc" placeholder="描述信息..."></textarea>
        </div>
        <div class="bm-modal-footer">
          <button class="bm-btn" id="bmModalCancel">取消</button>
          <button class="bm-btn bm-btn-primary" id="bmModalSave">添加</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    addModalStyles();
    
    const close = () => modal.remove();
    modal.querySelector('.bm-modal-backdrop').onclick = close;
    modal.querySelector('#bmModalCancel').onclick = close;
    modal.querySelector('#bmModalSave').onclick = () => {
      const kind = modal.querySelector('#bmEntType').value;
      const name = modal.querySelector('#bmEntName').value.trim() || ENT_TYPES[kind].label;
      const desc = modal.querySelector('#bmEntDesc').value.trim();
      
      const newEnt = {
        id: `ent_${Date.now()}`,
        kind,
        name,
        desc,
        xM,
        yM,
        wM: 1,
        hM: 1,
        drag: true,
        click: true
      };
      
      data.ents.push(newEnt);
      if (window.MapData?.saveImmediate) window.MapData.saveImmediate();
      draw();
      close();
      showToast('已添加标记', 'success');
    };
  }
  
  // 编辑实体对话框
  function openEditDialog(ent) {
    const typeOptions = Object.entries(ENT_TYPES).map(([k, v]) => 
      `<option value="${k}" ${ent.kind === k ? 'selected' : ''}>${v.icon} ${v.label}</option>`
    ).join('');
    
    const modal = document.createElement('div');
    modal.className = 'bm-modal';
    modal.innerHTML = `
      <div class="bm-modal-backdrop"></div>
      <div class="bm-modal-content">
        <div class="bm-modal-header">编辑标记</div>
        <div class="bm-modal-body">
          <label>类型</label>
          <select id="bmEntType">${typeOptions}</select>
          <label>名称</label>
          <input type="text" id="bmEntName" value="${ent.name || ''}"/>
          <label>描述</label>
          <textarea id="bmEntDesc">${ent.desc || ''}</textarea>
          <label>大小 (格)</label>
          <div style="display:flex;gap:8px;">
            <input type="number" id="bmEntW" value="${ent.wM || 1}" min="0.5" max="10" step="0.5" style="width:60px;"/>
            <span style="line-height:32px;">×</span>
            <input type="number" id="bmEntH" value="${ent.hM || 1}" min="0.5" max="10" step="0.5" style="width:60px;"/>
          </div>
        </div>
        <div class="bm-modal-footer">
          <button class="bm-btn bm-btn-danger" id="bmModalDelete">删除</button>
          <div style="flex:1;"></div>
          <button class="bm-btn" id="bmModalCancel">取消</button>
          <button class="bm-btn bm-btn-primary" id="bmModalSave">保存</button>
        </div>
      </div>
    `;
    document.body.appendChild(modal);
    addModalStyles();
    
    const close = () => modal.remove();
    modal.querySelector('.bm-modal-backdrop').onclick = close;
    modal.querySelector('#bmModalCancel').onclick = close;
    
    modal.querySelector('#bmModalDelete').onclick = () => {
      if (!confirm('删除这个标记？')) return;
      data.ents = data.ents.filter(e => e.id !== ent.id);
      if (window.MapData?.saveImmediate) window.MapData.saveImmediate();
      draw();
      closePopup();
      close();
      showToast('已删除', 'success');
    };
    
    modal.querySelector('#bmModalSave').onclick = () => {
      ent.kind = modal.querySelector('#bmEntType').value;
      ent.name = modal.querySelector('#bmEntName').value.trim();
      ent.desc = modal.querySelector('#bmEntDesc').value.trim();
      ent.wM = parseFloat(modal.querySelector('#bmEntW').value) || 1;
      ent.hM = parseFloat(modal.querySelector('#bmEntH').value) || 1;
      
      if (window.MapData?.saveImmediate) window.MapData.saveImmediate();
      draw();
      closePopup();
      close();
      showToast('已保存', 'success');
    };
  }
  
  // 模态框样式
  function addModalStyles() {
    if (document.getElementById('bm-modal-styles')) return;
    const style = document.createElement('style');
    style.id = 'bm-modal-styles';
    style.textContent = `
      .bm-modal { position:fixed; inset:0; z-index:3000; display:flex; align-items:center; justify-content:center; }
      .bm-modal-backdrop { position:absolute; inset:0; background:rgba(0,0,0,0.6); }
      .bm-modal-content { position:relative; width:90%; max-width:360px; background:#fffaf5; border:2px solid #8b7355; border-radius:12px; overflow:hidden; }
      .bm-modal-header { padding:12px 16px; background:#f5e6d3; border-bottom:1px solid #d4c4a8; font-weight:700; color:#3d2914; }
      .bm-modal-body { padding:16px; }
      .bm-modal-body label { display:block; font-size:12px; color:#6d5a45; margin:10px 0 4px; font-weight:600; }
      .bm-modal-body label:first-child { margin-top:0; }
      .bm-modal-body input, .bm-modal-body select, .bm-modal-body textarea { 
        width:100%; padding:8px 10px; border:1px solid #b8956c; border-radius:6px; font-size:13px; background:white;
      }
      .bm-modal-body textarea { min-height:60px; resize:vertical; }
      .bm-modal-footer { display:flex; gap:8px; padding:12px 16px; background:#f5e6d3; border-top:1px solid #d4c4a8; }
      .bm-btn { padding:8px 16px; border:1px solid #b8956c; border-radius:6px; background:#fffaf5; color:#4a3728; font-size:13px; cursor:pointer; }
      .bm-btn:hover { background:#f5e6d3; }
      .bm-btn-primary { background:#007bff; border-color:#007bff; color:white; }
      .bm-btn-primary:hover { background:#0069d9; }
      .bm-btn-danger { background:#dc3545; border-color:#dc3545; color:white; }
      .bm-btn-danger:hover { background:#c82333; }
    `;
    document.head.appendChild(style);
  }
  
  function load(nodeId) { 
    closePopup(); 
    selectedEnt = null;
    
    if (!nodeId) { 
      data = { cellMeters:1.5, gridPx:48, subdiv:2, worldMeters:18, nodes:[], ents:[] }; 
      camera = { xPx: 0, yPx: 0, zoom: 1 }; 
      draw(); 
      return; 
    } 
    
    const mapData = window.MapData?.mapData;
    if (!mapData) return;
    
    const n = mapData.nodes.find(x => x.id===nodeId); 
    if (!n) return; 
    
    ensureDefaultBattleMap(n); 
    data = n.battleMap; 
    camera = { xPx: 0, yPx: 0, zoom: 1 }; 
    draw(); 
  }
  
  function close() { 
    closePopup(); 
    data = null;
    selectedEnt = null;
  }
  
  return { 
    mount, 
    load, 
    close,
    ensureDefaultBattleMap,
    get data() { return data; }
  };
})();

window.BattleMap = BattleMap;