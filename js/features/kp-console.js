/**
 * KP控制台脚本
 * 通过 BroadcastChannel 与主窗口通信
 */

// BroadcastChannel 通信
const channel = new BroadcastChannel('dnd_graphmap_sync');
let mapData = null;
let currentFilter = 'hidden';
let searchQuery = '';
let isConnected = false;
let lastHeartbeat = 0;
let playerPosition = null;
let eventLogs = [];
let diceHistory = [];
let currentDetailNode = null;
let selectedNodes = new Set();

// DOM元素缓存
const $ = id => document.getElementById(id);

// 初始化
function initKPConsole() {
  const connectionStatus = $('connectionStatus');
  const connectionError = $('connectionError');
  const nodeList = $('nodeList');
  const nodeSearch = $('nodeSearch');
  const npcSearch = $('npcSearch');
  const eventLog = $('eventLog');
  const mapName = $('mapName');
  const fogBadge = $('fogBadge');
  const playerPositionName = $('playerPositionName');
  const sessionNotes = $('sessionNotes');
  const nodeDetailPanel = $('nodeDetailPanel');
  const batchToolbar = $('batchToolbar');
  const batchCount = $('batchCount');
  
  // 从localStorage加载笔记
  if (sessionNotes) {
    sessionNotes.value = localStorage.getItem('kp_session_notes') || '';
    sessionNotes.addEventListener('input', () => {
      localStorage.setItem('kp_session_notes', sessionNotes.value);
    });
  }
  
  // 从localStorage加载玩家位置
  playerPosition = localStorage.getItem('kp_player_position');
  
  // 节点搜索
  nodeSearch?.addEventListener('input', () => {
    searchQuery = nodeSearch.value.trim().toLowerCase();
    renderNodeList();
  });
  
  // 绑定事件
  bindEvents();
  
  // 初始化
  requestSync();
  
  // 定期检查连接
  setInterval(() => {
    checkHeartbeat();
    if (!isConnected) {
      requestSync();
    }
  }, 2000);
}

// 更新连接状态
function updateConnectionStatus(connected) {
  isConnected = connected;
  const connectionStatus = $('connectionStatus');
  const connectionError = $('connectionError');
  
  if (connected) {
    connectionStatus.textContent = '已连接';
    connectionStatus.className = 'status-badge status-connected';
    connectionError.style.display = 'none';
  } else {
    connectionStatus.textContent = '未连接';
    connectionStatus.className = 'status-badge status-disconnected';
    connectionError.style.display = 'block';
  }
}

// 请求数据同步
function requestSync() {
  channel.postMessage({ type: 'REQUEST_SYNC' });
}

// 添加事件日志
function addEventLog(type, message) {
  const now = new Date();
  const timeStr = now.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
  eventLogs.unshift({ type, message, time: timeStr });
  if (eventLogs.length > 50) eventLogs.pop();
  renderEventLog();
}

// 渲染事件日志
function renderEventLog() {
  const eventLog = $('eventLog');
  if (eventLogs.length === 0) {
    eventLog.innerHTML = '<div class="empty-message">暂无操作记录</div>';
    return;
  }
  eventLog.innerHTML = eventLogs.map(e => `
    <div class="event-item ${e.type}">
      <span class="event-time">${e.time}</span>
      <span class="event-content">${e.message}</span>
    </div>
  `).join('');
}

// 更新统计
function updateStats() {
  if (!mapData || !mapData.nodes) return;
  
  const total = mapData.nodes.length;
  const discovered = mapData.nodes.filter(n => n.discovered).length;
  const hidden = total - discovered;
  
  // 统计NPC
  let npcCount = 0;
  mapData.nodes.forEach(n => {
    if (n.characters && n.characters.length) {
      npcCount += n.characters.length;
    }
    if (n.npcs && n.npcs.length) {
      npcCount += n.npcs.length;
    }
  });
  
  $('statTotal').textContent = total;
  $('statDiscovered').textContent = discovered;
  $('statHidden').textContent = hidden;
  $('statNpc').textContent = npcCount;
  $('fogBadge').textContent = `${hidden} 隐藏`;
  
  // 更新地图名称
  if (mapData.title) {
    $('mapName').textContent = mapData.title;
  }
  
  updatePlayerPositionDisplay();
}

