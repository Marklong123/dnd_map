/**
 * DND 图谱地图 - 角色模式UI模块
 * 处理KP/PL模式切换和KP控制台通信
 */

const UIRoleMode = (() => {
  const { $, showToast } = window.AppUtils;
  
  // 当前角色模式 ('kp' 或 'pl')
  let currentRole = 'kp';
  
  // KP控制台相关状态
  let kpConsoleChannel = null;
  let kpConsoleWindow = null;
  let heartbeatTimer = null;
  
  // ============================================
  // KP/PL 角色模式切换
  // ============================================
  
  // 设置角色模式
  function setRole(role) {
    if (role !== 'kp' && role !== 'pl') return;
    
    currentRole = role;
    
    // 更新body class
    if (role === 'pl') {
      document.body.classList.add('pl-mode');
    } else {
      document.body.classList.remove('pl-mode');
    }
    
    // 通知FlowEngine更新节点拖拽状态
    if (window.FlowEngine && typeof window.FlowEngine.setPLMode === 'function') {
      window.FlowEngine.setPLMode(role === 'pl');
    }
    
    // 迷雾战争：重新渲染地图以应用/移除迷雾
    if (window.FlowEngine && typeof window.FlowEngine.render === 'function') {
      window.FlowEngine.render();
      // 自动适应视图到已发现节点
      window.FlowEngine.fitView();
    }
    
    // 更新按钮状态
    const btnKP = $('btnRoleKP');
    const btnPL = $('btnRolePL');
    if (btnKP) btnKP.classList.toggle('active', role === 'kp');
    if (btnPL) btnPL.classList.toggle('active', role === 'pl');
    
    // 保存到localStorage
    try {
      localStorage.setItem('dnd_graphmap_role', role);
    } catch (e) {
      console.warn('无法保存角色设置到localStorage', e);
    }
    
    // 显示提示
    if (role === 'pl') {
      showToast("🎭 已切换到玩家模式 - 迷雾战争启用，只显示已发现区域", "info", 3000);
    } else {
      showToast("📋 已切换到主持人模式 - 完整地图已显示", "success", 2000);
    }
    
    // 关闭节点悬浮窗（因为可能选中了未发现的节点）
    if (window.UIHandlers?.nodeMiniState?.open) {
      window.UIHandlers.closeNodeMini();
    }
    
    console.log(`[UIRoleMode] 角色切换: ${role.toUpperCase()}`);
  }
  
  // 获取当前角色
  function getRole() {
    return currentRole;
  }
  
  // 检查是否是PL模式
  function isPLMode() {
    return currentRole === 'pl';
  }
  
  // 绑定角色切换事件
  function bindRoleSwitcher() {
    const btnKP = $('btnRoleKP');
    const btnPL = $('btnRolePL');
    
    btnKP?.addEventListener('click', (e) => {
      e.stopPropagation();
      setRole('kp');
    });
    
    btnPL?.addEventListener('click', (e) => {
      e.stopPropagation();
      setRole('pl');
    });
    
    // 初始化时恢复上次的角色设置
    try {
      const savedRole = localStorage.getItem('dnd_graphmap_role');
      if (savedRole === 'pl' || savedRole === 'kp') {
        // 静默设置，不显示toast
        currentRole = savedRole;
        if (savedRole === 'pl') {
          document.body.classList.add('pl-mode');
        }
        if (btnKP) btnKP.classList.toggle('active', savedRole === 'kp');
        if (btnPL) btnPL.classList.toggle('active', savedRole === 'pl');
        console.log(`[UIRoleMode] 恢复角色设置: ${savedRole.toUpperCase()}`);
      }
    } catch (e) {
      console.warn('无法从localStorage读取角色设置', e);
    }
  }
  
  // ============================================
  // KP控制台 BroadcastChannel 通信
  // ============================================
  
  // 初始化KP控制台通信
  function initKPConsoleChannel() {
    if (kpConsoleChannel) return; // 已初始化
    
    kpConsoleChannel = new BroadcastChannel('dnd_graphmap_sync');
    
    kpConsoleChannel.onmessage = (event) => {
      const msg = event.data;
      const { MapData, FlowEngine } = window;
      
      switch (msg.type) {
        case 'REQUEST_SYNC':
          // 控制台请求同步数据
          sendSyncData();
          break;
          
        case 'REVEAL_NODE':
          // 揭示单个节点
          if (msg.nodeId && MapData?.mapData?.nodes) {
            const node = MapData.mapData.nodes.find(n => n.id === msg.nodeId);
            if (node) {
              node.discovered = true;
              MapData.saveAll();
              FlowEngine?.render();
              // 通知控制台节点已更新
              kpConsoleChannel.postMessage({
                type: 'NODE_UPDATED',
                nodeId: msg.nodeId,
                discovered: true
              });
              // 重新同步完整数据
              sendSyncData();
            }
          }
          break;
          
        case 'HIDE_NODE':
          // 隐藏单个节点
          if (msg.nodeId && MapData?.mapData?.nodes) {
            const node = MapData.mapData.nodes.find(n => n.id === msg.nodeId);
            if (node) {
              node.discovered = false;
              MapData.saveAll();
              FlowEngine?.render();
              kpConsoleChannel.postMessage({
                type: 'NODE_UPDATED',
                nodeId: msg.nodeId,
                discovered: false
              });
              sendSyncData();
            }
          }
          break;
          
        case 'REVEAL_ALL':
          // 揭示所有节点
          if (MapData?.mapData?.nodes) {
            MapData.mapData.nodes.forEach(n => n.discovered = true);
            MapData.saveAll();
            FlowEngine?.render();
            sendSyncData();
            showToast("已揭示所有节点", "success");
          }
          break;
          
        case 'HIDE_ALL':
          // 隐藏所有节点（只保留起点）
          if (MapData?.mapData?.nodes) {
            MapData.mapData.nodes.forEach(n => {
              n.discovered = (n.id === 'start');
            });
            MapData.saveAll();
            FlowEngine?.render();
            sendSyncData();
            showToast("已隐藏所有节点（保留起点）", "success");
          }
          break;
          
        case 'REVEAL_ADJACENT':
          // 揭示相邻节点（从所有已发现节点）
          revealAdjacentFromConsole();
          break;
          
        case 'REVEAL_ADJACENT_FROM':
          // 从指定节点揭示相邻节点
          if (msg.nodeId) {
            revealAdjacentFromNode(msg.nodeId);
          }
          break;
          
        case 'FOCUS_NODE':
          // 聚焦到指定节点
          if (msg.nodeId && FlowEngine) {
            FlowEngine.centerToNode(msg.nodeId);
          }
          break;
          
        case 'CONSOLE_CLOSED':
          // 控制台关闭
          kpConsoleWindow = null;
          break;
      }
    };
    
    // 启动心跳
    startHeartbeat();
    
    console.log('[UIRoleMode] KP控制台通信通道已初始化');
  }
  
  // 发送同步数据到控制台
  function sendSyncData() {
    if (!kpConsoleChannel) return;
    
    const { MapData } = window;
    kpConsoleChannel.postMessage({
      type: 'SYNC_DATA',
      mapData: MapData?.mapData || { nodes: [], edges: [] }
    });
  }
  
  // 启动心跳
  function startHeartbeat() {
    if (heartbeatTimer) return;
    
    heartbeatTimer = setInterval(() => {
      if (kpConsoleChannel) {
        kpConsoleChannel.postMessage({ type: 'HEARTBEAT' });
      }
    }, 2000);
  }
  
  // 从控制台触发揭示相邻节点（从所有已发现节点）
  function revealAdjacentFromConsole() {
    const { MapData, FlowEngine } = window;
    if (!MapData?.mapData?.nodes || !MapData?.mapData?.edges) return;
    
    const discoveredIds = new Set(
      MapData.mapData.nodes.filter(n => n.discovered).map(n => n.id)
    );
    
    const adjacentIds = new Set();
    
    MapData.mapData.edges.forEach(e => {
      if (discoveredIds.has(e.source) && !discoveredIds.has(e.target)) {
        adjacentIds.add(e.target);
      }
      if (discoveredIds.has(e.target) && !discoveredIds.has(e.source)) {
        adjacentIds.add(e.source);
      }
    });
    
    if (adjacentIds.size === 0) {
      showToast("没有可揭示的相邻节点", "info");
      return;
    }
    
    adjacentIds.forEach(id => {
      const node = MapData.mapData.nodes.find(n => n.id === id);
      if (node) node.discovered = true;
    });
    
    MapData.saveAll();
    FlowEngine?.render();
    sendSyncData();
    showToast(`已揭示 ${adjacentIds.size} 个相邻节点`, "success");
  }
  
  // 从指定节点揭示相邻节点
  function revealAdjacentFromNode(nodeId) {
    const { MapData, FlowEngine } = window;
    if (!MapData?.mapData?.nodes || !MapData?.mapData?.edges) return;
    
    const adjacentIds = new Set();
    
    MapData.mapData.edges.forEach(e => {
      if (e.source === nodeId) {
        adjacentIds.add(e.target);
      }
      if (e.target === nodeId) {
        adjacentIds.add(e.source);
      }
    });
    
    if (adjacentIds.size === 0) {
      showToast("该节点没有相邻节点", "info");
      return;
    }
    
    let revealedCount = 0;
    adjacentIds.forEach(id => {
      const node = MapData.mapData.nodes.find(n => n.id === id);
      if (node && !node.discovered) {
        node.discovered = true;
        revealedCount++;
      }
    });
    
    if (revealedCount === 0) {
      showToast("相邻节点都已发现", "info");
      return;
    }
    
    MapData.saveAll();
    FlowEngine?.render();
    sendSyncData();
    showToast(`已揭示 ${revealedCount} 个相邻节点`, "success");
  }
  
  // 打开KP控制台
  function openKPConsole() {
    // 如果控制台窗口已存在且未关闭，聚焦它
    if (kpConsoleWindow && !kpConsoleWindow.closed) {
      kpConsoleWindow.focus();
      return;
    }
    
    // 打开新窗口
    const width = 400;
    const height = 600;
    const left = window.screenX + window.outerWidth - width - 50;
    const top = window.screenY + 50;
    
    kpConsoleWindow = window.open(
      'kp-console.html',
      'KPConsole',
      `width=${width},height=${height},left=${left},top=${top},resizable=yes,scrollbars=yes`
    );
    
    if (!kpConsoleWindow) {
      showToast("无法打开控制台窗口，请检查弹窗拦截设置", "error");
      return;
    }
    
    // 主窗口自动切换到PL模式（用于屏幕分享）
    setRole('pl');
    
    // 发送初始数据
    setTimeout(() => {
      sendSyncData();
    }, 500);
    
    showToast("🎮 KP控制台已打开，主窗口已切换到玩家视图", "success", 4000);
  }
  
  // 绑定KP控制台按钮
  function bindKPConsoleButton() {
    $('btnOpenKPConsole')?.addEventListener('click', (e) => {
      e.stopPropagation();
      openKPConsole();
    });
  }
  
  // 初始化
  function init() {
    bindRoleSwitcher();
    bindKPConsoleButton();
    initKPConsoleChannel();
  }
  
  return {
    init,
    setRole,
    getRole,
    isPLMode,
    openKPConsole,
    sendSyncData
  };
})();

window.UIRoleMode = UIRoleMode;