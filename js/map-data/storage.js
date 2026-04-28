/**
 * DND 图谱地图 - 存储模块
 * 保存/加载功能
 */

const MapDataStorage = (() => {
  const { $, showToast } = window.AppUtils;
  const { STORAGEKEY, DEBOUNCE_DELAY } = window.AppConfig;
  const { DEFAULT_SYS_PROMPT, DEFAULT_BM_EDITABLE, DEFAULT_INTEL_PROMPT } = window.AppPrompts;
  
  // 保存所有数据
  function saveAll(skipHistory = false) {
    const state = window.MapDataState;
    
    if (!skipHistory && !state.isTimeTraveling && window.MapDataHistory) {
      window.MapDataHistory.pushHistory();
    }
    
    clearTimeout(state.saveDebounceTimer);
    state.saveDebounceTimer = setTimeout(() => {
      _doSave(skipHistory);
    }, DEBOUNCE_DELAY);
  }
  
  // 立即保存
  function saveImmediate(skipHistory = false) {
    const state = window.MapDataState;
    
    if (!skipHistory && !state.isTimeTraveling && window.MapDataHistory) {
      window.MapDataHistory.pushHistory();
    }
    clearTimeout(state.saveDebounceTimer);
    _doSave(skipHistory);
  }
  
  // 实际保存逻辑
  function _doSave(skipHistory) {
    const state = window.MapDataState;
    
    const sysPrompt = $('sysPrompt');
    const bmPrompt = $('bmPrompt');
    const intelPrompt = $('intelPrompt');
    const baseUrl = $('baseUrl');
    const apiKey = $('apiKey');
    const model = $('model');
    const temp = $('temp');
    const maxTokens = $('maxTokens');
    const timeoutSec = $('timeoutSec');
    const campaign = $('campaign');
    const style = $('style');
    const scope = $('scope');
    const ruleSystem = $('ruleSystem');
    const levelMin = $('levelMin');
    const levelMax = $('levelMax');
    const density = $('density');
    const prompt = $('prompt');
    const playerMode = $('playerMode');
    const darkMode = $('darkMode');
    const saveHint = $('saveHint');
    
    // 获取当前视口状态
    if (window.FlowEngine && typeof window.FlowEngine.getViewportState === 'function') {
      state.viewportState = window.FlowEngine.getViewportState();
    }
    
    const payload = {
      mapData: state.mapData,
      encounter: window.Encounter?.data || {},
      gridSettings: state.gridSettings,
      globalBg: { imgDataUrl: state.globalBg.imgDataUrl || "" },
      viewportState: state.viewportState,
      sysPrompt: sysPrompt?.value || DEFAULT_SYS_PROMPT,
      bmPrompt: bmPrompt?.value || DEFAULT_BM_EDITABLE,
      intelPrompt: intelPrompt?.value || DEFAULT_INTEL_PROMPT,
      ai: {
        baseUrl: baseUrl?.value?.trim() || "",
        apiKey: apiKey?.value || "",
        model: model?.value?.trim() || "",
        temp: temp?.value?.trim() || "0.2",
        maxTokens: maxTokens?.value?.trim() || "12000",
        timeoutSec: timeoutSec?.value?.trim() || "600",
      },
      gen: {
        campaign: campaign?.value || "",
        style: style?.value || "dark",
        scope: scope?.value || "region",
        ruleSystem: ruleSystem?.value || "dnd5e",
        levelMin: parseInt(levelMin?.value || "1", 10) || 1,
        levelMax: parseInt(levelMax?.value || "10", 10) || 10,
        density: density?.value || "mid",
        prompt: prompt?.value || ""
      },
      view: {
        playerMode: playerMode?.checked || false,
        darkMode: darkMode?.checked || false
      }
    };
    
    localforage.setItem(STORAGEKEY, payload).then(() => {
      // 保存成功，同时更新备份基准时间戳（如果不存在）
      localforage.getItem(state.BACKUP_TIMESTAMP_KEY).then(ts => {
        if (!ts) {
          localforage.setItem(state.BACKUP_TIMESTAMP_KEY, Date.now());
        }
      });
    }).catch(e => {
      console.error('保存失败', e);
      showToast('⚠️ 保存失败: ' + e.message + '。请尽快导出备份！', 'error');
    });
    
    if (saveHint) saveHint.textContent = "已保存";
  }
  
  // 加载所有数据
  async function loadAll() {
    const state = window.MapDataState;
    
    try {
      const payload = await localforage.getItem(STORAGEKEY);
      
      // 检测数据是否丢失
      if (!payload) {
        console.warn("未找到保存的地图数据");
        
        // 检查是否之前有过数据（通过备份时间戳判断）
        const lastBackupTime = await localforage.getItem(state.BACKUP_TIMESTAMP_KEY);
        if (lastBackupTime) {
          setTimeout(() => {
            showToast("⚠️ 未找到保存的地图数据，可能已被浏览器清理。建议定期导出备份。", "warning", 8000);
          }, 1000);
        }
        return;
      }
      
      // 验证数据完整性
      if (!payload.mapData || !Array.isArray(payload.mapData.nodes)) {
        console.error("存储的数据格式不正确");
        showToast("⚠️ 存储的数据格式损坏，使用默认地图", "error");
        return;
      }
      
      if (payload.mapData) state.mapData = payload.mapData;
      if (payload.encounter && window.Encounter) {
        window.Encounter.restore(payload.encounter);
      }
      if (payload.globalBg) Object.assign(state.globalBg, payload.globalBg);
      if (payload.gridSettings) Object.assign(state.gridSettings, payload.gridSettings);
      
      // 应用全局背景
      if (window.MapDataUI) {
        window.MapDataUI.applyGlobalBg();
      }
      
      const sysPrompt = $('sysPrompt');
      const bmPrompt = $('bmPrompt');
      const intelPrompt = $('intelPrompt');
      const baseUrl = $('baseUrl');
      const apiKey = $('apiKey');
      const model = $('model');
      const temp = $('temp');
      const maxTokens = $('maxTokens');
      const timeoutSec = $('timeoutSec');
      const campaign = $('campaign');
      const style = $('style');
      const scope = $('scope');
      const ruleSystem = $('ruleSystem');
      const levelMin = $('levelMin');
      const levelMax = $('levelMax');
      const density = $('density');
      const prompt = $('prompt');
      const playerMode = $('playerMode');
      const darkMode = $('darkMode');
      
      if (sysPrompt) sysPrompt.value = payload.sysPrompt ?? DEFAULT_SYS_PROMPT;
      if (bmPrompt) bmPrompt.value = payload.bmPrompt ?? DEFAULT_BM_EDITABLE;
      if (intelPrompt) intelPrompt.value = payload.intelPrompt ?? DEFAULT_INTEL_PROMPT;
      
      if (payload.ai) {
        if (baseUrl) baseUrl.value = payload.ai.baseUrl ?? "";
        if (apiKey) apiKey.value = payload.ai.apiKey ?? "";
        if (model) model.value = payload.ai.model ?? "";
        if (temp) temp.value = payload.ai.temp ?? "0.2";
        if (maxTokens) maxTokens.value = payload.ai.maxTokens ?? "12000";
        if (timeoutSec) timeoutSec.value = payload.ai.timeoutSec ?? "600";
      }
      
      if (payload.gen) {
        if (campaign) campaign.value = payload.gen.campaign ?? "";
        if (style) style.value = payload.gen.style ?? "dark";
        if (scope) scope.value = payload.gen.scope ?? "region";
        if (ruleSystem) ruleSystem.value = payload.gen.ruleSystem ?? "dnd5e";
        if (levelMin) levelMin.value = payload.gen.levelMin ?? 1;
        if (levelMax) levelMax.value = payload.gen.levelMax ?? 10;
        if (density) density.value = payload.gen.density ?? "mid";
        if (prompt) prompt.value = payload.gen.prompt ?? "";
      }
      
      if (payload.view) {
        if (playerMode) playerMode.checked = !!payload.view.playerMode;
        if (darkMode) {
          darkMode.checked = !!payload.view.darkMode;
          document.body.classList.toggle("dark-mode", !!payload.view.darkMode);
        }
      }
      
      // 恢复视口状态
      if (payload.viewportState) {
        state.viewportState = payload.viewportState;
      }
      
      // 数据加载成功，检查备份提醒
      if (window.MapDataBackup) {
        await window.MapDataBackup.checkBackupReminder();
      }
      
      console.log(`地图数据加载成功: ${state.mapData.nodes.length} 节点, ${state.mapData.edges.length} 连接`);
      
    } catch(e) {
      console.error("Load failed", e);
      showToast("⚠️ 加载数据失败: " + e.message, "error");
    }
  }
  
  return {
    saveAll,
    saveImmediate,
    loadAll
  };
})();

window.MapDataStorage = MapDataStorage;