// 更新玩家位置显示
function updatePlayerPositionDisplay() {
  const playerPositionName = $('playerPositionName');
  if (playerPosition && mapData && mapData.nodes) {
    const node = mapData.nodes.find(n => n.id === playerPosition);
    if (node) {
      playerPositionName.textContent = node.name || node.id;
    } else {
      playerPositionName.textContent = '未设置';
      playerPosition = null;
    }
  } else {
    playerPositionName.textContent = '未设置';
  }
}

// 获取节点类型图标
function getNodeIcon(type) {
  const icons = {
    city: '🏙️', town: '🏘️', village: '🏡', dungeon: '🕳️',
    forest: '🌲', mountain: '⛰️', cave: '🕳️', temple: '⛩️',
    tavern: '🍺', shop: '🛒', castle: '🏰', port: '⚓',
    camp: '⛺', ruins: '🏚️', tower: '🗼', bridge: '🌉',
    poi: '📍', quest: '❗', npc: '👤', treasure: '💎',
    swamp: '🌿', desert: '🏜️', ocean: '🌊', lake: '💧',
    mine: '⛏️', cemetery: '⚰️', portal: '🌀', waystation: '🏕️',
    faction: '⚔️', plains: '🌾', wilderness: '🌿'
  };
  return icons[type] || '📍';
}

// 获取节点类型名称
function getTypeName(type) {
  const names = {
    city: '城市', town: '城镇', village: '村庄', dungeon: '地下城',
    forest: '森林', mountain: '山脉', cave: '洞穴', temple: '神殿',
    tavern: '酒馆', shop: '商铺', castle: '城堡', port: '港口',
    camp: '营地', ruins: '废墟', tower: '塔楼', bridge: '桥梁',
    poi: '兴趣点', quest: '任务点', npc: 'NPC', treasure: '宝藏',
    swamp: '沼泽', desert: '沙漠', ocean: '海洋', lake: '湖泊',
    mine: '矿洞', cemetery: '墓地', portal: '传送门', waystation: '驿站',
    faction: '势力', plains: '平原', wilderness: '荒野'
  };
  return names[type] || type || '未知';
}

// 更新批量选择工具栏
function updateBatchToolbar() {
  const batchToolbar = $('batchToolbar');
  const batchCount = $('batchCount');
  if (selectedNodes.size > 0) {
    batchToolbar.style.display = 'flex';
    batchCount.textContent = selectedNodes.size;
  } else {
    batchToolbar.style.display = 'none';
  }
}

// 清除选择
function clearSelection() {
  selectedNodes.clear();
  updateBatchToolbar();
  renderNodeList();
}

// 批量揭示
function batchReveal() {
  if (selectedNodes.size === 0) return;
  selectedNodes.forEach(nodeId => {
    revealNode(nodeId);
  });
  addEventLog('reveal', `👁️ 批量揭示了 ${selectedNodes.size} 个节点`);
  clearSelection();
}

// 批量隐藏
function batchHide() {
  if (selectedNodes.size === 0) return;
  selectedNodes.forEach(nodeId => {
    hideNode(nodeId);
  });
  addEventLog('hide', `🙈 批量隐藏了 ${selectedNodes.size} 个节点`);
  clearSelection();
}

