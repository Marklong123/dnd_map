/**
 * DND 图谱地图 - 主入口模块
 * 初始化应用并协调所有模块
 */

(function() {
  const { $, showToast } = window.AppUtils;
  
  // 检测协议并显示警告
  function checkProtocol() {
    if (window.location.protocol === 'file:') {
      console.warn('[boot] 检测到 file:// 协议，某些功能可能受限');
      
      // 创建警告提示
      const warningDiv = document.createElement('div');
      warningDiv.id = 'fileProtocolWarning';
      warningDiv.style.cssText = `
        position: fixed;
        top: 60px;
        left: 50%;
        transform: translateX(-50%);
        background: linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%);
        color: white;
        padding: 12px 20px;
        border-radius: 10px;
        box-shadow: 0 4px 20px rgba(238, 90, 90, 0.4);
        z-index: 9999;
        font-size: 13px;
        max-width: 500px;
        text-align: center;
        animation: slideDown 0.3s ease;
      `;
      warningDiv.innerHTML = `
        <div style="font-weight: 700; margin-bottom: 6px;">⚠️ 请使用HTTP服务器访问</div>
        <div style="font-size: 12px; opacity: 0.95; line-height: 1.5;">
          直接打开HTML文件会导致<strong>数据无法保存</strong>等问题。<br>
          请双击 <code style="background:rgba(255,255,255,0.2);padding:2px 6px;border-radius:4px;">start.bat</code> 启动本地服务器访问。
        </div>
        <button onclick="this.parentElement.remove()" style="
          margin-top: 10px;
          background: rgba(255,255,255,0.2);
          border: 1px solid rgba(255,255,255,0.4);
          color: white;
          padding: 4px 16px;
          border-radius: 6px;
          cursor: pointer;
          font-size: 12px;
        ">我知道了</button>
      `;
      
      // 添加动画样式
      if (!document.getElementById('fileWarningStyle')) {
        const style = document.createElement('style');
        style.id = 'fileWarningStyle';
        style.textContent = `
          @keyframes slideDown {
            from { opacity: 0; transform: translateX(-50%) translateY(-20px); }
            to { opacity: 1; transform: translateX(-50%) translateY(0); }
          }
        `;
        document.head.appendChild(style);
      }
      
      document.body.appendChild(warningDiv);
      
      // 尝试检测 localforage 是否可用
      if (window.localforage) {
        localforage.ready().catch(err => {
          console.error('[boot] localforage 不可用:', err);
          showToast('⚠️ 浏览器存储不可用，数据将无法保存', 'error');
        });
      }
      
      return false; // 表示是 file:// 协议
    }
    return true; // 表示是 http(s):// 协议
  }
  
  // 启动应用
  async function boot() {
    // 防止重复启动
    if (window._appBooted) return;
    window._appBooted = true;
    
    console.log('[boot] 开始启动应用...');
    
    // 检测协议
    const isHttpProtocol = checkProtocol();
    if (!isHttpProtocol) {
      console.warn('[boot] 使用 file:// 协议，部分功能可能受限');
    }
    
    try {
      // 加载保存的数据
      console.log('[boot] 正在加载保存的数据...');
      await window.MapData.loadAll();
      console.log('[boot] 数据加载完成');
      console.log('[boot] mapData.nodes:', window.MapData.mapData?.nodes?.length || 0, '个节点');
      console.log('[boot] mapData.edges:', window.MapData.mapData?.edges?.length || 0, '条边');
    } catch(e) {
      console.error("加载存档失败", e);
    }
    
    // 初始化FlowEngine，传递必要的回调函数
    try {
      window.FlowEngine.init({
        getMapData: () => window.MapData.mapData,
        getPlayerMode: () => document.getElementById('playerMode')?.checked || false,
        onNodeSelect: (nodeId) => {
          window.MapData.selectNode(nodeId);
        },
        onNodeClick: (nodeId) => {
          window.UIHandlers.openNodeMiniFor(nodeId);
        },
        onSaveAll: () => {
          window.MapData.saveAll();
        }
      });
    } catch(e) {
      console.error("FlowEngine初始化失败", e);
    }
    
    // 初始化窗口管理器
    try {
      if (window.WindowManager) {
        window.WindowManager.init();
      }
    } catch(e) {
      console.error("WindowManager初始化失败", e);
    }
    
    // 初始化模板系统
    try {
      if (window.Templates) {
        window.Templates.init();
      }
    } catch(e) {
      console.error("Templates初始化失败", e);
    }
    
    // 初始化UI处理器
    try {
      window.UIHandlers.init();
    } catch(e) {
      console.error("UIHandlers初始化失败", e);
    }
    
    // 初始化站位图模块
    try {
      if (window.Encounter) {
        window.Encounter.init();
      }
    } catch(e) {
      console.error("Encounter初始化失败", e);
    }
    
    // 渲染地图（首次加载时尝试恢复视口状态）
    console.log('[boot] 准备渲染地图...');
    console.log('[boot] 渲染前 mapData.nodes:', window.MapData.mapData?.nodes?.length || 0);
    try {
      render(true);
      console.log('[boot] 渲染完成');
    } catch(e) {
      console.error("渲染地图失败", e);
      // 尝试备用渲染
      try {
        if (window.FlowEngine) {
          console.log('[boot] 尝试备用渲染...');
          window.FlowEngine.render();
          window.FlowEngine.fitView();
        }
      } catch(e2) {
        console.error("备用渲染也失败", e2);
      }
    }
    
    // 应用网格设置
    try {
      window.MapData.applyGridSettings();
    } catch(e) {
      console.error("应用网格设置失败", e);
    }
    
    // 检查AI配置
    try {
      window.AIService.checkAIConfigured();
    } catch(e) {
      console.error("检查AI配置失败", e);
    }
    
    // 刷新元数据显示
    try {
      window.MapData.refreshMeta();
    } catch(e) {
      console.error("刷新元数据失败", e);
    }
    
    // 初始化历史记录
    try {
      window.MapData.initHistory();
    } catch(e) {
      console.error("初始化历史记录失败", e);
    }
    
    // 保存初始状态
    try {
      window.MapData.saveAll(true);
    } catch(e) {
      console.error("保存初始状态失败", e);
    }
    
    console.log('DND 图谱地图 应用已启动');
  }
  
  // 渲染函数
  function render(restoreViewport = false) {
    const { MapData, FlowEngine, Encounter } = window;
    
    console.log('[render] 开始渲染');
    console.log('[render] MapData.mapData:', MapData.mapData);
    console.log('[render] nodes:', MapData.mapData?.nodes?.length || 0);
    console.log('[render] edges:', MapData.mapData?.edges?.length || 0);
    
    // 检查 FlowEngine 的 DOM 元素
    const flowNodes = document.getElementById('flowNodes');
    const flowEdges = document.getElementById('flowEdges');
    console.log('[render] flowNodes 元素:', flowNodes ? '存在' : '不存在');
    console.log('[render] flowEdges 元素:', flowEdges ? '存在' : '不存在');
    
    MapData.refreshMeta();
    console.log('[render] 调用 FlowEngine.render()...');
    FlowEngine.render();
    console.log('[render] FlowEngine.render() 完成');
    
    // 显式更新边（确保边被渲染）
    FlowEngine.updateEdges();
    FlowEngine.updateMinimap();
    
    // 检查是否需要自动布局
    const missingPos = MapData.mapData.nodes.some(n => !Number.isFinite(n.x) || !Number.isFinite(n.y));
    if (missingPos) {
      FlowEngine.autoLayout();
    } else {
      // 尝试恢复保存的视口状态
      if (restoreViewport) {
        const restored = MapData.restoreViewportState();
        if (!restored) {
          // 首次加载时聚焦到起点并放大到最大
          // 使用 requestAnimationFrame 确保 DOM 已渲染（Firefox 兼容）
          requestAnimationFrame(() => {
            FlowEngine.focusOnStart(3.0);
          });
        }
      } else {
        // 非首次渲染（如重新生成地图后）也聚焦到起点
        requestAnimationFrame(() => {
          FlowEngine.focusOnStart(3.0);
        });
      }
    }
    
    FlowEngine.applyPlayerMode();
    
    // 刷新节点悬浮窗
    const nodeMiniState = window.UIHandlers?.nodeMiniState;
    if (nodeMiniState?.open && nodeMiniState?.nodeId) {
      window.UIHandlers.openNodeMiniFor(nodeMiniState.nodeId, true);
    }
    
    // 渲染站位图
    if (Encounter) Encounter.render();
  }
  
  // 暴露全局render函数供其他模块调用
  window.AppRender = render;
  
  // 等待HTML片段加载完成后启动
  // 由 index.html 中的脚本发送 'html-loaded' 事件
  window.addEventListener('html-loaded', boot, { once: true });
  
  // 兼容：如果没有收到事件，在延迟后尝试启动（例如直接打开文件时）
  setTimeout(() => {
    if (!window._appBooted) {
      console.warn('[boot] 未收到 html-loaded 事件，尝试延迟启动');
      boot();
    }
  }, 1000);
})();