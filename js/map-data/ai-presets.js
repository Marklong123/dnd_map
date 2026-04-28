/**
 * DND 图谱地图 - AI预设管理模块
 * AI配置预设的保存、加载、导入/导出
 */

const MapDataAIPresets = (() => {
  const { $, showToast } = window.AppUtils;
  
  // 获取当前AI配置
  function getCurrentAIConfig() {
    return {
      baseUrl: $('baseUrl')?.value?.trim() || '',
      apiKey: $('apiKey')?.value || '',
      model: $('model')?.value?.trim() || '',
      temp: $('temp')?.value?.trim() || '0.2',
      maxTokens: $('maxTokens')?.value?.trim() || '12000',
      timeoutSec: $('timeoutSec')?.value?.trim() || '600',
      
      baseUrlNode: $('baseUrlNode')?.value?.trim() || '',
      apiKeyNode: $('apiKeyNode')?.value || '',
      modelNode: $('modelNode')?.value?.trim() || '',
      tempNode: $('tempNode')?.value?.trim() || '',
      maxTokensNode: $('maxTokensNode')?.value?.trim() || '',
      timeoutSecNode: $('timeoutSecNode')?.value?.trim() || '',
      
      rpmMain: $('rpmMain')?.value || '60',
      rpmNode: $('rpmNode')?.value || '30',
      concurrencyLimit: $('concurrencyLimit')?.value || '3',
      batchSize: $('batchSize')?.value || '4',
      concurrencyApiEndpoint: $('concurrencyApiEndpoint')?.value || 'node',
      concurrencyRespectRpm: $('concurrencyRespectRpm')?.checked !== false
    };
  }
  
  // 应用AI配置
  function applyAIConfig(config) {
    if (!config) return;
    
    if ($('baseUrl')) $('baseUrl').value = config.baseUrl || '';
    if ($('apiKey')) $('apiKey').value = config.apiKey || '';
    if ($('model')) $('model').value = config.model || '';
    if ($('temp')) $('temp').value = config.temp || '0.2';
    if ($('maxTokens')) $('maxTokens').value = config.maxTokens || '12000';
    if ($('timeoutSec')) $('timeoutSec').value = config.timeoutSec || '600';
    
    if ($('baseUrlNode')) $('baseUrlNode').value = config.baseUrlNode || '';
    if ($('apiKeyNode')) $('apiKeyNode').value = config.apiKeyNode || '';
    if ($('modelNode')) $('modelNode').value = config.modelNode || '';
    if ($('tempNode')) $('tempNode').value = config.tempNode || '';
    if ($('maxTokensNode')) $('maxTokensNode').value = config.maxTokensNode || '';
    if ($('timeoutSecNode')) $('timeoutSecNode').value = config.timeoutSecNode || '';
    
    if ($('rpmMain')) $('rpmMain').value = config.rpmMain || '60';
    if ($('rpmNode')) $('rpmNode').value = config.rpmNode || '30';
    if ($('concurrencyLimit')) $('concurrencyLimit').value = config.concurrencyLimit || '3';
    if ($('batchSize')) $('batchSize').value = config.batchSize || '4';
    if ($('concurrencyApiEndpoint')) $('concurrencyApiEndpoint').value = config.concurrencyApiEndpoint || 'node';
    if ($('concurrencyRespectRpm')) $('concurrencyRespectRpm').checked = config.concurrencyRespectRpm !== false;
    
    if (window.AIService) {
      window.AIService.checkAIConfigured();
    }
  }
  
  // 保存AI预设
  async function saveAIPreset(name) {
    const state = window.MapDataState;
    
    if (!name || !name.trim()) {
      showToast("请输入预设名称", "warning");
      return false;
    }
    
    const presetName = name.trim();
    const config = getCurrentAIConfig();
    
    try {
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      
      presets[presetName] = {
        name: presetName,
        config: config,
        createdAt: presets[presetName]?.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };
      
      await localforage.setItem(state.AI_PRESETS_KEY, presets);
      await refreshAIPresetList();
      
      showToast(`预设「${presetName}」已保存`, "success");
      return true;
    } catch (e) {
      console.error("保存AI预设失败", e);
      showToast("保存预设失败: " + e.message, "error");
      return false;
    }
  }
  
  // 加载AI预设
  async function loadAIPreset(name) {
    const state = window.MapDataState;
    
    if (!name) {
      showToast("请选择要加载的预设", "warning");
      return false;
    }
    
    try {
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      const preset = presets[name];
      
      if (!preset) {
        showToast("预设不存在", "error");
        return false;
      }
      
      applyAIConfig(preset.config);
      
      const infoEl = $('aiPresetInfo');
      if (infoEl) {
        infoEl.style.display = 'block';
        infoEl.innerHTML = `
          <div><strong>${preset.name}</strong></div>
          <div>接口: ${preset.config.baseUrl || '未配置'}</div>
          <div>模型: ${preset.config.model || '未配置'}</div>
          <div>并发: ${preset.config.concurrencyLimit || 3}</div>
          <div>更新: ${new Date(preset.updatedAt).toLocaleString()}</div>
        `;
      }
      
      showToast(`预设「${name}」已加载`, "success");
      
      if (window.MapDataStorage) {
        window.MapDataStorage.saveAll();
      }
      return true;
    } catch (e) {
      console.error("加载AI预设失败", e);
      showToast("加载预设失败: " + e.message, "error");
      return false;
    }
  }
  
  // 删除AI预设
  async function deleteAIPreset(name) {
    const state = window.MapDataState;
    
    if (!name) {
      showToast("请选择要删除的预设", "warning");
      return false;
    }
    
    if (!confirm(`确定要删除预设「${name}」吗？`)) {
      return false;
    }
    
    try {
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      
      if (!presets[name]) {
        showToast("预设不存在", "error");
        return false;
      }
      
      delete presets[name];
      await localforage.setItem(state.AI_PRESETS_KEY, presets);
      await refreshAIPresetList();
      
      const infoEl = $('aiPresetInfo');
      if (infoEl) {
        infoEl.style.display = 'none';
      }
      
      showToast(`预设「${name}」已删除`, "success");
      return true;
    } catch (e) {
      console.error("删除AI预设失败", e);
      showToast("删除预设失败: " + e.message, "error");
      return false;
    }
  }
  
  // 刷新AI预设列表
  async function refreshAIPresetList() {
    const state = window.MapDataState;
    
    try {
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      const presetNames = Object.keys(presets).sort();
      
      const countBadge = $('aiPresetCount');
      if (countBadge) {
        countBadge.textContent = presetNames.length.toString();
      }
      
      const select = $('aiPresetSelect');
      if (select) {
        const currentValue = select.value;
        select.innerHTML = '<option value="">选择预设...</option>';
        
        for (const name of presetNames) {
          const preset = presets[name];
          const opt = document.createElement('option');
          opt.value = name;
          opt.textContent = `${name} (${preset.config.model || '未配置模型'})`;
          select.appendChild(opt);
        }
        
        if (currentValue && presetNames.includes(currentValue)) {
          select.value = currentValue;
        }
      }
      
      return presetNames;
    } catch (e) {
      console.error("刷新AI预设列表失败", e);
      return [];
    }
  }
  
  // 导出AI预设
  async function exportAIPresets() {
    const state = window.MapDataState;
    
    try {
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      if (Object.keys(presets).length === 0) {
        showToast("没有可导出的预设", "warning");
        return;
      }
      
      const blob = new Blob([JSON.stringify(presets, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `ai_presets_${new Date().toISOString().slice(0,10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      
      showToast("预设已导出", "success");
    } catch (e) {
      showToast("导出失败: " + e.message, "error");
    }
  }
  
  // 导入AI预设
  async function importAIPresets(jsonText) {
    const state = window.MapDataState;
    
    try {
      const imported = JSON.parse(jsonText);
      if (typeof imported !== 'object') {
        throw new Error("无效的预设格式");
      }
      
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      let count = 0;
      
      for (const [name, preset] of Object.entries(imported)) {
        if (preset.config) {
          presets[name] = preset;
          count++;
        }
      }
      
      await localforage.setItem(state.AI_PRESETS_KEY, presets);
      await refreshAIPresetList();
      
      showToast(`成功导入 ${count} 个预设`, "success");
    } catch (e) {
      showToast("导入失败: " + e.message, "error");
    }
  }
  
  // ============ 自动保存/加载功能 ============
  
  // 获取自动保存设置
  async function getAIAutoSaveEnabled() {
    const state = window.MapDataState;
    try {
      const enabled = await localforage.getItem(state.AI_AUTO_SAVE_KEY);
      return enabled !== false;
    } catch (e) {
      return true;
    }
  }
  
  // 设置自动保存开关
  async function setAIAutoSaveEnabled(enabled) {
    const state = window.MapDataState;
    try {
      await localforage.setItem(state.AI_AUTO_SAVE_KEY, enabled);
    } catch (e) {
      console.warn("保存自动保存设置失败", e);
    }
  }
  
  // 自动保存当前AI配置
  async function autoSaveAIConfig() {
    const state = window.MapDataState;
    try {
      const autoSaveEnabled = await getAIAutoSaveEnabled();
      if (!autoSaveEnabled) return;
      
      const config = getCurrentAIConfig();
      const presetName = "__auto_saved__";
      
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      presets[presetName] = {
        name: presetName,
        config: config,
        updatedAt: new Date().toISOString(),
        isAutoSaved: true
      };
      
      await localforage.setItem(state.AI_PRESETS_KEY, presets);
      await localforage.setItem(state.AI_LAST_PRESET_KEY, presetName);
      
      console.log("AI配置已自动保存");
    } catch (e) {
      console.warn("自动保存AI配置失败", e);
    }
  }
  
  // 自动加载上次使用的AI配置
  async function autoLoadAIConfig() {
    const state = window.MapDataState;
    try {
      const autoSaveEnabled = await getAIAutoSaveEnabled();
      if (!autoSaveEnabled) return false;
      
      const lastPresetName = await localforage.getItem(state.AI_LAST_PRESET_KEY);
      if (!lastPresetName) return false;
      
      const presets = await localforage.getItem(state.AI_PRESETS_KEY) || {};
      const preset = presets[lastPresetName];
      
      if (!preset || !preset.config) return false;
      
      applyAIConfig(preset.config);
      console.log("已自动加载上次的AI配置");
      
      if (!preset.isAutoSaved) {
        const select = $('aiPresetSelect');
        if (select) {
          select.value = lastPresetName;
        }
      }
      
      return true;
    } catch (e) {
      console.warn("自动加载AI配置失败", e);
      return false;
    }
  }
  
  // 记住当前使用的预设名称
  async function rememberLastPreset(presetName) {
    const state = window.MapDataState;
    try {
      await localforage.setItem(state.AI_LAST_PRESET_KEY, presetName);
    } catch (e) {
      console.warn("记住预设名称失败", e);
    }
  }
  
  return {
    getCurrentAIConfig,
    applyAIConfig,
    saveAIPreset,
    loadAIPreset,
    deleteAIPreset,
    refreshAIPresetList,
    exportAIPresets,
    importAIPresets,
    getAIAutoSaveEnabled,
    setAIAutoSaveEnabled,
    autoSaveAIConfig,
    autoLoadAIConfig,
    rememberLastPreset
  };
})();

window.MapDataAIPresets = MapDataAIPresets;