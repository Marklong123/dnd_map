/**
 * DND 图谱地图 - 骰子工具模块
 * 支持骰子组叠加、Buff预设、优势/劣势、自定义预设
 */

const UIDice = (() => {
  const { $, showToast, makeDraggable } = window.AppUtils;
  
  // 当前骰子组列表
  let diceGroups = [];
  
  // 预设Buff配置
  const BUFF_PRESETS = {
    guidance: { count: 1, sides: 4, mod: 0, label: '神导术' },
    bless: { count: 1, sides: 4, mod: 0, label: '祝福术' },
    bardic: { count: 1, sides: 6, mod: 0, label: '激励D6' },
    bardic8: { count: 1, sides: 8, mod: 0, label: '激励D8' },
    bardic10: { count: 1, sides: 10, mod: 0, label: '激励D10' },
    bardic12: { count: 1, sides: 12, mod: 0, label: '激励D12' }
  };
  
  // 自定义预设存储键
  const CUSTOM_PRESETS_KEY = 'dnd_dice_custom_presets';
  
  // 获取自定义预设
  function getCustomPresets() {
    try {
      const data = localStorage.getItem(CUSTOM_PRESETS_KEY);
      return data ? JSON.parse(data) : {};
    } catch(e) {
      return {};
    }
  }
  
  // 保存自定义预设
  function saveCustomPresets(presets) {
    try {
      localStorage.setItem(CUSTOM_PRESETS_KEY, JSON.stringify(presets));
    } catch(e) {
      console.error('保存自定义预设失败', e);
    }
  }
  
  // 生成唯一ID
  function genId() {
    return 'dice_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
  }
  
  // 添加骰子组
  function addDiceGroup(count = 1, sides = 20, mod = 0, label = '') {
    const group = {
      id: genId(),
      count: Math.max(1, Math.min(50, count)),
      sides: Math.max(2, Math.min(1000, sides)),
      mod: mod,
      label: label
    };
    diceGroups.push(group);
    renderDiceGroups();
    return group;
  }
  
  // 移除骰子组
  function removeDiceGroup(id) {
    diceGroups = diceGroups.filter(g => g.id !== id);
    renderDiceGroups();
  }
  
  // 清空所有骰子组
  function clearDiceGroups() {
    diceGroups = [];
    renderDiceGroups();
  }
  
  // 渲染骰子组列表
  function renderDiceGroups() {
    const container = $('diceGroups');
    if (!container) return;
    
    if (diceGroups.length === 0) {
      container.innerHTML = '<div class="dice-groups-empty">点击下方按钮添加骰子，或使用快捷骰</div>';
      return;
    }
    
    container.innerHTML = diceGroups.map(g => `
      <div class="dice-group" data-id="${g.id}">
        <input type="number" class="dice-count" value="${g.count}" min="1" max="50" title="骰子数量"/>
        <span class="dice-d">D</span>
        <input type="number" class="dice-sides" value="${g.sides}" min="2" max="1000" title="骰子面数"/>
        <span class="dice-op">+</span>
        <input type="number" class="dice-mod" value="${g.mod}" title="修正值"/>
        ${g.label ? `<span class="dice-label" title="${g.label}">${g.label}</span>` : ''}
        <button class="btn-remove-dice" title="移除此骰子组">×</button>
      </div>
    `).join('');
    
    // 绑定事件
    container.querySelectorAll('.dice-group').forEach(el => {
      const id = el.dataset.id;
      
      el.querySelector('.dice-count')?.addEventListener('input', (e) => {
        const group = diceGroups.find(g => g.id === id);
        if (group) group.count = Math.max(1, Math.min(50, parseInt(e.target.value) || 1));
      });
      
      el.querySelector('.dice-sides')?.addEventListener('input', (e) => {
        const group = diceGroups.find(g => g.id === id);
        if (group) group.sides = Math.max(2, Math.min(1000, parseInt(e.target.value) || 20));
      });
      
      el.querySelector('.dice-mod')?.addEventListener('input', (e) => {
        const group = diceGroups.find(g => g.id === id);
        if (group) group.mod = parseInt(e.target.value) || 0;
      });
      
      el.querySelector('.btn-remove-dice')?.addEventListener('click', () => {
        removeDiceGroup(id);
      });
    });
  }
  
  // 投掷单个骰子组
  function rollGroup(group) {
    const rolls = [];
    for (let i = 0; i < group.count; i++) {
      rolls.push(Math.floor(Math.random() * group.sides) + 1);
    }
    return {
      ...group,
      rolls,
      sum: rolls.reduce((a, b) => a + b, 0),
      total: rolls.reduce((a, b) => a + b, 0) + group.mod
    };
  }
  
  // 投掷所有骰子组
  function rollAll() {
    if (diceGroups.length === 0) {
      showToast('请先添加骰子', 'warning');
      return null;
    }
    
    const advantage = document.querySelector('input[name="diceAdvantage"]:checked')?.value || 'normal';
    
    // 检查是否有D20骰子用于优势/劣势
    const hasD20 = diceGroups.some(g => g.sides === 20 && g.count === 1);
    
    let results = [];
    let advantageInfo = null;
    
    if (advantage !== 'normal' && hasD20) {
      // 优势/劣势：对第一个1D20投两次
      const d20GroupIndex = diceGroups.findIndex(g => g.sides === 20 && g.count === 1);
      
      const roll1 = rollGroup(diceGroups[d20GroupIndex]);
      const roll2 = rollGroup(diceGroups[d20GroupIndex]);
      
      const kept = advantage === 'advantage' 
        ? (roll1.sum >= roll2.sum ? roll1 : roll2)
        : (roll1.sum <= roll2.sum ? roll1 : roll2);
      const discarded = kept === roll1 ? roll2 : roll1;
      
      advantageInfo = {
        type: advantage,
        roll1: roll1.sum,
        roll2: roll2.sum,
        kept: kept.sum,
        discarded: discarded.sum
      };
      
      // 用保留的结果替换
      results = diceGroups.map((g, i) => {
        if (i === d20GroupIndex) return kept;
        return rollGroup(g);
      });
    } else {
      results = diceGroups.map(g => rollGroup(g));
    }
    
    // 计算总和
    const grandTotal = results.reduce((sum, r) => sum + r.total, 0);
    
    // 检查是否暴击（1D20且结果为20）或大失败（1D20且结果为1）
    const d20Result = results.find(r => r.sides === 20 && r.count === 1);
    let critStatus = 'normal';
    if (d20Result) {
      if (d20Result.rolls[0] === 20) critStatus = 'crit';
      else if (d20Result.rolls[0] === 1) critStatus = 'fail';
    }
    
    return {
      results,
      grandTotal,
      critStatus,
      advantageInfo,
      timestamp: new Date()
    };
  }
  
  // 生成公式字符串
  function getFormulaString() {
    if (diceGroups.length === 0) return '';
    
    return diceGroups.map(g => {
      let s = `${g.count}D${g.sides}`;
      if (g.mod > 0) s += `+${g.mod}`;
      else if (g.mod < 0) s += `${g.mod}`;
      if (g.label) s += `(${g.label})`;
      return s;
    }).join(' + ');
  }
  
  // 显示投掷结果
  function displayResult(rollResult) {
    const out = $('diceOut');
    if (!out || !rollResult) return;
    
    const { results, grandTotal, critStatus, advantageInfo } = rollResult;
    
    // 构建分解显示
    const breakdown = results.map(r => {
      const rollsHtml = r.rolls.map(v => {
        let cls = 'roll-value';
        if (r.sides >= 4 && v === r.sides) cls += ' roll-max';
        if (v === 1) cls += ' roll-min';
        return `<span class="${cls}">${v}</span>`;
      }).join(', ');
      
      let label = `${r.count}D${r.sides}`;
      if (r.label) label = r.label;
      
      return `<span class="roll-group">${label}: [${rollsHtml}]${r.mod !== 0 ? (r.mod > 0 ? '+' : '') + r.mod : ''} = ${r.total}</span>`;
    }).join(' ');
    
    let html = `
      <div class="dice-result-total">${grandTotal}</div>
      <div class="dice-result-formula">${getFormulaString()}</div>
      <div class="dice-result-breakdown">${breakdown}</div>
    `;
    
    if (advantageInfo) {
      html += `
        <div class="dice-result-advantage">
          ${advantageInfo.type === 'advantage' ? '⬆️ 优势' : '⬇️ 劣势'}:
          <span class="kept">${advantageInfo.kept}</span> /
          <span class="discarded">${advantageInfo.discarded}</span>
        </div>
      `;
    }
    
    out.innerHTML = html;
    out.className = 'dice-result ' + critStatus;
    out.style.display = 'block';
    
    // 添加到历史
    addToHistory(rollResult);
  }
  
  // 添加到历史记录
  function addToHistory(rollResult) {
    const hist = $('diceHist');
    if (!hist) return;
    
    const { grandTotal, critStatus, timestamp } = rollResult;
    const formula = getFormulaString();
    const time = timestamp.toLocaleTimeString();
    
    const item = document.createElement('div');
    item.className = 'dice-history-item ' + critStatus;
    item.innerHTML = `
      <span class="hist-time">${time}</span>
      <span class="hist-formula">${formula}</span>
      <span class="hist-result">→ ${grandTotal}</span>
    `;
    
    hist.insertBefore(item, hist.firstChild);
    
    // 限制历史记录数量
    while (hist.children.length > 50) {
      hist.removeChild(hist.lastChild);
    }
  }
  
  // 清空历史记录
  function clearHistory() {
    const hist = $('diceHist');
    if (hist) hist.innerHTML = '';
    
    const out = $('diceOut');
    if (out) {
      out.style.display = 'none';
      out.innerHTML = '';
    }
  }
  
  // 渲染自定义预设列表
  function renderCustomPresets() {
    const container = $('diceCustomPresetList');
    if (!container) return;
    
    const presets = getCustomPresets();
    const names = Object.keys(presets);
    
    if (names.length === 0) {
      container.innerHTML = '<span style="color:var(--ink-muted);font-size:11px;">暂无自定义预设</span>';
      return;
    }
    
    container.innerHTML = names.map(name => `
      <div class="dice-custom-preset-item" data-preset="${name}">
        <span class="preset-name">${name}</span>
        <span class="preset-delete" title="删除预设">×</span>
      </div>
    `).join('');
    
    // 绑定事件
    container.querySelectorAll('.dice-custom-preset-item').forEach(el => {
      const name = el.dataset.preset;
      
      el.querySelector('.preset-name')?.addEventListener('click', () => {
        loadCustomPreset(name);
      });
      
      el.querySelector('.preset-delete')?.addEventListener('click', (e) => {
        e.stopPropagation();
        deleteCustomPreset(name);
      });
    });
  }
  
  // 保存当前骰子组为自定义预设
  function saveCurrentAsPreset() {
    const nameInput = $('dicePresetName');
    const name = nameInput?.value?.trim();
    
    if (!name) {
      showToast('请输入预设名称', 'warning');
      return;
    }
    
    if (diceGroups.length === 0) {
      showToast('请先添加骰子', 'warning');
      return;
    }
    
    const presets = getCustomPresets();
    presets[name] = diceGroups.map(g => ({
      count: g.count,
      sides: g.sides,
      mod: g.mod,
      label: g.label
    }));
    
    saveCustomPresets(presets);
    renderCustomPresets();
    
    if (nameInput) nameInput.value = '';
    showToast(`预设「${name}」已保存`, 'success');
  }
  
  // 加载自定义预设
  function loadCustomPreset(name) {
    const presets = getCustomPresets();
    const preset = presets[name];
    
    if (!preset) {
      showToast('预设不存在', 'error');
      return;
    }
    
    clearDiceGroups();
    preset.forEach(g => addDiceGroup(g.count, g.sides, g.mod, g.label));
    showToast(`已加载预设「${name}」`, 'success');
  }
  
  // 删除自定义预设
  function deleteCustomPreset(name) {
    if (!confirm(`确定删除预设「${name}」？`)) return;
    
    const presets = getCustomPresets();
    delete presets[name];
    saveCustomPresets(presets);
    renderCustomPresets();
    showToast(`预设「${name}」已删除`, 'info');
  }
  
  // 绑定所有事件
  function bindEvents() {
    // 添加骰子组按钮
    $('btnAddDiceGroup')?.addEventListener('click', () => {
      addDiceGroup(1, 20, 0, '');
    });
    
    // 清空骰子组按钮
    $('btnClearDiceGroups')?.addEventListener('click', () => {
      clearDiceGroups();
    });
    
    // 投掷按钮
    $('btnDiceRoll')?.addEventListener('click', () => {
      const result = rollAll();
      if (result) displayResult(result);
    });
    
    // 清空记录按钮
    $('btnDiceClear')?.addEventListener('click', clearHistory);
    $('btnDiceHistoryClear')?.addEventListener('click', clearHistory);
    
    // 关闭按钮
    $('btnDiceClose')?.addEventListener('click', () => {
      const diceFloat = $('diceFloat');
      if (diceFloat) diceFloat.style.display = 'none';
    });
    
    // 预设Buff按钮
    document.querySelectorAll('.dice-preset-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.preset;
        const config = BUFF_PRESETS[preset];
        if (config) {
          addDiceGroup(config.count, config.sides, config.mod, config.label);
        }
      });
    });
    
    // 快捷骰子按钮
    document.querySelectorAll('.dice-quick-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const diceStr = btn.dataset.dice;
        const match = diceStr.match(/(\d+)d(\d+)/i);
        if (match) {
          const count = parseInt(match[1]);
          const sides = parseInt(match[2]);
          addDiceGroup(count, sides, 0, '');
        }
      });
    });
    
    // 保存自定义预设按钮
    $('btnSaveDicePreset')?.addEventListener('click', saveCurrentAsPreset);
    
    // 拖动支持
    const diceFloat = $('diceFloat');
    const diceFloatHeader = $('diceFloatHeader');
    if (diceFloat && diceFloatHeader) {
      makeDraggable(diceFloat, diceFloatHeader, null, true);
    }
  }
  
  // 打开骰子面板
  function open() {
    const diceFloat = $('diceFloat');
    if (diceFloat) {
      if (diceFloat.style.display === 'block') {
        diceFloat.style.display = 'none';
      } else {
        diceFloat.style.display = 'block';
        // 如果没有骰子组，添加默认的1D20
        if (diceGroups.length === 0) {
          addDiceGroup(1, 20, 0, '');
        }
      }
    }
  }
  
  // 初始化
  function init() {
    bindEvents();
    renderDiceGroups();
    renderCustomPresets();
    console.log('[UIDice] 骰子工具模块已初始化');
  }
  
  return {
    init,
    open,
    addDiceGroup,
    clearDiceGroups,
    rollAll
  };
})();

window.UIDice = UIDice;