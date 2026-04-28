/**
 * DND 图谱地图 - 自动备份UI模块
 * 处理自动备份相关的UI交互
 */

const UIBackup = (() => {
  const { $, showToast } = window.AppUtils;
  
  // 绑定自动备份控制
  function bindAutoBackupControls() {
    const { MapData } = window;
    
    // 备份模式切换
    const backupModeRadios = document.querySelectorAll('input[name="backupMode"]');
    backupModeRadios.forEach(radio => {
      radio.addEventListener("change", () => {
        const isFileSystem = $('backupModeFileSystem')?.checked;
        const fileSystemOptions = $('fileSystemOptions');
        const internalOptions = $('internalBackupOptions');
        const notSupportedEl = $('autoBackupNotSupported');
        
        // 更新模式选择器样式
        $('modeFileSystem')?.classList.toggle('selected', isFileSystem);
        $('modeInternal')?.classList.toggle('selected', !isFileSystem);
        
        if (isFileSystem) {
          if (fileSystemOptions) fileSystemOptions.style.display = 'block';
          if (internalOptions) internalOptions.style.display = 'none';
          
          // 检查浏览器支持
          if (!MapData.isFileSystemAccessSupported() && notSupportedEl) {
            notSupportedEl.style.display = 'block';
          }
        } else {
          if (fileSystemOptions) fileSystemOptions.style.display = 'none';
          if (internalOptions) internalOptions.style.display = 'block';
          if (notSupportedEl) notSupportedEl.style.display = 'none';
        }
      });
    });
    
    // 启用备份按钮
    $('btnEnableAutoBackup')?.addEventListener("click", async () => {
      const isFileSystem = $('backupModeFileSystem')?.checked;
      
      if (isFileSystem) {
        // 文件夹模式
        if (!MapData.isFileSystemAccessSupported()) {
          showToast("您的浏览器不支持文件夹模式，请使用内部模式", "warning");
          return;
        }
        const success = await MapData.selectBackupFolder();
        if (success) {
          updateAutoBackupUI();
        }
      } else {
        // 内部模式
        const autoDownload = $('autoBackupAutoDownload')?.checked || false;
        await MapData.enableInternalBackup(autoDownload);
        updateAutoBackupUI();
        refreshBackupHistory();
      }
    });
    
    // 选择备份文件夹
    $('btnSelectBackupFolder')?.addEventListener("click", async () => {
      const success = await MapData.selectBackupFolder();
      if (success) {
        updateAutoBackupUI();
      }
    });
    
    // 点击文件夹输入框也可以选择
    $('autoBackupFolder')?.addEventListener("click", async () => {
      if (!MapData.isFileSystemAccessSupported()) return;
      const success = await MapData.selectBackupFolder();
      if (success) {
        updateAutoBackupUI();
      }
    });
    
    // 备份间隔变更
    $('autoBackupInterval')?.addEventListener("change", async () => {
      const interval = parseInt($('autoBackupInterval').value, 10) || 30;
      await MapData.setAutoBackupInterval(interval);
      showToast(`备份间隔已设为 ${interval} 分钟`, "success");
    });
    
    // 保留数量变更
    $('autoBackupKeepCount')?.addEventListener("change", async () => {
      const count = parseInt($('autoBackupKeepCount').value, 10) || 10;
      await MapData.setAutoBackupKeepCount(count);
      showToast(`将保留最近 ${count} 个备份`, "success");
    });
    
    // 立即备份
    $('btnBackupNow')?.addEventListener("click", async () => {
      const btn = $('btnBackupNow');
      if (btn) btn.disabled = true;
      
      const status = MapData.getAutoBackupStatus();
      let success;
      
      if (status.useInternalBackup) {
        success = await MapData.performInternalBackup();
      } else {
        success = await MapData.performAutoBackup();
      }
      
      if (success) {
        showToast("✓ 备份成功", "success");
        refreshBackupHistory();
      }
      
      if (btn) btn.disabled = false;
    });
    
    // 关闭自动备份
    $('btnDisableAutoBackup')?.addEventListener("click", async () => {
      if (!confirm("确定关闭自动备份？")) return;
      await MapData.disableAutoBackup();
      updateAutoBackupUI();
    });
    
    // 刷新备份历史
    $('btnRefreshBackupHistory')?.addEventListener("click", refreshBackupHistory);
    
    // 清空所有备份
    $('btnClearAllBackups')?.addEventListener("click", async () => {
      if (!confirm("确定清空所有备份历史？此操作不可恢复！")) return;
      await MapData.clearInternalBackups();
      refreshBackupHistory();
    });
    
    // 初始化UI状态
    initAutoBackupUI();
  }
  
  // 初始化自动备份UI
  async function initAutoBackupUI() {
    const { MapData } = window;
    
    // 加载设置
    await MapData.loadAutoBackupSettings();
    
    // 更新UI
    updateAutoBackupUI();
    
    // 刷新备份历史
    refreshBackupHistory();
  }
  
  // 刷新备份历史列表
  async function refreshBackupHistory() {
    const { MapData } = window;
    const backups = await MapData.getInternalBackups();
    
    const countBadge = $('backupHistoryCount');
    if (countBadge) countBadge.textContent = backups.length.toString();
    
    const listEl = $('backupHistoryList');
    if (!listEl) return;
    
    if (!backups.length) {
      listEl.innerHTML = '<div class="tiny" style="color:#8b7355;text-align:center;padding:12px;">暂无备份</div>';
      return;
    }
    
    let html = '';
    backups.forEach(b => {
      const date = new Date(b.timestamp);
      const timeStr = date.toLocaleString();
      html += `
        <div class="backup-item" style="display:flex;align-items:center;gap:8px;padding:8px;background:rgba(0,0,0,0.04);border-radius:6px;margin-bottom:6px;">
          <div style="flex:1;min-width:0;">
            <div style="font-size:12px;color:#3d2914;font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${b.title}</div>
            <div style="font-size:10px;color:#8b7355;">${timeStr} · ${b.nodeCount}节点</div>
          </div>
          <button class="sm backup-restore-btn" data-id="${b.id}" title="恢复此备份" style="padding:4px 8px;">恢复</button>
          <button class="sm backup-export-btn" data-id="${b.id}" title="导出为文件" style="padding:4px 8px;">📥</button>
          <button class="sm bad backup-delete-btn" data-id="${b.id}" title="删除" style="padding:4px 8px;">×</button>
        </div>
      `;
    });
    listEl.innerHTML = html;
    
    // 绑定按钮事件
    listEl.querySelectorAll('.backup-restore-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (!confirm("恢复此备份将覆盖当前地图，是否继续？")) return;
        await MapData.restoreInternalBackup(id);
      });
    });
    
    listEl.querySelectorAll('.backup-export-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        await MapData.exportInternalBackup(id);
      });
    });
    
    listEl.querySelectorAll('.backup-delete-btn').forEach(btn => {
      btn.addEventListener('click', async () => {
        const id = btn.dataset.id;
        if (!confirm("删除此备份？")) return;
        await MapData.deleteInternalBackup(id);
        refreshBackupHistory();
      });
    });
  }
  
  // 更新自动备份UI状态
  function updateAutoBackupUI() {
    const { MapData } = window;
    const status = MapData.getAutoBackupStatus();
    
    // 更新状态标签
    const statusBadge = $('autoBackupStatus');
    if (statusBadge) {
      if (status.enabled) {
        statusBadge.textContent = '已启用';
        statusBadge.style.background = 'rgba(45,138,45,0.2)';
        statusBadge.style.color = '#2d8a2d';
      } else {
        statusBadge.textContent = '未启用';
        statusBadge.style.background = '';
        statusBadge.style.color = '';
      }
    }
    
    // 更新模式选择
    if (status.useInternalBackup) {
      $('backupModeInternal')?.click();
    } else if (status.hasFolder) {
      $('backupModeFileSystem')?.click();
    }
    
    // 更新文件夹显示
    const folderInput = $('autoBackupFolder');
    if (folderInput) {
      folderInput.value = status.folderName || '';
      folderInput.placeholder = status.hasFolder ? status.folderName : '点击选择文件夹...';
    }
    
    // 更新自动下载选项
    const autoDownloadCheckbox = $('autoBackupAutoDownload');
    if (autoDownloadCheckbox) {
      autoDownloadCheckbox.checked = status.autoDownload;
    }
    
    // 更新间隔选择
    const intervalSelect = $('autoBackupInterval');
    if (intervalSelect) {
      intervalSelect.value = status.intervalMinutes.toString();
    }
    
    // 更新保留数量
    const keepCountSelect = $('autoBackupKeepCount');
    if (keepCountSelect) {
      keepCountSelect.value = status.keepCount.toString();
    }
    
    // 更新按钮状态
    const btnEnable = $('btnEnableAutoBackup');
    const btnBackupNow = $('btnBackupNow');
    const btnDisable = $('btnDisableAutoBackup');
    
    if (btnEnable) btnEnable.style.display = status.enabled ? 'none' : 'inline-block';
    if (btnBackupNow) btnBackupNow.disabled = !status.enabled;
    if (btnDisable) btnDisable.disabled = !status.enabled;
    
    // 更新状态信息
    const infoEl = $('autoBackupInfo');
    if (infoEl) {
      if (status.enabled) {
        infoEl.style.display = 'block';
        if (status.useInternalBackup) {
          infoEl.innerHTML = `
            <div>💾 内部备份模式</div>
            <div>⏱️ 每 ${status.intervalMinutes} 分钟备份</div>
            <div>📦 保留 ${status.keepCount} 个备份</div>
            ${status.autoDownload ? '<div>📥 自动下载已开启</div>' : ''}
          `;
        } else {
          infoEl.innerHTML = `
            <div>📁 ${status.folderName || '未选择'}</div>
            <div>⏱️ 每 ${status.intervalMinutes} 分钟备份</div>
            <div>📦 保留 ${status.keepCount} 个文件</div>
          `;
        }
      } else {
        infoEl.style.display = 'none';
      }
    }
  }
  
  return {
    bindAutoBackupControls,
    initAutoBackupUI,
    refreshBackupHistory,
    updateAutoBackupUI
  };
})();

window.UIBackup = UIBackup;