/**
 * DND 图谱地图 - 备份模块
 * 自动备份、内部备份、备份管理功能
 */

const MapDataBackup = (() => {
  const { $, showToast } = window.AppUtils;
  const { DEFAULT_SYS_PROMPT } = window.AppPrompts;
  
  // 检查备份提醒
  async function checkBackupReminder() {
    const state = window.MapDataState;
    try {
      const lastBackupTime = await localforage.getItem(state.BACKUP_TIMESTAMP_KEY);
      const now = Date.now();
      
      if (!lastBackupTime) {
        await localforage.setItem(state.BACKUP_TIMESTAMP_KEY, now);
      } else if (now - lastBackupTime > state.BACKUP_REMINDER_INTERVAL) {
        const daysSinceBackup = Math.floor((now - lastBackupTime) / (24 * 60 * 60 * 1000));
        if (daysSinceBackup >= 1 && state.mapData.nodes.length > 2) {
          setTimeout(() => {
            showToast(`💾 已${daysSinceBackup}天未备份，建议导出地图文件以防数据丢失`, "warning", 6000);
          }, 3000);
        }
      }
    } catch (e) {
      console.warn("检查备份提醒失败", e);
    }
  }
  
  // 更新备份时间戳
  async function updateBackupTimestamp() {
    const state = window.MapDataState;
    try {
      await localforage.setItem(state.BACKUP_TIMESTAMP_KEY, Date.now());
    } catch (e) {
      console.warn("更新备份时间戳失败", e);
    }
  }
  
  // 检查浏览器是否支持 File System Access API
  function isFileSystemAccessSupported() {
    return 'showDirectoryPicker' in window;
  }
  
  // 选择备份文件夹
  async function selectBackupFolder() {
    const state = window.MapDataState;
    
    if (!isFileSystemAccessSupported()) {
      showToast("⚠️ 您的浏览器不支持自动备份功能，请使用Chrome或Edge浏览器", "warning");
      return false;
    }
    
    try {
      state.autoBackupDirHandle = await window.showDirectoryPicker({
        mode: 'readwrite',
        startIn: 'documents'
      });
      
      const permissionStatus = await state.autoBackupDirHandle.queryPermission({ mode: 'readwrite' });
      if (permissionStatus !== 'granted') {
        const requestResult = await state.autoBackupDirHandle.requestPermission({ mode: 'readwrite' });
        if (requestResult !== 'granted') {
          showToast("⚠️ 未获得文件夹写入权限", "warning");
          return false;
        }
      }
      
      showToast(`✓ 已选择备份文件夹: ${state.autoBackupDirHandle.name}`, "success");
      
      state.autoBackupSettings.enabled = true;
      await saveAutoBackupSettings();
      await performAutoBackup();
      startAutoBackupTimer();
      
      return true;
    } catch (e) {
      if (e.name === 'AbortError') return false;
      console.error("选择备份文件夹失败", e);
      showToast("⚠️ 选择文件夹失败: " + e.message, "error");
      return false;
    }
  }
  
  // 执行自动备份
  async function performAutoBackup() {
    const state = window.MapDataState;
    
    if (!state.autoBackupDirHandle) {
      console.warn("未设置备份文件夹");
      return false;
    }
    
    try {
      const permissionStatus = await state.autoBackupDirHandle.queryPermission({ mode: 'readwrite' });
      if (permissionStatus !== 'granted') {
        console.warn("备份文件夹权限已失效");
        state.autoBackupSettings.enabled = false;
        await saveAutoBackupSettings();
        showToast("⚠️ 备份文件夹权限已失效，请重新选择", "warning");
        return false;
      }
      
      const now = new Date();
      const timestamp = now.toISOString().replace(/[:.]/g, '-').slice(0, 19);
      const filename = `dnd_map_backup_${timestamp}.json`;
      
      const sysPrompt = $('sysPrompt');
      const payload = {
        mapData: state.mapData,
        encounter: window.Encounter?.data || {},
        globalBg: state.globalBg,
        sysPrompt: sysPrompt?.value || DEFAULT_SYS_PROMPT,
        exportedAt: now.toISOString(),
        version: "1.0",
        autoBackup: true
      };
      
      const fileHandle = await state.autoBackupDirHandle.getFileHandle(filename, { create: true });
      const writable = await fileHandle.createWritable();
      await writable.write(JSON.stringify(payload, null, 2));
      await writable.close();
      
      await updateBackupTimestamp();
      console.log(`自动备份成功: ${filename}`);
      await cleanupOldBackups();
      
      return true;
    } catch (e) {
      console.error("自动备份失败", e);
      if (e.name === 'NotAllowedError' || e.name === 'SecurityError') {
        state.autoBackupSettings.enabled = false;
        await saveAutoBackupSettings();
        showToast("⚠️ 自动备份权限已失效，请重新选择备份文件夹", "warning");
      }
      return false;
    }
  }
  
  // 清理旧备份文件
  async function cleanupOldBackups() {
    const state = window.MapDataState;
    if (!state.autoBackupDirHandle || state.autoBackupSettings.keepCount <= 0) return;
    
    try {
      const backupFiles = [];
      
      for await (const entry of state.autoBackupDirHandle.values()) {
        if (entry.kind === 'file' && entry.name.startsWith('dnd_map_backup_') && entry.name.endsWith('.json')) {
          backupFiles.push(entry.name);
        }
      }
      
      backupFiles.sort().reverse();
      
      const filesToDelete = backupFiles.slice(state.autoBackupSettings.keepCount);
      for (const filename of filesToDelete) {
        try {
          await state.autoBackupDirHandle.removeEntry(filename);
          console.log(`已删除旧备份: ${filename}`);
        } catch (e) {
          console.warn(`删除旧备份失败: ${filename}`, e);
        }
      }
    } catch (e) {
      console.warn("清理旧备份失败", e);
    }
  }
  
  // 启动自动备份定时器
  function startAutoBackupTimer() {
    stopAutoBackupTimer();
    
    const state = window.MapDataState;
    const useInternal = state.autoBackupSettings.useInternalBackup;
    
    if (!state.autoBackupSettings.enabled) return;
    if (!useInternal && !state.autoBackupDirHandle) return;
    
    const intervalMs = state.autoBackupSettings.intervalMinutes * 60 * 1000;
    state.autoBackupTimer = setInterval(async () => {
      console.log("执行定时自动备份...");
      
      let success;
      if (useInternal) {
        success = await performInternalBackup();
      } else {
        success = await performAutoBackup();
      }
      
      if (success) {
        const saveHint = $('saveHint');
        if (saveHint) {
          saveHint.textContent = "💾 已备份";
          setTimeout(() => { saveHint.textContent = "💾"; }, 2000);
        }
      }
    }, intervalMs);
    
    console.log(`自动备份已启动（${useInternal ? '内部模式' : '文件夹模式'}），间隔 ${state.autoBackupSettings.intervalMinutes} 分钟`);
  }
  
  // 停止自动备份定时器
  function stopAutoBackupTimer() {
    const state = window.MapDataState;
    if (state.autoBackupTimer) {
      clearInterval(state.autoBackupTimer);
      state.autoBackupTimer = null;
    }
  }
  
  // 保存自动备份设置
  async function saveAutoBackupSettings() {
    const state = window.MapDataState;
    try {
      await localforage.setItem(state.AUTO_BACKUP_SETTINGS_KEY, {
        enabled: state.autoBackupSettings.enabled,
        intervalMinutes: state.autoBackupSettings.intervalMinutes,
        keepCount: state.autoBackupSettings.keepCount,
        useInternalBackup: state.autoBackupSettings.useInternalBackup,
        autoDownload: state.autoBackupSettings.autoDownload
      });
    } catch (e) {
      console.warn("保存自动备份设置失败", e);
    }
  }
  
  // 加载自动备份设置
  async function loadAutoBackupSettings() {
    const state = window.MapDataState;
    try {
      const settings = await localforage.getItem(state.AUTO_BACKUP_SETTINGS_KEY);
      if (settings) {
        state.autoBackupSettings = { ...state.autoBackupSettings, ...settings };
      }
    } catch (e) {
      console.warn("加载自动备份设置失败", e);
    }
  }
  
  // 设置自动备份间隔
  async function setAutoBackupInterval(minutes) {
    const state = window.MapDataState;
    state.autoBackupSettings.intervalMinutes = Math.max(5, Math.min(1440, minutes));
    await saveAutoBackupSettings();
    
    if (state.autoBackupSettings.enabled) {
      startAutoBackupTimer();
    }
  }
  
  // 设置保留备份数量
  async function setAutoBackupKeepCount(count) {
    const state = window.MapDataState;
    state.autoBackupSettings.keepCount = Math.max(1, Math.min(100, count));
    await saveAutoBackupSettings();
  }
  
  // 禁用自动备份
  async function disableAutoBackup() {
    const state = window.MapDataState;
    state.autoBackupSettings.enabled = false;
    state.autoBackupSettings.useInternalBackup = false;
    state.autoBackupSettings.autoDownload = false;
    state.autoBackupDirHandle = null;
    stopAutoBackupTimer();
    await saveAutoBackupSettings();
    showToast("自动备份已关闭", "info");
  }
  
  // 获取自动备份状态
  function getAutoBackupStatus() {
    const state = window.MapDataState;
    return {
      supported: isFileSystemAccessSupported(),
      enabled: state.autoBackupSettings.enabled,
      hasFolder: !!state.autoBackupDirHandle,
      folderName: state.autoBackupDirHandle?.name || null,
      intervalMinutes: state.autoBackupSettings.intervalMinutes,
      keepCount: state.autoBackupSettings.keepCount,
      useInternalBackup: state.autoBackupSettings.useInternalBackup,
      autoDownload: state.autoBackupSettings.autoDownload
    };
  }
  
  // ============ Firefox兼容的内部备份功能 ============
  
  // 启用内部备份
  async function enableInternalBackup(autoDownload = false) {
    const state = window.MapDataState;
    state.autoBackupSettings.enabled = true;
    state.autoBackupSettings.useInternalBackup = true;
    state.autoBackupSettings.autoDownload = autoDownload;
    await saveAutoBackupSettings();
    
    await performInternalBackup();
    startAutoBackupTimer();
    
    showToast("✓ 内部备份已启用", "success");
    return true;
  }
  
  // 执行内部备份
  async function performInternalBackup() {
    const state = window.MapDataState;
    try {
      const now = new Date();
      const timestamp = now.toISOString();
      const sysPrompt = $('sysPrompt');
      
      const backupData = {
        id: `backup_${Date.now()}`,
        timestamp,
        mapData: state.mapData,
        encounter: window.Encounter?.data || {},
        globalBg: state.globalBg,
        sysPrompt: sysPrompt?.value || DEFAULT_SYS_PROMPT
      };
      
      let backups = await localforage.getItem(state.INTERNAL_BACKUPS_KEY) || [];
      backups.unshift(backupData);
      
      if (backups.length > state.autoBackupSettings.keepCount) {
        backups = backups.slice(0, state.autoBackupSettings.keepCount);
      }
      
      await localforage.setItem(state.INTERNAL_BACKUPS_KEY, backups);
      await updateBackupTimestamp();
      
      console.log(`内部备份成功: ${backupData.id}`);
      
      if (state.autoBackupSettings.autoDownload) {
        triggerBackupDownload(backupData);
      }
      
      return true;
    } catch (e) {
      console.error("内部备份失败", e);
      showToast("⚠️ 备份失败: " + e.message, "error");
      return false;
    }
  }
  
  // 触发备份下载
  function triggerBackupDownload(backupData) {
    try {
      const filename = `dnd_map_backup_${new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)}.json`;
      const payload = {
        mapData: backupData.mapData,
        encounter: backupData.encounter,
        globalBg: backupData.globalBg,
        sysPrompt: backupData.sysPrompt,
        exportedAt: backupData.timestamp,
        version: "1.0",
        autoBackup: true
      };
      
      const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = filename;
      a.click();
      URL.revokeObjectURL(a.href);
      
      console.log(`备份已下载: ${filename}`);
    } catch (e) {
      console.error("下载备份失败", e);
    }
  }
  
  // 获取内部备份列表
  async function getInternalBackups() {
    const state = window.MapDataState;
    try {
      const backups = await localforage.getItem(state.INTERNAL_BACKUPS_KEY) || [];
      return backups.map(b => ({
        id: b.id,
        timestamp: b.timestamp,
        nodeCount: b.mapData?.nodes?.length || 0,
        edgeCount: b.mapData?.edges?.length || 0,
        title: b.mapData?.title || "未命名"
      }));
    } catch (e) {
      console.error("获取备份列表失败", e);
      return [];
    }
  }
  
  // 恢复内部备份
  async function restoreInternalBackup(backupId) {
    const state = window.MapDataState;
    try {
      const backups = await localforage.getItem(state.INTERNAL_BACKUPS_KEY) || [];
      const backup = backups.find(b => b.id === backupId);
      
      if (!backup) {
        showToast("找不到该备份", "error");
        return false;
      }
      
      if (backup.mapData) state.mapData = backup.mapData;
      if (backup.encounter && window.Encounter) {
        window.Encounter.restore(backup.encounter);
      }
      if (backup.globalBg) Object.assign(state.globalBg, backup.globalBg);
      
      const sysPrompt = $('sysPrompt');
      if (sysPrompt && backup.sysPrompt) sysPrompt.value = backup.sysPrompt;
      
      if (window.MapDataUI) {
        window.MapDataUI.applyGlobalBg();
      }
      if (window.MapDataNodes) {
        window.MapDataNodes.clearSelection();
      }
      if (window.MapDataUI) {
        window.MapDataUI.render();
      }
      if (window.MapDataStorage) {
        window.MapDataStorage.saveAll();
      }
      
      showToast(`已恢复备份: ${new Date(backup.timestamp).toLocaleString()}`, "success");
      return true;
    } catch (e) {
      console.error("恢复备份失败", e);
      showToast("恢复失败: " + e.message, "error");
      return false;
    }
  }
  
  // 删除内部备份
  async function deleteInternalBackup(backupId) {
    const state = window.MapDataState;
    try {
      let backups = await localforage.getItem(state.INTERNAL_BACKUPS_KEY) || [];
      backups = backups.filter(b => b.id !== backupId);
      await localforage.setItem(state.INTERNAL_BACKUPS_KEY, backups);
      showToast("备份已删除", "success");
      return true;
    } catch (e) {
      console.error("删除备份失败", e);
      return false;
    }
  }
  
  // 清空所有内部备份
  async function clearInternalBackups() {
    const state = window.MapDataState;
    try {
      await localforage.removeItem(state.INTERNAL_BACKUPS_KEY);
      showToast("所有备份已清空", "success");
      return true;
    } catch (e) {
      console.error("清空备份失败", e);
      return false;
    }
  }
  
  // 导出内部备份为文件
  async function exportInternalBackup(backupId) {
    const state = window.MapDataState;
    try {
      const backups = await localforage.getItem(state.INTERNAL_BACKUPS_KEY) || [];
      const backup = backups.find(b => b.id === backupId);
      
      if (!backup) {
        showToast("找不到该备份", "error");
        return false;
      }
      
      triggerBackupDownload(backup);
      return true;
    } catch (e) {
      console.error("导出备份失败", e);
      return false;
    }
  }
  
  return {
    checkBackupReminder,
    updateBackupTimestamp,
    isFileSystemAccessSupported,
    selectBackupFolder,
    performAutoBackup,
    startAutoBackupTimer,
    stopAutoBackupTimer,
    loadAutoBackupSettings,
    setAutoBackupInterval,
    setAutoBackupKeepCount,
    disableAutoBackup,
    getAutoBackupStatus,
    enableInternalBackup,
    performInternalBackup,
    getInternalBackups,
    restoreInternalBackup,
    deleteInternalBackup,
    clearInternalBackups,
    exportInternalBackup
  };
})();

window.MapDataBackup = MapDataBackup;