/**
 * DND 图谱地图 - 窗口管理器模块
 * 管理所有悬浮窗口的层级、互斥、标签栏等
 */

const WindowManager = (() => {
  const { showToast } = window.AppUtils || { showToast: console.log };
  
  // 窗口配置
  const WINDOW_CONFIG = {
    // 节点详情窗口
    nodeMini: { 
      group: 'nodeDetail', 
      title: '📍 节点详情',
      canMinimize: false,
      rememberPosition: true
    },
    // 战斗地图窗口
    bmFloat: { 
      group: 'nodeDetail', 
      title: '🗺️ 战斗地图',
      canMinimize: true,
      rememberPosition: true
    },
    // 骰子工具窗口
    diceFloat: { 
      group: 'tool', 
      title: '🎲 骰子',
      canMinimize: true,
      rememberPosition: true
    },
    // 站位图窗口
    encWin: { 
      group: 'tool', 
      title: '⚔️ 站位图',
      canMinimize: true,
      rememberPosition: true
    },
    // System Prompt管理窗口
    promptWin: {
      group: 'promptEditor',
      title: '📝 System Prompt',
      canMinimize: false,
      rememberPosition: true,
      defaultPosition: { top: '80px', right: '40px' }
    },
    // 小地图Prompt管理窗口
    bmPromptWin: {
      group: 'promptEditor',
      title: '🗺️ 小地图Prompt',
      canMinimize: false,
      rememberPosition: true,
      defaultPosition: { top: '100px', right: '60px' }
    },
    // 情报Prompt管理窗口
    intelPromptWin: {
      group: 'promptEditor',
      title: '🔍 情报Prompt',
      canMinimize: false,
      rememberPosition: true,
      defaultPosition: { top: '120px', right: '80px' }
    },
    // 规则系统Prompt管理窗口
    rulePromptWin: {
      group: 'promptEditor',
      title: '📚 规则系统Prompt',
      canMinimize: false,
      rememberPosition: true,
      defaultPosition: { top: '80px', left: '50%' }
    },
    // NPC列表窗口
    npcListWin: { 
      group: 'list', 
      title: '👥 NPC列表',
      canMinimize: true,
      rememberPosition: true
    },
    // 任务链列表窗口
    questChainListWin: { 
      group: 'list', 
      title: '📜 任务链',
      canMinimize: true,
      rememberPosition: true
    },
    // 任务线编辑窗口
    questEditWin: { 
      group: 'editor', 
      title: '✏️ 任务编辑',
      canMinimize: false,
      rememberPosition: true
    }
  };

  // 窗口分组互斥规则
  const GROUP_RULES = {
    editor: { mutex: true },        // 编辑类窗口互斥
    list: { mutex: true },          // 列表类窗口互斥
    tool: { mutex: false },         // 工具类窗口可叠加
    nodeDetail: { mutex: true },    // 节点详情类互斥
    promptEditor: { mutex: false }  // Prompt编辑类窗口可叠加
  };

  // 状态管理
  let openWindows = [];           // 已打开的窗口ID列表
  let activeWindowId = null;      // 当前激活的窗口ID
  let windowPositions = {};       // 窗口位置记忆
  let zIndexCounter = 2000;       // z-index计数器
  
  // 位置存储键
  const POSITIONS_KEY = 'dnd_graphmap_window_positions';

  // 加载窗口位置
  function loadPositions() {
    try {
      const data = localStorage.getItem(POSITIONS_KEY);
      windowPositions = data ? JSON.parse(data) : {};
    } catch (e) {
      windowPositions = {};
    }
  }

  // 保存窗口位置
  function savePositions() {
    try {
      localStorage.setItem(POSITIONS_KEY, JSON.stringify(windowPositions));
    } catch (e) {
      console.error('保存窗口位置失败:', e);
    }
  }

  // 记录窗口位置
  function recordPosition(windowId, left, top) {
    const config = WINDOW_CONFIG[windowId];
    if (!config || !config.rememberPosition) return;
    
    windowPositions[windowId] = { left, top };
    savePositions();
  }

  // 获取窗口位置
  function getPosition(windowId) {
    return windowPositions[windowId] || null;
  }

  // 打开窗口
  function open(windowId, options = {}) {
    const config = WINDOW_CONFIG[windowId];
    if (!config) {
      console.warn(`未知窗口: ${windowId}`);
      return false;
    }

    const element = document.getElementById(windowId);
    if (!element) {
      console.warn(`窗口元素不存在: ${windowId}`);
      return false;
    }

    // 检查分组互斥
    if (config.group && GROUP_RULES[config.group]?.mutex) {
      // 关闭同组的其他窗口
      const sameGroupWindows = openWindows.filter(id => {
        const otherConfig = WINDOW_CONFIG[id];
        return otherConfig && otherConfig.group === config.group && id !== windowId;
      });
      sameGroupWindows.forEach(id => close(id, true)); // 静默关闭
    }

    // 显示窗口
    element.style.display = 'block';
    
    // 设置z-index
    zIndexCounter++;
    element.style.zIndex = zIndexCounter;

    // 恢复位置
    if (!options.noRestore) {
      const savedPos = getPosition(windowId);
      if (savedPos) {
        element.style.left = savedPos.left;
        element.style.top = savedPos.top;
        element.style.transform = 'none';
      }
    }

    // 更新状态
    if (!openWindows.includes(windowId)) {
      openWindows.push(windowId);
    }
    activeWindowId = windowId;

    // 添加点击聚焦事件
    element.addEventListener('mousedown', () => bringToFront(windowId), { once: false });

    return true;
  }

  // 关闭窗口
  function close(windowId, silent = false) {
    const element = document.getElementById(windowId);
    if (!element) return false;

    // 记录位置
    if (element.style.display !== 'none') {
      const rect = element.getBoundingClientRect();
      recordPosition(windowId, element.style.left || `${rect.left}px`, element.style.top || `${rect.top}px`);
    }

    // 隐藏窗口
    element.style.display = 'none';

    // 更新状态
    openWindows = openWindows.filter(id => id !== windowId);
    if (activeWindowId === windowId) {
      activeWindowId = openWindows[openWindows.length - 1] || null;
    }

    return true;
  }

  // 切换窗口
  function toggle(windowId, options = {}) {
    const element = document.getElementById(windowId);
    if (!element) return false;

    if (element.style.display === 'block') {
      return close(windowId);
    } else {
      return open(windowId, options);
    }
  }

  // 将窗口置于最前
  function bringToFront(windowId) {
    if (!openWindows.includes(windowId)) return false;

    const element = document.getElementById(windowId);
    if (!element) return false;

    zIndexCounter++;
    element.style.zIndex = zIndexCounter;
    activeWindowId = windowId;

    return true;
  }

  // 关闭所有窗口
  function closeAll(except = []) {
    const toClose = openWindows.filter(id => !except.includes(id));
    toClose.forEach(id => close(id, true));
  }

  // 获取已打开的窗口
  function getOpenWindows() {
    return [...openWindows];
  }

  // 检查窗口是否打开
  function isOpen(windowId) {
    return openWindows.includes(windowId);
  }

  // 初始化
  function init() {
    loadPositions();
    
    // 监听所有窗口的拖动结束事件来记录位置
    Object.keys(WINDOW_CONFIG).forEach(windowId => {
      const element = document.getElementById(windowId);
      if (!element) return;

      // 使用MutationObserver监听style变化
      const observer = new MutationObserver((mutations) => {
        mutations.forEach((mutation) => {
          if (mutation.attributeName === 'style') {
            const el = mutation.target;
            if (el.style.display === 'block') {
              recordPosition(windowId, el.style.left, el.style.top);
            }
          }
        });
      });

      observer.observe(element, { attributes: true, attributeFilter: ['style'] });
    });

    console.log('[WindowManager] 初始化完成');
  }

  // 显示节点选择引导对话框
  function showNodeSelectionGuide(actionName, onSelect) {
    const { MapData } = window;
    if (!MapData || !MapData.mapData || !MapData.mapData.nodes) {
      showToast('没有可用的节点', 'warning');
      return;
    }

    const nodes = MapData.mapData.nodes;
    if (nodes.length === 0) {
      showToast('地图中没有节点，请先生成地图', 'warning');
      return;
    }

    // 创建模态对话框
    let dialog = document.getElementById('nodeSelectDialog');
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.id = 'nodeSelectDialog';
      dialog.className = 'node-select-dialog';
      document.body.appendChild(dialog);
    }

    dialog.innerHTML = `
      <div class="node-select-dialog-backdrop"></div>
      <div class="node-select-dialog-content">
        <div class="node-select-dialog-header">
          <span class="node-select-dialog-icon">📍</span>
          <span class="node-select-dialog-title">请选择目标节点</span>
          <button class="node-select-dialog-close" id="nodeSelectDialogClose">×</button>
        </div>
        <div class="node-select-dialog-body">
          <p class="node-select-dialog-desc">执行【${actionName}】操作需要先选择一个节点。</p>
          <div class="node-select-dialog-hint">
            <span class="hint-icon">💡</span>
            <span>你也可以直接在地图上点击节点来选择</span>
          </div>
          <label class="node-select-dialog-label">选择节点:</label>
          <select class="node-select-dialog-select" id="nodeSelectDialogSelect">
            <option value="">-- 请选择节点 --</option>
            ${nodes.map(n => `<option value="${n.id}">${n.name} (${n.type})</option>`).join('')}
          </select>
        </div>
        <div class="node-select-dialog-footer">
          <button class="node-select-dialog-btn cancel" id="nodeSelectDialogCancel">取消</button>
          <button class="node-select-dialog-btn confirm" id="nodeSelectDialogConfirm">确定选择</button>
          <button class="node-select-dialog-btn primary" id="nodeSelectDialogGoMap">前往地图选择</button>
        </div>
      </div>
    `;

    dialog.style.display = 'flex';

    // 绑定事件
    const closeDialog = () => {
      dialog.style.display = 'none';
    };

    document.getElementById('nodeSelectDialogClose')?.addEventListener('click', closeDialog);
    document.getElementById('nodeSelectDialogCancel')?.addEventListener('click', closeDialog);
    
    dialog.querySelector('.node-select-dialog-backdrop')?.addEventListener('click', closeDialog);

    document.getElementById('nodeSelectDialogConfirm')?.addEventListener('click', () => {
      const select = document.getElementById('nodeSelectDialogSelect');
      const nodeId = select?.value;
      if (!nodeId) {
        showToast('请选择一个节点', 'warning');
        return;
      }
      
      // 选中节点
      MapData.selectNode(nodeId);
      closeDialog();
      
      // 执行回调
      if (typeof onSelect === 'function') {
        onSelect(nodeId);
      }
    });

    document.getElementById('nodeSelectDialogGoMap')?.addEventListener('click', () => {
      closeDialog();
      // 关闭所有下拉面板，让用户能看到地图
      if (window.UIHandlers) {
        window.UIHandlers.closeAllPanels();
      }
      // 添加地图节点呼吸效果
      highlightAllNodes();
      showToast('请在地图上点击选择一个节点', 'info');
    });
  }

  // 高亮所有节点（呼吸动画引导）
  function highlightAllNodes() {
    const nodes = document.querySelectorAll('.flow-node');
    nodes.forEach(node => {
      node.classList.add('highlight-guide');
    });

    // 5秒后移除高亮
    setTimeout(() => {
      nodes.forEach(node => {
        node.classList.remove('highlight-guide');
      });
    }, 5000);
  }

  // 需要节点选中的操作包装器
  function requireNodeSelection(actionName, callback) {
    const { MapData } = window;
    if (MapData && MapData.selectedNodeId) {
      callback(MapData.selectedNodeId);
      return;
    }
    
    showNodeSelectionGuide(actionName, callback);
  }

  return {
    init,
    open,
    close,
    toggle,
    bringToFront,
    closeAll,
    getOpenWindows,
    isOpen,
    recordPosition,
    getPosition,
    showNodeSelectionGuide,
    requireNodeSelection,
    highlightAllNodes,
    WINDOW_CONFIG,
    GROUP_RULES
  };
})();

window.WindowManager = WindowManager;