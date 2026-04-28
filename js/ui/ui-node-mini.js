/**
 * DND 图谱地图 - 节点悬浮窗UI模块
 * 处理节点悬浮窗和节点选择引导
 */

const UINodeMini = (() => {
  const { $, showToast, makeDraggable } = window.AppUtils;
  
  // 节点悬浮窗状态
  const nodeMiniState = { open: false, nodeId: null };
  
  // 需要节点选择的操作提示文案
  const NODE_REQUIRED_ACTIONS = {
    'generateIntel': { name: '生成情报', desc: '为选中的节点生成探索情报' },
    'generateBattleMap': { name: '生成战斗地图', desc: '为选中的节点生成可交互的小地图' },
    'expandNode': { name: '扩展节点', desc: '以选中的节点为中心，生成周边区域' },
    'editNode': { name: '编辑节点', desc: '修改选中节点的属性' },
    'deleteNode': { name: '删除节点', desc: '从地图中移除选中的节点' }
  };
  
  // 检查是否有选中的节点，如果没有则显示引导
  function requireNodeSelection(actionKey, callback) {
    const { MapData } = window;
    const nid = nodeMiniState.nodeId || MapData?.selectedNodeId;
    
    if (nid) {
      // 有选中的节点，执行回调
      if (callback) callback(nid);
      return true;
    }
    
    // 没有选中节点，显示引导
    const action = NODE_REQUIRED_ACTIONS[actionKey] || { name: actionKey, desc: '需要先选择一个节点' };
    showNodeSelectionGuide(action);
    return false;
  }
  
  // 显示节点选择引导对话框
  function showNodeSelectionGuide(action) {
    const { MapData, FlowEngine } = window;
    const nodes = MapData?.mapData?.nodes || [];
    
    // 创建引导对话框
    let dialog = $('nodeSelectGuide');
    if (!dialog) {
      dialog = document.createElement('div');
      dialog.id = 'nodeSelectGuide';
      dialog.className = 'node-select-guide';
      document.body.appendChild(dialog);
    }
    
    // 构建快速选择列表（最近使用或重要节点）
    const recentNodes = nodes.slice(0, 8).map(n => {
      const typeIcons = {
        city: '🏙️', town: '🏘️', village: '🏡', tavern: '🍺', temple: '⛩️',
        dungeon: '🕳️', forest: '🌲', castle: '🏰', ruins: '🏚️', port: '⚓'
      };
      return `<button class="quick-node-btn" data-node-id="${n.id}">
        <span class="node-icon">${typeIcons[n.type] || '📍'}</span>
        <span class="node-name">${n.name || n.id}</span>
      </button>`;
    }).join('');
    
    dialog.innerHTML = `
      <div class="guide-backdrop"></div>
      <div class="guide-content">
        <div class="guide-header">
          <span class="guide-icon">🎯</span>
          <span class="guide-title">请先选择一个节点</span>
        </div>
        <div class="guide-body">
          <p class="guide-action">操作：<strong>${action.name}</strong></p>
          <p class="guide-desc">${action.desc}</p>
          <div class="guide-tips">
            <div class="tip-item">💡 点击地图上的任意节点进行选择</div>
            <div class="tip-item">🔍 使用顶部搜索框快速定位节点</div>
          </div>
          ${nodes.length > 0 ? `
            <div class="quick-select">
              <div class="quick-select-title">快速选择：</div>
              <div class="quick-select-list">${recentNodes}</div>
            </div>
          ` : '<div class="no-nodes-tip">提示：当前地图没有节点，请先生成地图</div>'}
        </div>
        <div class="guide-footer">
          <button class="btn-guide-close">知道了</button>
        </div>
      </div>
    `;
    
    dialog.classList.add('show');
    
    // 绑定事件
    const closeBtn = dialog.querySelector('.btn-guide-close');
    const backdrop = dialog.querySelector('.guide-backdrop');
    
    const closeGuide = () => {
      dialog.classList.remove('show');
    };
    
    closeBtn?.addEventListener('click', closeGuide);
    backdrop?.addEventListener('click', closeGuide);
    
    // 快速选择节点
    dialog.querySelectorAll('.quick-node-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const nodeId = btn.dataset.nodeId;
        if (nodeId && FlowEngine) {
          FlowEngine.centerToNode(nodeId);
          MapData.selectNode(nodeId);
          openNodeMiniFor(nodeId);
          closeGuide();
          
          // 高亮提示
          highlightSelectedNode(nodeId);
        }
      });
    });
  }
  
  // 高亮选中的节点（视觉反馈）
  function highlightSelectedNode(nodeId) {
    const nodeEl = document.querySelector(`[data-node-id="${nodeId}"]`);
    if (nodeEl) {
      nodeEl.classList.add('highlight-pulse');
      setTimeout(() => nodeEl.classList.remove('highlight-pulse'), 1500);
    }
  }
  
  // 生成节点情报（带选择引导）
  function generateNodeIntelWithGuide() {
    requireNodeSelection('generateIntel', async (nid) => {
      await window.Generators?.generateNodeIntel();
    });
  }
  
  // 生成战斗地图（带选择引导）
  function generateBattleMapWithGuide() {
    requireNodeSelection('generateBattleMap', async (nid) => {
      await window.Generators?.generateNodeBattleMap();
    });
  }
  
  // 扩展节点（带选择引导）
  function expandNodeWithGuide() {
    requireNodeSelection('expandNode', async (nid) => {
      const { MapData } = window;
      MapData.selectNode(nid);
      await window.Generators?.expandSelected();
    });
  }
  
  // 显示秘密信息（直接显示，无需骰子检定）
  function showNodeMiniSecrets() {
    const nodeMiniSecrets = $('nodeMiniSecrets');
    const raw = nodeMiniSecrets?.dataset?.raw ?? "";
    
    if (!nodeMiniSecrets) return;
    
    nodeMiniSecrets.textContent = raw && raw.trim() ? raw : "（暂无秘密信息）";
  }
  
  // 打开节点悬浮窗
  function openNodeMiniFor(nodeId, silent=false) {
    const { MapData } = window;
    const n = MapData.mapData.nodes.find(x => x.id === nodeId);
    if (!n) return;
    
    // 记录是否是同一个节点且悬浮窗已经打开
    const nodeMiniEl = $('nodeMini');
    const isSameNodeAlreadyOpen = nodeMiniState.open && nodeMiniState.nodeId === nodeId && nodeMiniEl?.style.display === 'block';
    
    nodeMiniState.open = true;
    nodeMiniState.nodeId = nodeId;
    
    const nodeMiniTitle = $('nodeMiniTitle');
    const nodeMiniType = $('nodeMiniType');
    const nodeMiniDisc = $('nodeMiniDisc');
    const nodeMiniId = $('nodeMiniId');
    const nodeMiniSummary = $('nodeMiniSummary');
    const nodeMiniSecrets = $('nodeMiniSecrets');
    const nodeMini = $('nodeMini');
    
    if(nodeMiniTitle) nodeMiniTitle.textContent = n.name || n.id;
    
    const typeMap = {
      city: "城市", town: "城镇", village: "村庄", port: "港口", camp: "营地",
      forest: "森林", mountain: "山脉", swamp: "沼泽", desert: "沙漠",
      plains: "平原", wilderness: "荒野", lake: "湖泊", ocean: "海洋",
      castle: "城堡", temple: "神殿", tower: "塔楼", dungeon: "地下城",
      ruins: "废墟", mine: "矿洞", cemetery: "墓地",
      tavern: "酒馆", shop: "商铺", waystation: "驿站", portal: "传送门",
      faction: "势力", poi: "兴趣点"
    };
    
    // 更新类型标签
    if(nodeMiniType) {
      nodeMiniType.textContent = typeMap[n.type] || n.type || "兴趣点";
      nodeMiniType.classList.add('type-tag');
    }
    
    // 更新可见性标签
    if(nodeMiniDisc) {
      nodeMiniDisc.textContent = n.discovered ? "已发现" : "未发现";
      nodeMiniDisc.classList.remove('discovered', 'hidden-node');
      nodeMiniDisc.classList.add(n.discovered ? 'discovered' : 'hidden-node');
    }
    
    if(nodeMiniId) nodeMiniId.textContent = n.id;
    if(nodeMiniSummary) nodeMiniSummary.textContent = (n.summary || "暂无描述");
    if(nodeMiniSecrets) {
      nodeMiniSecrets.dataset.raw = (n.secrets || "");
      nodeMiniSecrets.textContent = (n.secrets && n.secrets.trim()) ? n.secrets : "（暂无秘密信息）";
    }
    
    // 显示情报（使用新的 details 结构）
    const intelWrap = $("nodeMiniIntelWrap");
    const intelEl = $("nodeMiniIntel");
    if (intelWrap && intelEl) {
      if (n.intel && n.intel.trim()) {
        intelEl.textContent = n.intel;
        intelWrap.style.display = "block";
      } else {
        intelEl.textContent = "";
        intelWrap.style.display = "none";
      }
    }
    
    // 角色与任务区域的容器
    const charQuestWrap = $("nodeMiniCharQuestWrap");
    const npcWrap = $("nodeMiniNPCWrap");
    const npcEl = $("nodeMiniNPCs");
    const questWrap = $("nodeMiniQuestWrap");
    const questEl = $("nodeMiniQuests");
    
    let hasNPCs = false;
    let hasQuests = false;
    
    // 显示关联的NPC
    if (npcWrap && npcEl) {
      const nodeNpcs = n.npcs || [];
      if (nodeNpcs.length > 0) {
        hasNPCs = true;
        const attitudeColors = { 'friendly': 'var(--forest)', 'neutral': 'var(--gold-dark)', 'hostile': 'var(--crimson)' };
        const attitudeLabels = { 'friendly': '友', 'neutral': '中', 'hostile': '敌' };
        
        let npcHtml = nodeNpcs.map(npc => {
          const attColor = attitudeColors[npc.attitude] || attitudeColors['neutral'];
          const attLabel = attitudeLabels[npc.attitude] || '中';
          return `<div class="npc-tag" onclick="UIQuestEditor.showNPCDetail('${npc.id}')" title="${npc.title || ''}">
            ${npc.name}
            <span style="font-size:9px;opacity:0.8;">(${attLabel})</span>
          </div>`;
        }).join('');
        npcEl.innerHTML = npcHtml;
        npcWrap.style.display = "block";
      } else {
        npcEl.innerHTML = "";
        npcWrap.style.display = "none";
      }
    }
    
    // 显示关联的任务链
    if (questWrap && questEl) {
      const relatedQuests = window.UIQuestEditor?.getQuestsForNode(nodeId) || [];
      if (relatedQuests.length > 0) {
        hasQuests = true;
        let questHtml = relatedQuests.map(q => {
          const isMain = q.type === 'main';
          return `<div class="quest-item">
            <span class="quest-type ${isMain ? 'main' : 'side'}">${isMain ? '主线' : '支线'}</span>
            <span>${q.chainName}</span>
            <span style="color:var(--ink-muted);font-size:10px;">- ${q.stepName}</span>
          </div>`;
        }).join('');
        questEl.innerHTML = questHtml;
        questWrap.style.display = "block";
      } else {
        questEl.innerHTML = "";
        questWrap.style.display = "none";
      }
    }
    
    // 控制角色与任务区域的显示
    if (charQuestWrap) {
      charQuestWrap.style.display = (hasNPCs || hasQuests) ? "block" : "none";
    }
    
    window.UIHandlers?.closeAllPanels();
    showPopup(nodeMini);
    
    // 只有在首次打开或切换到不同节点时才进行吸附定位
    if (!isSameNodeAlreadyOpen) {
      anchorNodeMiniToNode(nodeId);
    }
    
    if (!silent) MapData.saveAll();
  }
  
  // 关闭节点悬浮窗
  function closeNodeMini() { 
    nodeMiniState.open = false; 
    nodeMiniState.nodeId = null; 
    hidePopup($('nodeMini')); 
    window.BattleMap?.close(); 
    window.MapData?.saveAll(); 
  }
  
  // 定位节点悬浮窗到节点
  function anchorNodeMiniToNode(nodeId) {
    const { FlowEngine } = window;
    const pos = FlowEngine.getNodeScreenPosition(nodeId);
    if (!pos) return;
    
    const wrap = $("mapWrap");
    const wrapRect = wrap.getBoundingClientRect();
    const nodeMini = $('nodeMini');
    const nodeMiniArrow = $('nodeMiniArrow');
    
    const x = pos.x - wrapRect.left;
    const y = pos.y - wrapRect.top;
    const w = nodeMini.offsetWidth || 380;
    const h = nodeMini.offsetHeight || 400;
    
    let left = x + 24;
    let top = y - 20;
    
    const maxLeft = wrap.clientWidth - w - 12;
    const maxTop = wrap.clientHeight - h - 12;
    
    left = Math.max(12, Math.min(maxLeft, left)); 
    top = Math.max(12, Math.min(maxTop, top));
    
    nodeMini.style.left = left + "px"; 
    nodeMini.style.top = top + "px";
    
    if (nodeMiniArrow) {
      nodeMiniArrow.style.left = Math.max(12, Math.min((w - 50), (x - left))) + "px";
    }
  }
  
  // 显示/隐藏弹窗辅助函数
  function showPopup(el) { if(el) el.style.display = 'block'; }
  function hidePopup(el) { if(el) el.style.display = 'none'; }
  
  // 绑定节点编辑控制
  function bindNodeEditControls() {
    const { MapData, FlowEngine, BattleMap } = window;
    
    $('btnApplyNode')?.addEventListener("click", () => {
      const selectedNodeId = MapData.selectedNodeId;
      if (!selectedNodeId) return;
      
      const n = MapData.mapData.nodes.find(x => x.id === selectedNodeId);
      if (!n) return;
      
      n.name = $('selName')?.value?.trim() || n.name;
      n.type = $('selType')?.value;
      n.discovered = ($('selDiscovered')?.value === "true");
      n.summary = $('selSummary')?.value;
      n.secrets = $('selSecrets')?.value;
      
      FlowEngine.render();
      
      if (nodeMiniState.open && nodeMiniState.nodeId === n.id) {
        openNodeMiniFor(n.id, true);
      }
      MapData.saveAll();
      FlowEngine.applyPlayerMode();
    });
    
    $('btnToggleDiscover')?.addEventListener("click", () => {
      const selectedNodeId = MapData.selectedNodeId;
      if (!selectedNodeId) return;
      
      const n = MapData.mapData.nodes.find(x => x.id === selectedNodeId);
      if (!n) return;
      
      n.discovered = !n.discovered;
      $('selDiscovered').value = String(!!n.discovered);
      
      FlowEngine.render();
      if (nodeMiniState.open && nodeMiniState.nodeId === n.id) {
        openNodeMiniFor(n.id, true);
      }
      MapData.saveAll();
      FlowEngine.applyPlayerMode();
    });
    
    $('btnDeleteNode')?.addEventListener("click", () => {
      if (!MapData.selectedNodeId) return;
      if (!confirm("删除该节点？")) return;
      MapData.deleteNode(MapData.selectedNodeId);
    });
    
    $('btnNodeMiniClose')?.addEventListener("click", closeNodeMini);
    
    $("btnNodeMiniDelete")?.addEventListener("click", () => {
      const nid = nodeMiniState.nodeId;
      if (!nid) return;
      if (!confirm(`确定删除节点「${MapData.mapData.nodes.find(n=>n.id===nid)?.name || nid}」？`)) return;
      closeNodeMini();
      MapData.deleteNode(nid);
      showToast("节点已删除", "success");
    });
    
    // 拖拽
    const nodeMini = $('nodeMini');
    const nodeMiniHeader = $('nodeMiniHeader');
    if(nodeMini && nodeMiniHeader) {
      makeDraggable(nodeMini, nodeMiniHeader, () => MapData.saveAll(), false);
    }
  }
  
  // 初始化
  function init() {
    bindNodeEditControls();
  }
  
  return {
    init,
    nodeMiniState,
    openNodeMiniFor,
    closeNodeMini,
    anchorNodeMiniToNode,
    requireNodeSelection,
    showNodeSelectionGuide,
    highlightSelectedNode,
    generateNodeIntelWithGuide,
    generateBattleMapWithGuide,
    expandNodeWithGuide,
    showNodeMiniSecrets,
    showPopup,
    hidePopup
  };
})();

window.UINodeMini = UINodeMini;