/**
 * DND 图谱地图 - 任务编辑器UI模块
 * 处理任务编辑器、NPC显示和任务链显示
 */

const UIQuestEditor = (() => {
  const { $, showToast, makeDraggable } = window.AppUtils;
  
  // ============================================
  // 任务编辑器
  // ============================================
  
  // 绑定任务线编辑器控制
  function bindQuestEditorControls() {
    const { MapData, Generators } = window;
    
    // 打开编辑器
    $('btnEditQuestlines')?.addEventListener("click", () => {
      if (!MapData.currentQuestlines) {
        showToast("没有可编辑的任务线，请先生成任务线", "warning");
        return;
      }
      window.UIHandlers?.closeAllPanels();
      populateQuestEditor(MapData.currentQuestlines);
      window.UIHandlers?.showPopup($('questEditWin'));
    });
    
    $('btnQuestEditClose')?.addEventListener("click", () => { 
      window.UIHandlers?.hidePopup($('questEditWin')); 
    });
    
    $('btnQuestEditSave')?.addEventListener("click", () => {
      const newQl = collectQuestEditorData();
      MapData.currentQuestlines = newQl;
      Generators.renderQuestlinePreview(newQl);
      window.UIHandlers?.hidePopup($('questEditWin'));
      showToast("任务线已更新", "success");
      MapData.saveAll();
    });
    
    $('btnAddMainStage')?.addEventListener("click", addMainStage);
    $('btnAddSideQuest')?.addEventListener("click", addSideQuest);
    
    setupQuestEditorEvents();
    
    const questEditWin = $('questEditWin');
    const questEditHeader = $('questEditHeader');
    if (questEditWin && questEditHeader) {
      makeDraggable(questEditWin, questEditHeader, () => MapData.saveAll(), true);
    }
  }
  
  function populateQuestEditor(ql) {
    if (!ql) return;
    if ($('questEditTitle')) $('questEditTitle').value = ql.title || "";
    if ($('questEditMainName')) $('questEditMainName').value = ql.mainQuest?.name || "";
    if ($('questEditMainDesc')) $('questEditMainDesc').value = ql.mainQuest?.description || "";
    renderMainStagesEditor(ql.mainQuest?.stages || []);
    renderSideQuestsEditor(ql.sideQuests || []);
  }
  
  function escapeHtml(str) {
    return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  
  function renderMainStagesEditor(stages) {
    const container = $('questEditMainStages');
    if (!container) return;
    let html = '';
    stages.forEach((s, i) => {
      html += `<div class="quest-stage-item" data-index="${i}" style="background:rgba(45,138,45,0.08);border:1px solid rgba(45,138,45,0.3);border-radius:8px;padding:8px;margin-bottom:6px;">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
          <span style="font-weight:600;color:#2d8a2d;font-size:12px;">阶段 ${i+1}: ${s.id || ''}</span>
          <button class="btn-del-main-stage" data-index="${i}" style="padding:2px 8px;font-size:11px;background:#f8d7da;border-color:#dc3545;color:#721c24;">删除</button>
        </div>
        <input type="text" class="main-stage-name" data-index="${i}" value="${escapeHtml(s.name || '')}" placeholder="阶段名称" style="margin-bottom:4px;"/>
        <textarea class="main-stage-desc" data-index="${i}" placeholder="阶段描述" style="min-height:40px;margin-bottom:4px;">${escapeHtml(s.description || '')}</textarea>
        <div class="row">
          <input type="text" class="main-stage-location" data-index="${i}" value="${escapeHtml(s.location || '')}" placeholder="建议地点类型"/>
          <input type="text" class="main-stage-secrets" data-index="${i}" value="${escapeHtml(s.secrets || '')}" placeholder="GM秘密信息"/>
        </div>
      </div>`;
    });
    container.innerHTML = html || '<div class="tiny" style="color:#8b7355;padding:10px;">暂无阶段，点击"添加阶段"创建</div>';
  }
  
  function renderSideStagesHtml(stages, sqIndex) {
    if (!stages.length) return '<div class="tiny" style="color:#8b7355;padding:4px;">暂无阶段</div>';
    return stages.map((s, j) => `<div class="side-stage-item" data-sq="${sqIndex}" data-stage="${j}" style="background:rgba(251,191,36,0.06);border:1px solid rgba(251,191,36,0.25);border-radius:6px;padding:6px;margin-bottom:4px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
        <span style="font-size:11px;color:#a16207;">阶段 ${j+1}</span>
        <button class="btn-del-side-stage" data-sq="${sqIndex}" data-stage="${j}" style="padding:1px 6px;font-size:10px;background:#f8d7da;border-color:#dc3545;color:#721c24;">删</button>
      </div>
      <input type="text" class="side-stage-name" data-sq="${sqIndex}" data-stage="${j}" value="${escapeHtml(s.name || '')}" placeholder="阶段名称" style="margin-bottom:2px;font-size:12px;padding:6px;"/>
      <input type="text" class="side-stage-location" data-sq="${sqIndex}" data-stage="${j}" value="${escapeHtml(s.location || '')}" placeholder="建议地点" style="font-size:12px;padding:6px;"/>
    </div>`).join('');
  }
  
  function renderSideQuestsEditor(sideQuests) {
    const container = $('questEditSideQuests');
    if (!container) return;
    let html = '';
    sideQuests.forEach((sq, i) => {
      html += `<details class="detailsBox" style="margin-bottom:8px;background:rgba(251,191,36,0.08);border-color:rgba(251,191,36,0.4);" open>
        <summary style="color:#a16207;display:flex;justify-content:space-between;align-items:center;">
          <span>支线 ${i+1}: ${escapeHtml(sq.name || '未命名')}</span>
          <button class="btn-del-side-quest" data-index="${i}" style="padding:2px 8px;font-size:11px;background:#f8d7da;border-color:#dc3545;color:#721c24;" onclick="event.stopPropagation();">删除支线</button>
        </summary>
        <div style="margin-top:8px;">
          <input type="text" class="side-quest-name" data-index="${i}" value="${escapeHtml(sq.name || '')}" placeholder="支线名称" style="margin-bottom:4px;"/>
          <textarea class="side-quest-desc" data-index="${i}" placeholder="支线描述" style="min-height:40px;margin-bottom:4px;">${escapeHtml(sq.description || '')}</textarea>
          <div style="display:flex;justify-content:space-between;align-items:center;margin:6px 0;">
            <span class="tiny" style="color:#a16207;">支线阶段</span>
            <button class="btn-add-side-stage" data-index="${i}" style="padding:2px 8px;font-size:11px;">+ 阶段</button>
          </div>
          <div class="side-stages-container" data-sq-index="${i}">
            ${renderSideStagesHtml(sq.stages || [], i)}
          </div>
        </div>
      </details>`;
    });
    container.innerHTML = html || '<div class="tiny" style="color:#8b7355;padding:10px;">暂无支线，点击"添加支线"创建</div>';
  }
  
  function collectQuestEditorData() {
    const ql = {
      title: $('questEditTitle')?.value?.trim() || "战役",
      mainQuest: {
        name: $('questEditMainName')?.value?.trim() || "主线",
        description: $('questEditMainDesc')?.value?.trim() || "",
        stages: []
      },
      sideQuests: []
    };
    
    document.querySelectorAll('.main-stage-name').forEach((input, i) => {
      const desc = document.querySelector(`.main-stage-desc[data-index="${i}"]`)?.value || '';
      const location = document.querySelector(`.main-stage-location[data-index="${i}"]`)?.value || '';
      const secrets = document.querySelector(`.main-stage-secrets[data-index="${i}"]`)?.value || '';
      ql.mainQuest.stages.push({
        id: `main_${i+1}`,
        name: input.value?.trim() || `阶段${i+1}`,
        description: desc.trim(),
        location: location.trim(),
        secrets: secrets.trim(),
        objectives: []
      });
    });
    
    document.querySelectorAll('.side-quest-name').forEach((input, i) => {
      const desc = document.querySelector(`.side-quest-desc[data-index="${i}"]`)?.value || '';
      const sq = {
        name: input.value?.trim() || `支线${i+1}`,
        description: desc.trim(),
        stages: [],
        subSideQuests: []
      };
      
      document.querySelectorAll(`.side-stage-name[data-sq="${i}"]`).forEach((stageInput, j) => {
        const loc = document.querySelector(`.side-stage-location[data-sq="${i}"][data-stage="${j}"]`)?.value || '';
        sq.stages.push({
          id: `side${i+1}_${j+1}`,
          name: stageInput.value?.trim() || `阶段${j+1}`,
          description: '',
          location: loc.trim(),
          objectives: [],
          secrets: ''
        });
      });
      
      ql.sideQuests.push(sq);
    });
    
    return ql;
  }
  
  function addMainStage() {
    const { MapData } = window;
    if (!MapData.currentQuestlines) {
      MapData.currentQuestlines = { title: "", mainQuest: { name: "", description: "", stages: [] }, sideQuests: [] };
    }
    if (!MapData.currentQuestlines.mainQuest) {
      MapData.currentQuestlines.mainQuest = { name: "", description: "", stages: [] };
    }
    if (!MapData.currentQuestlines.mainQuest.stages) {
      MapData.currentQuestlines.mainQuest.stages = [];
    }
    
    const idx = MapData.currentQuestlines.mainQuest.stages.length + 1;
    MapData.currentQuestlines.mainQuest.stages.push({
      id: `main_${idx}`,
      name: `新阶段 ${idx}`,
      description: "",
      location: "",
      objectives: [],
      secrets: ""
    });
    renderMainStagesEditor(MapData.currentQuestlines.mainQuest.stages);
  }
  
  function addSideQuest() {
    const { MapData } = window;
    if (!MapData.currentQuestlines) {
      MapData.currentQuestlines = { title: "", mainQuest: { name: "", description: "", stages: [] }, sideQuests: [] };
    }
    if (!MapData.currentQuestlines.sideQuests) {
      MapData.currentQuestlines.sideQuests = [];
    }
    
    const idx = MapData.currentQuestlines.sideQuests.length + 1;
    MapData.currentQuestlines.sideQuests.push({
      name: `新支线 ${idx}`,
      description: "",
      stages: [{ id: `side${idx}_1`, name: "阶段1", description: "", location: "", objectives: [], secrets: "" }],
      subSideQuests: []
    });
    renderSideQuestsEditor(MapData.currentQuestlines.sideQuests);
  }
  
  function setupQuestEditorEvents() {
    const { MapData } = window;
    
    $('questEditMainStages')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.btn-del-main-stage');
      if (btn) {
        const idx = parseInt(btn.dataset.index, 10);
        if (!confirm(`确定删除主线阶段 ${idx + 1}？`)) return;
        MapData.currentQuestlines.mainQuest.stages.splice(idx, 1);
        renderMainStagesEditor(MapData.currentQuestlines.mainQuest.stages);
      }
    });
    
    $('questEditSideQuests')?.addEventListener('click', (e) => {
      const delSq = e.target.closest('.btn-del-side-quest');
      if (delSq) {
        const idx = parseInt(delSq.dataset.index, 10);
        if (!confirm(`确定删除支线任务 ${idx + 1}？`)) return;
        MapData.currentQuestlines.sideQuests.splice(idx, 1);
        renderSideQuestsEditor(MapData.currentQuestlines.sideQuests);
        return;
      }
      
      const addStage = e.target.closest('.btn-add-side-stage');
      if (addStage) {
        const idx = parseInt(addStage.dataset.index, 10);
        const sq = MapData.currentQuestlines.sideQuests[idx];
        if (!sq.stages) sq.stages = [];
        const stageIdx = sq.stages.length + 1;
        sq.stages.push({
          id: `side${idx+1}_${stageIdx}`,
          name: `阶段${stageIdx}`,
          description: "",
          location: "",
          objectives: [],
          secrets: ""
        });
        const container = document.querySelector(`.side-stages-container[data-sq-index="${idx}"]`);
        if (container) container.innerHTML = renderSideStagesHtml(sq.stages, idx);
        return;
      }
      
      const delStage = e.target.closest('.btn-del-side-stage');
      if (delStage) {
        const sqIdx = parseInt(delStage.dataset.sq, 10);
        const stageIdx = parseInt(delStage.dataset.stage, 10);
        MapData.currentQuestlines.sideQuests[sqIdx].stages.splice(stageIdx, 1);
        const container = document.querySelector(`.side-stages-container[data-sq-index="${sqIdx}"]`);
        if (container) container.innerHTML = renderSideStagesHtml(MapData.currentQuestlines.sideQuests[sqIdx].stages, sqIdx);
      }
    });
  }
  
  // ============================================
  // NPC显示
  // ============================================
  
  // 显示NPC详情
  function showNPCDetail(npcId) {
    const { MapData } = window;
    const npcs = MapData.mapData?.npcs || [];
    const npc = npcs.find(n => n.id === npcId);
    
    if (!npc) {
      showToast("找不到该NPC信息", "warning");
      return;
    }
    
    // 获取该NPC参与的任务
    const chains = MapData.mapData?.detailedQuestChains || [];
    const relatedQuests = [];
    
    for (const chain of chains) {
      // 检查是否是任务发布者
      if (chain.questGiverId === npcId || chain.questGiver === npc.name) {
        relatedQuests.push({ chainName: chain.name, role: '任务发布者', type: chain.type });
      }
      
      // 检查任务步骤中是否涉及
      for (const step of (chain.steps || [])) {
        const involved = step.npcsInvolved || [];
        const found = involved.find(n => n.npcId === npcId || n.npcName === npc.name);
        if (found) {
          relatedQuests.push({ chainName: chain.name, stepName: step.name, role: found.role || '相关NPC', type: chain.type });
        }
      }
    }
    
    const attitudeColors = { 'friendly': '#2d8a2d', 'neutral': '#a16207', 'hostile': '#dc3545' };
    const attitudeLabels = { 'friendly': '友善', 'neutral': '中立', 'hostile': '敌对' };
    const attColor = attitudeColors[npc.attitude] || attitudeColors['neutral'];
    const attLabel = attitudeLabels[npc.attitude] || '中立';
    
    // 创建详情弹窗
    const modal = document.createElement('div');
    modal.className = 'npc-detail-float';
    modal.style.cssText = 'position:fixed;top:100px;left:50%;transform:translateX(-50%);z-index:3000;width:420px;max-width:90vw;max-height:80vh;overflow-y:auto;background:#fffaf5;border:2px solid #8b7355;border-radius:12px;box-shadow:0 8px 32px rgba(0,0,0,0.2);';
    modal.innerHTML = `
      <div class="npc-detail-header" style="display:flex;align-items:center;padding:12px 16px;background:#f5e6d3;border-bottom:1px solid #d4c4a8;cursor:move;border-radius:10px 10px 0 0;">
        <span style="font-size:16px;font-weight:700;color:#3d2914;">${npc.name}</span>
        <span style="font-size:12px;color:#8b7355;margin-left:8px;">${npc.title || npc.class || ''}</span>
        <span style="font-size:11px;color:${attColor};border:1px solid ${attColor};border-radius:4px;padding:2px 8px;margin-left:auto;">${attLabel}</span>
        <button class="btn-view-sheet" style="margin-left:8px;padding:4px 10px;font-size:11px;background:#4a7a9a;border:none;color:#fff;border-radius:4px;cursor:pointer;" data-npc-id="${npc.id}" data-nodrag>📋 面板</button>
        <button style="margin-left:8px;padding:4px 12px;" data-nodrag>✕</button>
      </div>
      <div class="npc-detail-body" style="padding:16px;font-size:13px;">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px;">
          <div><span style="color:#8b7355;">种族:</span> ${npc.race || npc.nationality || '未知'}</div>
          <div><span style="color:#8b7355;">阵营:</span> ${npc.alignment || npc.moralTendency || 'N'}</div>
          <div><span style="color:#8b7355;">位置:</span> 📍${npc.location || '未知'}</div>
          <div><span style="color:#8b7355;">等级:</span> Lv.${npc.stats?.level || 1}</div>
        </div>
        
        <div style="margin-bottom:8px;">
          <div style="font-weight:600;color:#4a3728;margin-bottom:4px;">外貌</div>
          <div style="font-size:12px;color:#3d2914;">${npc.appearance || '无描述'}</div>
        </div>
        
        <div style="margin-bottom:8px;">
          <div style="font-weight:600;color:#4a3728;margin-bottom:4px;">性格</div>
          <div style="font-size:12px;color:#3d2914;">${npc.personality || '无描述'}</div>
        </div>
        
        <div style="margin-bottom:8px;">
          <div style="font-weight:600;color:#4a3728;margin-bottom:4px;">动机</div>
          <div style="font-size:12px;color:#3d2914;">${npc.motivation || '无描述'}</div>
        </div>
        
        <details style="margin-bottom:8px;">
          <summary style="font-weight:600;color:#dc3545;cursor:pointer;">🔒 秘密（GM专用）</summary>
          <div style="font-size:12px;color:#721c24;padding:8px;background:rgba(220,53,69,0.1);border-radius:4px;margin-top:4px;">
            ${npc.secret || '无秘密'}
          </div>
        </details>
        
        ${npc.services?.length ? `
          <div style="margin-bottom:8px;">
            <div style="font-weight:600;color:#2d8a2d;margin-bottom:4px;">🛠️ 提供的服务</div>
            <div style="font-size:12px;color:#3d2914;">${npc.services.join(', ')}</div>
          </div>
        ` : ''}
        
        ${npc.questHooks?.length ? `
          <div style="margin-bottom:8px;">
            <div style="font-weight:600;color:#60a5fa;margin-bottom:4px;">💡 任务线索</div>
            <div style="font-size:12px;color:#3d2914;">${npc.questHooks.join(', ')}</div>
          </div>
        ` : ''}
        
        ${relatedQuests.length ? `
          <div style="margin-top:12px;padding-top:8px;border-top:1px solid #d4c4a8;">
            <div style="font-weight:600;color:#4a3728;margin-bottom:6px;">📋 相关任务</div>
            ${relatedQuests.map(q => {
              const isMain = q.type === 'main';
              const color = isMain ? '#2d8a2d' : '#fbbf24';
              return `<div style="font-size:12px;padding:4px 8px;background:${isMain ? 'rgba(45,138,45,0.1)' : 'rgba(251,191,36,0.1)'};border-radius:4px;margin-bottom:4px;">
                <span style="color:${color};font-weight:600;">${isMain ? '▶' : '◇'}</span>
                ${q.chainName}${q.stepName ? ` - ${q.stepName}` : ''}
                <span style="color:#8b7355;">(${q.role})</span>
              </div>`;
            }).join('')}
          </div>
        ` : ''}
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // 绑定关闭按钮
    const closeBtn = modal.querySelector('button:not(.btn-view-sheet)[data-nodrag]');
    if (closeBtn) {
      closeBtn.addEventListener('click', () => modal.remove());
    }
    
    // 绑定查看面板按钮
    const sheetBtn = modal.querySelector('.btn-view-sheet');
    if (sheetBtn) {
      sheetBtn.addEventListener('click', () => {
        showNPCSheet(npc.id);
      });
    }
    
    // 为NPC详情弹窗添加拖动功能
    const header = modal.querySelector('.npc-detail-header');
    if (header) {
      makeDraggable(modal, header, () => {}, true);
    }
  }
  
  /**
   * 显示NPC角色卡面板悬浮窗
   * @param {string} npcId - NPC ID
   */
  function showNPCSheet(npcId) {
    const { MapData, GenNPC } = window;
    const npcs = MapData.mapData?.npcs || [];
    const npc = npcs.find(n => n.id === npcId);
    
    if (!npc) {
      showToast("找不到该NPC信息", "warning");
      return;
    }
    
    // 获取当前规则系统
    const ruleSystem = $('ruleSystem')?.value || 'dnd5e';
    
    // 生成角色卡HTML
    const sheetHTML = GenNPC.generateNPCSheetHTML(npc, ruleSystem);
    
    // 移除已存在的NPC面板
    const existingSheet = document.getElementById('npcSheetFloat');
    if (existingSheet) {
      existingSheet.remove();
    }
    
    // 创建悬浮窗
    const modal = document.createElement('div');
    modal.id = 'npcSheetFloat';
    modal.className = 'npc-sheet-float';
    modal.innerHTML = `
      <div class="npc-sheet-header" id="npcSheetHeader">
        <span class="sheet-header-icon">📋</span>
        <span class="sheet-header-title">NPC角色卡</span>
        <span class="sheet-header-rule">${getRuleSystemLabel(ruleSystem)}</span>
        <button class="sheet-close-btn" id="btnNpcSheetClose">✕</button>
      </div>
      <div class="npc-sheet-body">
        ${sheetHTML}
      </div>
    `;
    
    document.body.appendChild(modal);
    
    // 绑定关闭按钮
    $('btnNpcSheetClose')?.addEventListener('click', () => {
      modal.remove();
    });
    
    // 添加拖动功能
    const header = $('npcSheetHeader');
    if (header) {
      makeDraggable(modal, header, () => {}, true);
    }
  }
  
  /**
   * 获取规则系统标签
   */
  function getRuleSystemLabel(ruleSystem) {
    const labels = {
      'dnd5e': 'D&D 5e',
      'coc7': 'COC 7版',
      'coc6': 'COC 6版',
      'pf2e': 'PF 2e',
      'custom': '自定义'
    };
    return labels[ruleSystem] || ruleSystem;
  }
  
  // 显示NPC列表弹窗
  function showNPCListPopup() {
    const { MapData } = window;
    const npcs = MapData.mapData?.npcs || [];
    
    const npcListWin = $('npcListWin');
    const npcListCount = $('npcListCount');
    const npcListContent = $('npcListContent');
    
    if (!npcListWin) return;
    
    if (npcListCount) npcListCount.textContent = `${npcs.length}人`;
    
    if (!npcs.length) {
      if (npcListContent) npcListContent.innerHTML = '<div class="tiny" style="color:#8b7355;padding:20px;text-align:center;">暂无NPC数据，请先生成NPC</div>';
    } else {
      const attitudeColors = { 'friendly': '#2d8a2d', 'neutral': '#a16207', 'hostile': '#dc3545' };
      const attitudeLabels = { 'friendly': '友善', 'neutral': '中立', 'hostile': '敌对' };
      
      let html = '';
      npcs.forEach(npc => {
        const attColor = attitudeColors[npc.attitude] || attitudeColors['neutral'];
        const attLabel = attitudeLabels[npc.attitude] || '中立';
        
        html += `<div class="npc-list-item" style="background:rgba(0,0,0,0.05);border-radius:8px;padding:12px;margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:6px;">
            <div style="display:flex;align-items:center;gap:8px;">
              <span style="font-weight:600;color:#3d2914;font-size:14px;">${npc.name}</span>
              <span style="font-weight:400;color:#8b7355;font-size:12px;">${npc.title || npc.class || '未知'}</span>
              <button class="btn-view-npc-sheet" data-npc-id="${npc.id}" style="padding:2px 8px;font-size:10px;background:#4a7a9a;border:none;color:#fff;border-radius:4px;cursor:pointer;">📋 查看面板</button>
            </div>
            <span style="font-size:10px;color:${attColor};border:1px solid ${attColor};border-radius:4px;padding:2px 6px;">${attLabel}</span>
          </div>
          <div style="font-size:12px;color:#6d5a45;margin-bottom:4px;">
            📍 ${npc.location || '未知位置'} | ${npc.race || npc.nationality || '未知种族'} | ${npc.alignment || npc.moralTendency || 'N'}
          </div>
          <div style="font-size:12px;color:#4a3728;margin-bottom:4px;">${npc.appearance || ''}</div>
          <div style="font-size:12px;color:#4a3728;margin-bottom:4px;">
            <span style="color:#6d5a45;">性格:</span> ${npc.personality || '未知'}
          </div>
          <div style="font-size:11px;color:#8b7355;font-style:italic;">动机: ${npc.motivation || '未知'}</div>
          ${npc.services?.length ? `<div style="font-size:11px;color:#2d8a2d;margin-top:4px;">🛠️ 服务: ${npc.services.join(', ')}</div>` : ''}
          ${npc.questHooks?.length ? `<div style="font-size:11px;color:#60a5fa;margin-top:4px;">💡 线索: ${npc.questHooks.join(', ')}</div>` : ''}
        </div>`;
      });
      if (npcListContent) npcListContent.innerHTML = html;
      
      // 绑定查看面板按钮事件
      npcListContent.querySelectorAll('.btn-view-npc-sheet').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const npcId = btn.dataset.npcId;
          if (npcId) {
            showNPCSheet(npcId);
          }
        });
      });
    }
    
    window.UIHandlers?.closeAllPanels();
    window.UIHandlers?.showPopup(npcListWin);
  }
  
  // ============================================
  // 任务链显示
  // ============================================
  
  // 显示任务链列表弹窗
  function showQuestChainListPopup() {
    const { MapData } = window;
    const chains = MapData.mapData?.detailedQuestChains || [];
    
    const questChainListWin = $('questChainListWin');
    const questChainListCount = $('questChainListCount');
    const questChainListContent = $('questChainListContent');
    
    if (!questChainListWin) return;
    
    if (questChainListCount) questChainListCount.textContent = `${chains.length}条`;
    
    if (!chains.length) {
      if (questChainListContent) questChainListContent.innerHTML = '<div style="color:#8b7355;padding:30px;text-align:center;font-size:14px;">暂无任务链数据<br><span style="font-size:12px;opacity:0.7;">请先在"任务"面板中生成任务链</span></div>';
    } else {
      let html = '';
      chains.forEach((chain, chainIndex) => {
        const rewards = chain.rewards || {};
        const rewardItems = [];
        if (rewards.gold) rewardItems.push(`<span style="color:#d4a020;">💰 ${rewards.gold}金币</span>`);
        if (rewards.xp) rewardItems.push(`<span style="color:#8b5cf6;">✨ ${rewards.xp}XP</span>`);
        if (rewards.items?.length) {
          const itemNames = rewards.items.map(i => typeof i === 'object' ? i.name : i).slice(0, 2);
          rewardItems.push(`<span style="color:#3b82f6;">📦 ${itemNames.join(', ')}${rewards.items.length > 2 ? '...' : ''}</span>`);
        }
        if (rewards.reputation) rewardItems.push(`<span style="color:#10b981;">🏆 ${rewards.reputation}</span>`);
        
        const isMain = chain.type === 'main';
        const bgColor = isMain ? 'linear-gradient(135deg, rgba(45,138,45,0.12) 0%, rgba(45,138,45,0.06) 100%)' : 'linear-gradient(135deg, rgba(251,191,36,0.12) 0%, rgba(251,191,36,0.06) 100%)';
        const borderColor = isMain ? '#2d8a2d' : '#d4a020';
        const typeIcon = isMain ? '⚔️' : '📜';
        const typeLabel = isMain ? '主线任务' : '支线任务';
        const titleColor = isMain ? '#1a5c1a' : '#8b6914';
        
        html += `
        <div style="background:${bgColor};border:2px solid ${borderColor};border-radius:12px;margin-bottom:16px;overflow:hidden;">
          <!-- 任务头部 -->
          <div style="padding:14px 16px;border-bottom:1px solid rgba(0,0,0,0.08);">
            <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
              <span style="font-size:22px;">${typeIcon}</span>
              <div style="flex:1;">
                <div style="font-size:16px;font-weight:700;color:${titleColor};line-height:1.3;">${chain.name}</div>
                <div style="font-size:12px;color:#6d5a45;margin-top:2px;">${typeLabel} · ${chain.steps?.length || 0}个步骤</div>
              </div>
              <span style="font-size:11px;padding:4px 10px;background:${isMain ? '#2d8a2d' : '#d4a020'};color:#fff;border-radius:20px;font-weight:600;">${chainIndex + 1}</span>
            </div>
            ${chain.description ? `<div style="font-size:13px;color:#4a3728;line-height:1.6;padding:8px 0;border-top:1px dashed rgba(0,0,0,0.1);margin-top:8px;">${chain.description}</div>` : ''}
          </div>
          
          <!-- 任务信息 -->
          <div style="padding:12px 16px;background:rgba(255,255,255,0.5);">
            ${chain.questGiver ? `<div style="font-size:13px;color:#4a3728;margin-bottom:8px;">👤 <strong>任务发布者:</strong> ${chain.questGiver}</div>` : ''}
            
            <!-- 奖励区块 -->
            ${rewardItems.length ? `
              <div style="background:rgba(0,0,0,0.04);border-radius:8px;padding:10px 12px;margin-bottom:10px;">
                <div style="font-size:11px;color:#6d5a45;margin-bottom:6px;font-weight:600;">🎁 完成奖励</div>
                <div style="display:flex;flex-wrap:wrap;gap:8px;font-size:13px;">
                  ${rewardItems.join('')}
                </div>
              </div>
            ` : ''}
            
            <!-- 任务步骤 -->
            ${chain.steps?.length ? `
              <div style="margin-top:10px;">
                <div style="font-size:12px;color:#6d5a45;margin-bottom:8px;font-weight:600;">📋 任务流程</div>
                <div style="display:flex;flex-direction:column;gap:6px;">
                  ${chain.steps.map((step, i) => `
                    <div style="display:flex;align-items:flex-start;gap:10px;padding:10px 12px;background:rgba(255,255,255,0.6);border-radius:8px;border-left:3px solid ${isMain ? '#2d8a2d' : '#d4a020'};">
                      <span style="min-width:24px;height:24px;display:flex;align-items:center;justify-content:center;background:${isMain ? '#2d8a2d' : '#d4a020'};color:#fff;border-radius:50%;font-size:12px;font-weight:700;">${i+1}</span>
                      <div style="flex:1;">
                        <div style="font-size:14px;font-weight:600;color:#3d2914;margin-bottom:2px;">${step.name}</div>
                        ${step.location ? `<div style="font-size:12px;color:#6d5a45;">📍 ${step.location}</div>` : ''}
                        ${step.description ? `<div style="font-size:12px;color:#5a4a38;margin-top:4px;line-height:1.5;">${step.description}</div>` : ''}
                      </div>
                    </div>
                  `).join('')}
                </div>
              </div>
            ` : ''}
            
            <!-- 结局 -->
            ${chain.endings?.length ? `
              <div style="margin-top:12px;padding-top:10px;border-top:1px dashed rgba(0,0,0,0.1);">
                <div style="font-size:12px;color:#6d5a45;margin-bottom:6px;font-weight:600;">🏁 可能结局 (${chain.endings.length}个)</div>
                <div style="display:flex;flex-wrap:wrap;gap:6px;">
                  ${chain.endings.map(ending => `
                    <span style="font-size:12px;padding:4px 10px;background:rgba(0,0,0,0.06);border-radius:6px;color:#4a3728;">${ending.name || ending}</span>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
        </div>`;
      });
      if (questChainListContent) questChainListContent.innerHTML = html;
    }
    
    window.UIHandlers?.closeAllPanels();
    window.UIHandlers?.showPopup(questChainListWin);
  }
  
  // 获取节点相关的任务步骤
  function getQuestsForNode(nodeId) {
    const { MapData } = window;
    const chains = MapData.mapData?.detailedQuestChains || [];
    const results = [];
    
    for (const chain of chains) {
      for (const step of (chain.steps || [])) {
        // 检查locationId或locationName匹配
        if (step.locationId === nodeId || step.location === nodeId) {
          results.push({
            chainId: chain.id,
            chainName: chain.name,
            type: chain.type || 'side',
            stepId: step.id,
            stepName: step.name,
            objective: step.description || ''
          });
        }
      }
    }
    
    return results;
  }
  
  // 更新任务面板计数
  function updateQuestPanelCounts() {
    const { MapData } = window;
    if (!MapData || !MapData.mapData) return;
    
    const npcCount = MapData.mapData?.npcs?.length || 0;
    const questChainCount = MapData.mapData?.detailedQuestChains?.length || 0;
    
    const npcCountInfo = $('npcCountInfo');
    const questChainCountInfo = $('questChainCountInfo');
    const btnViewNPCs = $('btnViewNPCs');
    const btnViewQuestChains = $('btnViewQuestChains');
    
    if (npcCountInfo) npcCountInfo.textContent = `当前NPC数量: ${npcCount}`;
    if (questChainCountInfo) questChainCountInfo.textContent = `当前任务链数量: ${questChainCount}`;
    if (btnViewNPCs) btnViewNPCs.disabled = npcCount === 0;
    if (btnViewQuestChains) btnViewQuestChains.disabled = questChainCount === 0;
    
    console.log(`[UIQuestEditor] 任务面板计数更新: NPC=${npcCount}, 任务链=${questChainCount}`);
  }
  
  // 初始化
  function init() {
    bindQuestEditorControls();
    
    // NPC列表悬浮窗
    $('btnNpcListClose')?.addEventListener("click", () => {
      window.UIHandlers?.hidePopup($('npcListWin'));
    });
    
    const npcListHeader = $('npcListHeader');
    if ($('npcListWin') && npcListHeader) {
      makeDraggable($('npcListWin'), npcListHeader, () => {}, true);
    }
    
    // 任务链列表悬浮窗
    $('btnQuestChainListClose')?.addEventListener("click", () => {
      window.UIHandlers?.hidePopup($('questChainListWin'));
    });
    
    const questChainListHeader = $('questChainListHeader');
    if ($('questChainListWin') && questChainListHeader) {
      makeDraggable($('questChainListWin'), questChainListHeader, () => {}, true);
    }
  }
  
  return {
    init,
    showNPCDetail,
    showNPCSheet,
    showNPCListPopup,
    showQuestChainListPopup,
    getQuestsForNode,
    updateQuestPanelCounts
  };
})();

window.UIQuestEditor = UIQuestEditor;