// 渲染节点列表
function renderNodeList() {
  const nodeList = $('nodeList');
  if (!mapData || !mapData.nodes) {
    nodeList.innerHTML = '<div class="empty-message">等待数据...</div>';
    return;
  }
  
  let nodes = [...mapData.nodes];
  
  // 按过滤器
  if (currentFilter === 'hidden') {
    nodes = nodes.filter(n => !n.discovered);
  } else if (currentFilter === 'discovered') {
    nodes = nodes.filter(n => n.discovered);
  }
  
  // 按搜索关键词过滤
  if (searchQuery) {
    nodes = nodes.filter(n =>
      (n.name || '').toLowerCase().includes(searchQuery) ||
      (n.id || '').toLowerCase().includes(searchQuery) ||
      (n.type || '').toLowerCase().includes(searchQuery)
    );
  }
  
  if (nodes.length === 0) {
    nodeList.innerHTML = '<div class="empty-message">没有匹配的节点</div>';
    return;
  }
  
  nodeList.innerHTML = nodes.map(n => {
    const isSelected = selectedNodes.has(n.id);
    return `
    <div class="node-item ${n.discovered ? 'discovered' : ''} ${playerPosition === n.id ? 'player-here' : ''} ${isSelected ? 'selected' : ''}"
         data-id="${n.id}" style="${isSelected ? 'border-color: var(--info); background: rgba(59, 130, 246, 0.15);' : ''}">
      <input type="checkbox" class="node-checkbox" data-id="${n.id}" ${isSelected ? 'checked' : ''}
             style="width: 20px; height: 20px; cursor: pointer; accent-color: var(--info);">
      <span class="node-icon">${getNodeIcon(n.type)}</span>
      <div class="node-info">
        <div class="node-name">${n.name || n.id}</div>
        <div class="node-meta">
          <span>📂 ${getTypeName(n.type)}</span>
          <span>${n.discovered ? '✅ 已发现' : '❓ 未发现'}</span>
          ${playerPosition === n.id ? '<span style="color: var(--success);">📍 玩家</span>' : ''}
        </div>
      </div>
      <div class="node-actions">
        <button class="node-action-btn" data-action="detail" data-id="${n.id}" title="查看详情">📋</button>
        <button class="node-action-btn" data-action="focus" data-id="${n.id}" title="聚焦视角">🎯</button>
        <button class="node-action-btn ${n.discovered ? 'hide' : 'reveal'}"
                data-action="${n.discovered ? 'hide' : 'reveal'}" data-id="${n.id}">
          ${n.discovered ? '🙈 隐藏' : '👁️ 揭示'}
        </button>
      </div>
    </div>
  `}).join('');
  
  // 绑定复选框事件
  nodeList.querySelectorAll('.node-checkbox').forEach(checkbox => {
    checkbox.addEventListener('change', (e) => {
      e.stopPropagation();
      const nodeId = checkbox.dataset.id;
      if (checkbox.checked) {
        selectedNodes.add(nodeId);
      } else {
        selectedNodes.delete(nodeId);
      }
      updateBatchToolbar();
    });
  });
}

// 渲染NPC列表
function renderNpcList() {
  const npcListEl = $('npcList');
  const npcSearch = $('npcSearch');
  if (!mapData || !mapData.nodes) {
    npcListEl.innerHTML = '<div class="empty-message">暂无NPC数据</div>';
    return;
  }
  
  let npcs = [];
  mapData.nodes.forEach(node => {
    if (node.characters && node.characters.length) {
      node.characters.forEach(npc => {
        npcs.push({
          ...npc,
          nodeId: node.id,
          nodeName: node.name || node.id,
          nodeDiscovered: node.discovered
        });
      });
    }
  });
  
  // 搜索过滤
  const npcSearchQuery = npcSearch ? npcSearch.value.toLowerCase() : '';
  if (npcSearchQuery) {
    npcs = npcs.filter(npc => 
      npc.name.toLowerCase().includes(npcSearchQuery) ||
      (npc.desc && npc.desc.toLowerCase().includes(npcSearchQuery))
    );
  }
  
  if (npcs.length === 0) {
    npcListEl.innerHTML = '<div class="empty-message">暂无NPC数据</div>';
    return;
  }
  
  npcListEl.innerHTML = npcs.map(npc => `
    <div class="npc-card" data-node-id="${npc.nodeId}">
      <div class="npc-header">
        <div class="npc-avatar">👤</div>
        <div>
          <div class="npc-name">${npc.name}</div>
          <div class="npc-location">
            📍 ${npc.nodeName} 
            ${npc.nodeDiscovered ? '' : '(未发现)'}
          </div>
        </div>
      </div>
      ${npc.desc ? `<div class="npc-desc">${npc.desc}</div>` : ''}
    </div>
  `).join('');
}

// 渲染任务列表
function renderQuestList() {
  const questListEl = $('questList');
  if (!mapData || !mapData.nodes) {
    questListEl.innerHTML = '<div class="empty-message">暂无任务数据</div>';
    return;
  }
  
  let quests = [];
  mapData.nodes.forEach(node => {
    if (node.quests && node.quests.length) {
      node.quests.forEach(quest => {
        quests.push({
          ...quest,
          nodeId: node.id,
          nodeName: node.name || node.id
        });
      });
    }
  });
  
  if (quests.length === 0) {
    questListEl.innerHTML = '<div class="empty-message">暂无任务数据</div>';
    return;
  }
  
  questListEl.innerHTML = quests.map(quest => `
    <div class="quest-card ${quest.type || 'side'}" data-node-id="${quest.nodeId}">
      <div class="quest-header">
        <span class="quest-type ${quest.type || 'side'}">${quest.type === 'main' ? '主线' : '支线'}</span>
        <span class="quest-name">${quest.name}</span>
      </div>
      <div class="quest-node">📍 ${quest.nodeName}</div>
    </div>
  `).join('');
}

// 显示节点详情
function showNodeDetail(nodeId) {
  if (!mapData || !mapData.nodes) return;
  
  const node = mapData.nodes.find(n => n.id === nodeId);
  if (!node) return;
  
  currentDetailNode = node;
  const nodeDetailPanel = $('nodeDetailPanel');
  
  $('detailNodeIcon').textContent = getNodeIcon(node.type);
  $('detailNodeName').textContent = node.name || node.id;
  
  // 标签
  const tags = [];
  tags.push(`<span class="detail-tag">${node.type || 'poi'}</span>`);
  tags.push(`<span class="detail-tag">${node.discovered ? '✓ 已发现' : '? 未发现'}</span>`);
  if (node.id === 'start') tags.push(`<span class="detail-tag" style="background: var(--success); color: white;">起点</span>`);
  $('detailTags').innerHTML = tags.join('');
  
  // 描述
  $('detailSummary').textContent = node.summary || '暂无描述';
  $('detailSecrets').textContent = node.secrets || '暂无秘密信息';
  
  // NPC
  if (node.characters && node.characters.length) {
    $('detailNpcs').innerHTML = node.characters.map(c => 
      `<span class="detail-tag">👤 ${c.name}</span>`
    ).join(' ');
  } else {
    $('detailNpcs').textContent = '暂无NPC';
  }
  
  // 更新按钮状态
  $('btnDetailReveal').textContent = node.discovered ? '🙈 隐藏此节点' : '👁️ 揭示此节点';
  $('btnDetailReveal').dataset.action = node.discovered ? 'hide' : 'reveal';
  
  nodeDetailPanel.classList.add('show');
}

// 关闭节点详情
function closeNodeDetail() {
  $('nodeDetailPanel').classList.remove('show');
  currentDetailNode = null;
}

// 骰子 - 独立输入方式
function rollDiceFromInputs() {
  const count = Math.max(1, Math.min(100, parseInt($('diceCount')?.value || '1', 10) || 1));
  const sides = Math.max(2, Math.min(1000, parseInt($('diceSides')?.value || '20', 10) || 20));
  const modifier = parseInt($('diceMod')?.value || '0', 10) || 0;
  
  const rolls = [];
  let sum = 0;
  for (let i = 0; i < count; i++) {
    const roll = Math.floor(Math.random() * sides) + 1;
    rolls.push(roll);
    sum += roll;
  }
  
  const total = sum + modifier;
  const formula = `${count}D${sides}${modifier >= 0 ? (modifier > 0 ? '+' + modifier : '') : modifier}`;
  const detail = rolls.length > 1
    ? `[${rolls.join(', ')}]${modifier ? (modifier >= 0 ? ' + ' : ' - ') + Math.abs(modifier) : ''} = ${total}`
    : `${rolls[0]}${modifier ? (modifier >= 0 ? ' + ' : ' - ') + Math.abs(modifier) + ' = ' + total : ''}`;
  
  return { total, formula, detail, rolls, count, sides, modifier };
}

function showDiceResult() {
  const result = rollDiceFromInputs();
  $('diceResultValue').textContent = result.total;
  $('diceResultFormula').textContent = `${result.formula}: ${result.detail}`;
  
  // 添加到历史
  diceHistory.unshift({ formula: result.formula, result: result.total, detail: result.detail });
  if (diceHistory.length > 20) diceHistory.pop();
  renderDiceHistory();
  
  // 添加到事件日志
  addEventLog('dice', `🎲 投掷 ${result.formula} = ${result.total}`);
}

// 设置骰子参数（用于快捷预设）
function setDiceParams(count, sides, mod) {
  if (count !== undefined) $('diceCount').value = count;
  if (sides !== undefined) $('diceSides').value = sides;
  if (mod !== undefined) $('diceMod').value = mod;
}

// 重置骰子参数
function resetDiceParams() {
  $('diceCount').value = 1;
  $('diceSides').value = 20;
  $('diceMod').value = 0;
}

function renderDiceHistory() {
  const historyEl = $('diceHistory');
  if (diceHistory.length === 0) {
    historyEl.innerHTML = '<div class="empty-message">暂无记录</div>';
    return;
  }
  historyEl.innerHTML = diceHistory.map(h => `
    <div class="dice-history-item">
      <span class="formula">${h.formula}</span>
      <span class="result">${h.result}</span>
    </div>
  `).join('');
}

// 发送命令
function revealNode(nodeId) {
  channel.postMessage({ type: 'REVEAL_NODE', nodeId });
  addEventLog('reveal', `👁️ 揭示节点: ${getNodeName(nodeId)}`);
}

function hideNode(nodeId) {
  channel.postMessage({ type: 'HIDE_NODE', nodeId });
  addEventLog('hide', `🙈 隐藏节点: ${getNodeName(nodeId)}`);
}

function revealAll() {
  if (confirm('确定要揭示所有节点吗？这会让玩家看到整张地图。')) {
    channel.postMessage({ type: 'REVEAL_ALL' });
    addEventLog('reveal', '👁️ 揭示全部节点');
  }
}

function hideAll() {
  if (confirm('确定要隐藏所有节点吗？只保留起点可见。')) {
    channel.postMessage({ type: 'HIDE_ALL' });
    addEventLog('hide', '🙈 隐藏全部节点');
  }
}

function revealAdjacent() {
  channel.postMessage({ type: 'REVEAL_ADJACENT' });
  addEventLog('reveal', '👁️ 揭示相邻节点');
}

function focusNode(nodeId) {
  channel.postMessage({ type: 'FOCUS_NODE', nodeId });
}

function setPlayerPosition(nodeId) {
  playerPosition = nodeId;
  localStorage.setItem('kp_player_position', nodeId);
  updatePlayerPositionDisplay();
  renderNodeList();
  addEventLog('move', `📍 设置玩家位置: ${getNodeName(nodeId)}`);
}

function clearPlayerPosition() {
  playerPosition = null;
  localStorage.removeItem('kp_player_position');
  updatePlayerPositionDisplay();
  renderNodeList();
}

function getNodeName(nodeId) {
  if (!mapData || !mapData.nodes) return nodeId;
  const node = mapData.nodes.find(n => n.id === nodeId);
  return node ? (node.name || node.id) : nodeId;
}

// 检查心跳
function checkHeartbeat() {
  if (Date.now() - lastHeartbeat > 5000) {
    updateConnectionStatus(false);
  }
}

// 绑定事件
function bindEvents() {
  const nodeList = $('nodeList');
  const npcSearch = $('npcSearch');
  const nodeDetailPanel = $('nodeDetailPanel');
  const sessionNotes = $('sessionNotes');
  const nodeSearch = $('nodeSearch');
  
  // 监听消息
  channel.onmessage = (event) => {
    const msg = event.data;
    
    switch (msg.type) {
      case 'SYNC_DATA':
        mapData = msg.mapData;
        updateStats();
        renderNodeList();
        renderNpcList();
        renderQuestList();
        updateConnectionStatus(true);
        lastHeartbeat = Date.now();
        break;
        
      case 'HEARTBEAT':
        updateConnectionStatus(true);
        lastHeartbeat = Date.now();
        break;
        
      case 'NODE_UPDATED':
        if (mapData && msg.nodeId) {
          const node = mapData.nodes.find(n => n.id === msg.nodeId);
          if (node) {
            node.discovered = msg.discovered;
            updateStats();
            renderNodeList();
            // 如果详情面板打开且是当前节点，更新
            if (currentDetailNode && currentDetailNode.id === msg.nodeId) {
              showNodeDetail(msg.nodeId);
            }
          }
        }
        break;
    }
  };
  
  // 事件绑定 - 过滤器
  document.querySelectorAll('.filter-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      currentFilter = btn.dataset.filter;
      renderNodeList();
    });
  });
  
  // 事件绑定 - 标签页
  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      $('tab' + btn.dataset.tab.charAt(0).toUpperCase() + btn.dataset.tab.slice(1)).classList.add('active');
    });
  });
  
  // NPC搜索
  if (npcSearch) {
    npcSearch.addEventListener('input', () => {
      renderNpcList();
    });
  }
  
  // 节点列表点击
  nodeList.addEventListener('click', (e) => {
    const btn = e.target.closest('.node-action-btn');
    if (btn) {
      e.stopPropagation();
      const nodeId = btn.dataset.id;
      const action = btn.dataset.action;
      
      if (action === 'reveal') {
        revealNode(nodeId);
      } else if (action === 'hide') {
        hideNode(nodeId);
      } else if (action === 'focus') {
        focusNode(nodeId);
      } else if (action === 'detail') {
        showNodeDetail(nodeId);
      }
      return;
    }
    
    // 点击节点行 - 显示详情
    const nodeItem = e.target.closest('.node-item');
    if (nodeItem) {
      showNodeDetail(nodeItem.dataset.id);
    }
  });
  
  // NPC列表点击
  $('npcList').addEventListener('click', (e) => {
    const card = e.target.closest('.npc-card');
    if (card) {
      const nodeId = card.dataset.nodeId;
      showNodeDetail(nodeId);
    }
  });
  
  // 任务列表点击
  $('questList').addEventListener('click', (e) => {
    const card = e.target.closest('.quest-card');
    if (card) {
      const nodeId = card.dataset.nodeId;
      showNodeDetail(nodeId);
    }
  });
  
  // 快捷操作
  $('btnRevealAll').addEventListener('click', revealAll);
  $('btnHideAll').addEventListener('click', hideAll);
  $('btnRevealAdjacent').addEventListener('click', revealAdjacent);
  $('btnRefresh').addEventListener('click', requestSync);
  
  // 玩家位置操作
  $('btnClearPosition').addEventListener('click', clearPlayerPosition);
  $('btnFocusPlayer').addEventListener('click', () => {
    if (playerPosition) focusNode(playerPosition);
  });
  $('btnRevealFromPlayer').addEventListener('click', () => {
    if (playerPosition) {
      channel.postMessage({ type: 'REVEAL_ADJACENT_FROM', nodeId: playerPosition });
      addEventLog('reveal', `👁️ 从玩家位置揭示周围`);
    }
  });
  $('btnMovePlayer').addEventListener('click', () => {
    const nodeName = prompt('输入要移动到的节点名称或ID:');
    if (nodeName && mapData && mapData.nodes) {
      const node = mapData.nodes.find(n => 
        n.id === nodeName || 
        (n.name && n.name.toLowerCase() === nodeName.toLowerCase())
      );
      if (node) {
        setPlayerPosition(node.id);
      } else {
        alert('未找到该节点');
      }
    }
  });
  
  // 骰子 - 投掷按钮
  $('btnDiceRoll')?.addEventListener('click', () => {
    showDiceResult();
  });
  
  // 快捷预设按钮
  document.querySelectorAll('.dice-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const count = btn.dataset.count ? parseInt(btn.dataset.count, 10) : 1;
      const sides = btn.dataset.sides ? parseInt(btn.dataset.sides, 10) : 20;
      setDiceParams(count, sides, undefined);
      showDiceResult();
    });
  });
  
  // 清空历史
  $('btnDiceClear')?.addEventListener('click', () => {
    diceHistory = [];
    renderDiceHistory();
  });
  
  // 重置参数
  $('btnDiceReset')?.addEventListener('click', () => {
    resetDiceParams();
  });
  
  // 回车键投掷
  ['diceCount', 'diceSides', 'diceMod'].forEach(id => {
    $(id)?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        showDiceResult();
      }
    });
  });
  
  // 节点详情操作
  $('btnCloseDetail').addEventListener('click', closeNodeDetail);
  
  $('btnDetailReveal').addEventListener('click', () => {
    if (currentDetailNode) {
      if (currentDetailNode.discovered) {
        hideNode(currentDetailNode.id);
      } else {
        revealNode(currentDetailNode.id);
      }
    }
  });
  
  $('btnDetailFocus').addEventListener('click', () => {
    if (currentDetailNode) {
      focusNode(currentDetailNode.id);
    }
  });
  
  $('btnDetailSetPlayer').addEventListener('click', () => {
    if (currentDetailNode) {
      setPlayerPosition(currentDetailNode.id);
    }
  });
  
  $('btnDetailRevealAdj').addEventListener('click', () => {
    if (currentDetailNode) {
      channel.postMessage({ type: 'REVEAL_ADJACENT_FROM', nodeId: currentDetailNode.id });
      addEventLog('reveal', `👁️ 揭示 ${currentDetailNode.name || currentDetailNode.id} 的相邻节点`);
    }
  });
  
  // 点击详情面板外部关闭
  nodeDetailPanel.addEventListener('click', (e) => {
    if (e.target === nodeDetailPanel) {
      closeNodeDetail();
    }
  });
  
  // 批量操作按钮事件
  $('btnBatchReveal')?.addEventListener('click', batchReveal);
  $('btnBatchHide')?.addEventListener('click', batchHide);
  $('btnClearSelection')?.addEventListener('click', clearSelection);
  
  // 键盘快捷键
  document.addEventListener('keydown', (e) => {
    // ESC 关闭详情面板
    if (e.key === 'Escape') {
      closeNodeDetail();
      clearSelection();
    }
    // Ctrl+R 刷新同步
    if (e.ctrlKey && e.key === 'r') {
      e.preventDefault();
      requestSync();
    }
    // Ctrl+A 全选当前列表
    if (e.ctrlKey && e.key === 'a' && document.activeElement !== sessionNotes && document.activeElement !== nodeSearch) {
      e.preventDefault();
      if (mapData && mapData.nodes) {
        let nodes = [...mapData.nodes];
        if (currentFilter === 'hidden') {
          nodes = nodes.filter(n => !n.discovered);
        } else if (currentFilter === 'discovered') {
          nodes = nodes.filter(n => n.discovered);
        }
        if (searchQuery) {
          nodes = nodes.filter(n =>
            (n.name || '').toLowerCase().includes(searchQuery) ||
            (n.id || '').toLowerCase().includes(searchQuery)
          );
        }
        nodes.forEach(n => selectedNodes.add(n.id));
        updateBatchToolbar();
        renderNodeList();
      }
    }
  });
  
  // 窗口关闭通知
  window.addEventListener('beforeunload', () => {
    channel.postMessage({ type: 'CONSOLE_CLOSED' });
  });
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', initKPConsole);