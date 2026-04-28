/**
 * DND 图谱地图 - 节点样式UI模块
 * 处理节点透明度、大小、图标风格和开发者模式
 */

const UINodeStyle = (() => {
  const { $, showToast, makeDraggable } = window.AppUtils;
  
  // 开发者模式状态
  let devModeEnabled = false;
  let nodeStyleFloatState = { open: false, nodeType: null };
  
  // 节点类型图标映射
  const typeIcons = {
    city: '🏙️', town: '🏘️', village: '🏡', port: '⚓', camp: '⛺',
    forest: '🌲', mountain: '⛰️', swamp: '🌿', desert: '🏜️',
    ocean: '🌊', lake: '💧', plains: '🌾', wilderness: '🌿',
    castle: '🏰', temple: '⛩️', tower: '🗼', ruins: '🏚️',
    mine: '⛏️', cemetery: '⚰️', dungeon: '🕳️',
    portal: '🌀', shop: '🛒', tavern: '🍺', waystation: '🏕️',
    faction: '⚔️', poi: '📍'
  };
  
  // 绑定道路名称透明度控制
  function bindRoadLabelOpacityControl() {
    const { MapData } = window;
    
    const roadLabelOpacity = $('roadLabelOpacity');
    const roadLabelOpacityVal = $('roadLabelOpacityVal');
    
    if (!roadLabelOpacity) return;
    
    // 初始化：加载已保存的设置
    const savedOpacity = MapData.gridSettings?.roadLabelOpacity;
    if (savedOpacity !== undefined) {
      roadLabelOpacity.value = savedOpacity;
      if (roadLabelOpacityVal) roadLabelOpacityVal.textContent = savedOpacity + '%';
      document.documentElement.style.setProperty('--road-label-opacity', savedOpacity / 100);
    }
    
    // 绑定事件
    roadLabelOpacity.addEventListener("input", () => {
      const val = parseInt(roadLabelOpacity.value, 10);
      if (roadLabelOpacityVal) roadLabelOpacityVal.textContent = val + '%';
      
      // 应用 CSS 变量
      document.documentElement.style.setProperty('--road-label-opacity', val / 100);
      
      // 保存设置
      if (!MapData.gridSettings) MapData.gridSettings = {};
      MapData.gridSettings.roadLabelOpacity = val;
      MapData.saveAll(true); // skipHistory=true，避免透明度调整产生大量历史记录
    });
  }
  
  // 绑定全局节点透明度控制
  function bindGlobalNodeOpacityControl() {
    const { MapData, FlowEngine } = window;
    
    const slider = document.getElementById('globalNodeOpacity');
    const valEl = document.getElementById('globalNodeOpacityVal');
    
    if (!slider) return;
    
    // 初始化：加载已保存的设置（范围50-200%）
    const savedOpacity = MapData.gridSettings?.globalNodeOpacity;
    if (savedOpacity !== undefined) {
      const percent = Math.round(savedOpacity * 100);
      slider.value = percent;
      if (valEl) valEl.textContent = percent + '%';
    } else {
      // 默认100%
      slider.value = 100;
      if (valEl) valEl.textContent = '100%';
    }
    
    // 绑定事件
    slider.addEventListener("input", () => {
      const val = parseInt(slider.value, 10);
      if (valEl) valEl.textContent = val + '%';
      
      // 应用全局透明度增强（50%-200%）
      if (FlowEngine && typeof FlowEngine.setGlobalNodeOpacity === 'function') {
        FlowEngine.setGlobalNodeOpacity(val / 100);
      }
    });
  }
  
  // 绑定行进速度控制
  function bindTravelSpeedControl() {
    const { MapData, FlowEngine } = window;
    
    const slider = document.getElementById('travelSpeed');
    const valEl = document.getElementById('travelSpeedVal');
    
    if (!slider) return;
    
    // 初始化：加载已保存的设置
    const savedSpeed = MapData.gridSettings?.travelSpeed;
    if (savedSpeed !== undefined) {
      slider.value = savedSpeed;
      if (valEl) valEl.textContent = savedSpeed;
      updateTerrainSpeedDisplay(savedSpeed);
    } else {
      // 使用默认值30并更新显示
      updateTerrainSpeedDisplay(30);
    }
    
    // 防抖变量
    let speedChangeTimer = null;
    
    // 绑定事件
    slider.addEventListener("input", () => {
      const val = parseInt(slider.value, 10);
      if (valEl) valEl.textContent = val;
      
      // 更新地形速度显示
      updateTerrainSpeedDisplay(val);
      
      // 保存设置
      if (FlowEngine && typeof FlowEngine.setTravelSpeed === 'function') {
        FlowEngine.setTravelSpeed(val);
      }
      
      // 防抖提示
      clearTimeout(speedChangeTimer);
      speedChangeTimer = setTimeout(() => {
        showToast(`行进速度已更新：基础 ${val} km/天，点击道路查看新的行程时间`, "success");
      }, 500);
    });
  }
  
  // 更新地形速度显示
  function updateTerrainSpeedDisplay(baseSpeed) {
    const terrainFactors = {
      road: 1.33,
      trail: 1.0,
      wilderness: 0.67,
      river: 1.67,
      sea: 3.33,
      underground: 0.5
    };
    
    for (const [terrain, factor] of Object.entries(terrainFactors)) {
      const el = document.querySelector(`.terrain-speed-${terrain}`);
      if (el) {
        el.textContent = Math.round(baseSpeed * factor);
      }
    }
  }
  
  // 绑定图标风格切换控制
  function bindIconStyleControls() {
    const { MapData, FlowEngine } = window;
    const { ICON_STYLES, setIconStyle, getIconStyle } = window.AppConfig;
    
    const iconStyleSelect = $('iconStyleSelect');
    const iconStyleDesc = $('iconStyleDesc');
    const iconStyleSwitcher = $('iconStyleSwitcher');
    
    // 初始化：加载已保存的风格
    const savedStyle = MapData.gridSettings?.iconStyle || 'classic';
    
    // 应用保存的风格
    setIconStyle(savedStyle);
    
    // 更新下拉框（如果存在）
    if (iconStyleSelect) {
      iconStyleSelect.value = savedStyle;
      if (ICON_STYLES[savedStyle] && iconStyleDesc) {
        iconStyleDesc.textContent = ICON_STYLES[savedStyle].desc;
      }
    }
    
    // 更新顶部栏按钮状态
    updateIconStyleButtons(savedStyle);
    
    // 统一的切换函数
    function switchIconStyle(newStyle) {
      // 应用新风格
      setIconStyle(newStyle);
      
      // 保存设置
      if (!MapData.gridSettings) MapData.gridSettings = {};
      MapData.gridSettings.iconStyle = newStyle;
      MapData.saveAll();
      
      // 更新UI状态
      updateIconStyleButtons(newStyle);
      if (iconStyleSelect) {
        iconStyleSelect.value = newStyle;
      }
      if (ICON_STYLES[newStyle] && iconStyleDesc) {
        iconStyleDesc.textContent = ICON_STYLES[newStyle].desc;
      }
      
      // 重新渲染地图
      FlowEngine.render();
      
      showToast(`图标风格已切换为「${ICON_STYLES[newStyle]?.name || newStyle}」`, "success");
    }
    
    // 更新顶部栏按钮高亮状态
    function updateIconStyleButtons(activeStyle) {
      document.querySelectorAll('.icon-style-btn').forEach(btn => {
        const style = btn.dataset.style;
        btn.classList.toggle('active', style === activeStyle);
      });
    }
    
    // 绑定顶部栏按钮点击事件
    if (iconStyleSwitcher) {
      iconStyleSwitcher.querySelectorAll('.icon-style-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const newStyle = btn.dataset.style;
          if (newStyle) {
            switchIconStyle(newStyle);
          }
        });
      });
    }
    
    // 绑定设置面板下拉框事件
    if (iconStyleSelect) {
      iconStyleSelect.addEventListener("change", () => {
        const newStyle = iconStyleSelect.value;
        switchIconStyle(newStyle);
      });
    }
  }
  
  // 绑定节点类型透明度控制
  function bindNodeTypeOpacityControls() {
    const { MapData, FlowEngine } = window;
    
    // 为每个节点类型滑块绑定事件
    document.querySelectorAll('.nodeTypeOpacity').forEach(slider => {
      slider.addEventListener("input", () => {
        const type = slider.dataset.type;
        const opacity = parseInt(slider.value, 10);
        const opacityDecimal = opacity / 100;
        
        // 更新显示值
        const valEl = document.querySelector(`.nodeOpVal[data-type="${type}"]`);
        if (valEl) valEl.textContent = opacity + '%';
        
        // 应用到FlowEngine
        if (FlowEngine && typeof FlowEngine.setNodeTypeOpacity === 'function') {
          FlowEngine.setNodeTypeOpacity(type, opacityDecimal);
        }
        
        // 保存设置
        if (!MapData.gridSettings.nodeTypeOpacities) {
          MapData.gridSettings.nodeTypeOpacities = {};
        }
        MapData.gridSettings.nodeTypeOpacities[type] = opacityDecimal;
        MapData.saveAll();
      });
    });
    
    // 重置按钮
    $('btnResetNodeOpacities')?.addEventListener("click", () => {
      const { NODE_TYPE_OPACITY } = window.AppConfig;
      
      // 重置FlowEngine
      if (FlowEngine && typeof FlowEngine.resetNodeTypeOpacities === 'function') {
        FlowEngine.resetNodeTypeOpacities();
      }
      
      // 重置所有滑块和显示值
      document.querySelectorAll('.nodeTypeOpacity').forEach(slider => {
        const type = slider.dataset.type;
        const defaultOpacity = NODE_TYPE_OPACITY[type] || 0.45;
        const opacityPercent = Math.round(defaultOpacity * 100);
        slider.value = opacityPercent;
        
        const valEl = document.querySelector(`.nodeOpVal[data-type="${type}"]`);
        if (valEl) valEl.textContent = opacityPercent + '%';
      });
      
      // 清除保存的设置
      MapData.gridSettings.nodeTypeOpacities = {};
      MapData.saveAll();
      
      showToast("节点透明度已重置为默认值", "success");
    });
    
    // 初始化时加载已保存的设置
    loadSavedNodeTypeOpacities();
  }
  
  // 加载已保存的节点类型透明度设置
  function loadSavedNodeTypeOpacities() {
    const { MapData, FlowEngine } = window;
    const { NODE_TYPE_OPACITY } = window.AppConfig;
    
    const savedOpacities = MapData.gridSettings?.nodeTypeOpacities || {};
    
    // 应用到FlowEngine
    if (FlowEngine && typeof FlowEngine.loadNodeTypeOpacities === 'function' && Object.keys(savedOpacities).length > 0) {
      FlowEngine.loadNodeTypeOpacities(savedOpacities);
    }
    
    // 更新UI滑块和显示值
    document.querySelectorAll('.nodeTypeOpacity').forEach(slider => {
      const type = slider.dataset.type;
      const savedOpacity = savedOpacities[type];
      const defaultOpacity = NODE_TYPE_OPACITY[type] || 0.45;
      const opacity = savedOpacity !== undefined ? savedOpacity : defaultOpacity;
      const opacityPercent = Math.round(opacity * 100);
      
      slider.value = opacityPercent;
      
      const valEl = document.querySelector(`.nodeOpVal[data-type="${type}"]`);
      if (valEl) valEl.textContent = opacityPercent + '%';
    });
  }
  
  // 绑定节点类型大小控制
  function bindNodeTypeSizeControls() {
    const { MapData, FlowEngine } = window;
    const { NODE_SIZE_SCALE } = window.AppConfig;
    
    // 为每个节点类型滑块绑定事件
    document.querySelectorAll('.nodeTypeSize').forEach(slider => {
      slider.addEventListener("input", () => {
        const type = slider.dataset.type;
        const sizePercent = parseInt(slider.value, 10);
        const sizeScale = sizePercent / 100;
        
        // 更新显示值
        const valEl = document.querySelector(`.nodeSizeVal[data-type="${type}"]`);
        if (valEl) valEl.textContent = sizeScale.toFixed(2) + 'x';
        
        // 应用到FlowEngine
        if (FlowEngine && typeof FlowEngine.setNodeTypeSize === 'function') {
          FlowEngine.setNodeTypeSize(type, sizeScale);
        }
        
        // 保存设置
        if (!MapData.gridSettings.nodeTypeSizes) {
          MapData.gridSettings.nodeTypeSizes = {};
        }
        MapData.gridSettings.nodeTypeSizes[type] = sizeScale;
        MapData.saveAll();
      });
    });
    
    // 重置按钮
    $('btnResetNodeSizes')?.addEventListener("click", () => {
      // 重置FlowEngine
      if (FlowEngine && typeof FlowEngine.resetNodeTypeSizes === 'function') {
        FlowEngine.resetNodeTypeSizes();
      }
      
      // 重置所有滑块和显示值
      document.querySelectorAll('.nodeTypeSize').forEach(slider => {
        const type = slider.dataset.type;
        const defaultSize = NODE_SIZE_SCALE[type] || 1.0;
        const sizePercent = Math.round(defaultSize * 100);
        slider.value = sizePercent;
        
        const valEl = document.querySelector(`.nodeSizeVal[data-type="${type}"]`);
        if (valEl) valEl.textContent = defaultSize.toFixed(2) + 'x';
      });
      
      // 清除保存的设置
      MapData.gridSettings.nodeTypeSizes = {};
      MapData.saveAll();
      
      showToast("节点大小已重置为默认值", "success");
    });
    
    // 初始化时加载已保存的设置
    loadSavedNodeTypeSizes();
  }
  
  // 加载已保存的节点类型大小设置
  function loadSavedNodeTypeSizes() {
    const { MapData, FlowEngine } = window;
    const { NODE_SIZE_SCALE } = window.AppConfig;
    
    const savedSizes = MapData.gridSettings?.nodeTypeSizes || {};
    
    // 应用到FlowEngine
    if (FlowEngine && typeof FlowEngine.loadNodeTypeSizes === 'function' && Object.keys(savedSizes).length > 0) {
      FlowEngine.loadNodeTypeSizes(savedSizes);
    }
    
    // 更新UI滑块和显示值
    document.querySelectorAll('.nodeTypeSize').forEach(slider => {
      const type = slider.dataset.type;
      const savedSize = savedSizes[type];
      const defaultSize = NODE_SIZE_SCALE[type] || 1.0;
      const size = savedSize !== undefined ? savedSize : defaultSize;
      const sizePercent = Math.round(size * 100);
      
      slider.value = sizePercent;
      
      const valEl = document.querySelector(`.nodeSizeVal[data-type="${type}"]`);
      if (valEl) valEl.textContent = size.toFixed(2) + 'x';
    });
  }
  
  // 绑定节点样式导入导出控制
  function bindNodeStyleExportImportControls() {
    const { MapData, FlowEngine } = window;
    
    // 导出节点样式
    $('btnExportNodeStyle')?.addEventListener("click", () => {
      try {
        const styleData = {
          version: 1,
          exportedAt: new Date().toISOString(),
          nodeTypeOpacities: MapData.gridSettings?.nodeTypeOpacities || {},
          nodeTypeSizes: MapData.gridSettings?.nodeTypeSizes || {}
        };
        
        const blob = new Blob([JSON.stringify(styleData, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `node_style_preset_${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(a.href);
        
        showToast("节点样式已导出", "success");
      } catch (e) {
        showToast("导出失败: " + e.message, "error");
      }
    });
    
    // 导入节点样式
    $('btnImportNodeStyle')?.addEventListener("click", () => {
      $('fileNodeStyle')?.click();
    });
    
    $('fileNodeStyle')?.addEventListener("change", async () => {
      const fileInput = $('fileNodeStyle');
      const f = fileInput?.files?.[0];
      if (fileInput) fileInput.value = "";
      
      if (!f) return;
      
      try {
        const text = await f.text();
        const data = JSON.parse(text);
        
        if (!data.nodeTypeOpacities && !data.nodeTypeSizes) {
          showToast("无效的节点样式文件", "error");
          return;
        }
        
        // 应用透明度设置
        if (data.nodeTypeOpacities && typeof data.nodeTypeOpacities === 'object') {
          MapData.gridSettings.nodeTypeOpacities = data.nodeTypeOpacities;
          
          // 应用到FlowEngine
          if (FlowEngine && typeof FlowEngine.loadNodeTypeOpacities === 'function') {
            FlowEngine.loadNodeTypeOpacities(data.nodeTypeOpacities);
          }
          
          // 更新UI滑块
          document.querySelectorAll('.nodeTypeOpacity').forEach(slider => {
            const type = slider.dataset.type;
            if (data.nodeTypeOpacities[type] !== undefined) {
              const opacity = data.nodeTypeOpacities[type];
              const opacityPercent = Math.round(opacity * 100);
              slider.value = opacityPercent;
              const valEl = document.querySelector(`.nodeOpVal[data-type="${type}"]`);
              if (valEl) valEl.textContent = opacityPercent + '%';
            }
          });
        }
        
        // 应用大小设置
        if (data.nodeTypeSizes && typeof data.nodeTypeSizes === 'object') {
          MapData.gridSettings.nodeTypeSizes = data.nodeTypeSizes;
          
          // 应用到FlowEngine
          if (FlowEngine && typeof FlowEngine.loadNodeTypeSizes === 'function') {
            FlowEngine.loadNodeTypeSizes(data.nodeTypeSizes);
          }
          
          // 更新UI滑块
          document.querySelectorAll('.nodeTypeSize').forEach(slider => {
            const type = slider.dataset.type;
            if (data.nodeTypeSizes[type] !== undefined) {
              const size = data.nodeTypeSizes[type];
              const sizePercent = Math.round(size * 100);
              slider.value = sizePercent;
              const valEl = document.querySelector(`.nodeSizeVal[data-type="${type}"]`);
              if (valEl) valEl.textContent = size.toFixed(2) + 'x';
            }
          });
        }
        
        MapData.saveAll();
        showToast("节点样式已导入", "success");
      } catch (e) {
        showToast("导入失败: " + e.message, "error");
      }
    });
  }
  
  // 绑定开发者模式控制
  function bindDevModeControls() {
    const { MapData, FlowEngine } = window;
    const { TYPE_LABELS, NODE_TYPE_OPACITY, NODE_SIZE_SCALE } = window.AppConfig;
    
    // 开发者模式开关
    $('devModeToggle')?.addEventListener("change", () => {
      devModeEnabled = $('devModeToggle')?.checked || false;
      const indicator = $('devModeIndicator');
      if (indicator) {
        indicator.style.display = devModeEnabled ? 'block' : 'none';
      }
      
      // 添加/移除画布上的视觉提示
      const flowContainer = $('flowContainer');
      if (flowContainer) {
        if (devModeEnabled) {
          flowContainer.classList.add('dev-mode-active');
        } else {
          flowContainer.classList.remove('dev-mode-active');
          // 关闭样式调整浮窗
          hideNodeStyleFloat();
        }
      }
      
      MapData.saveAll();
      
      if (devModeEnabled) {
        showToast("开发者模式已开启：点击节点可调整样式", "info");
      }
    });
    
    // 节点样式浮窗关闭按钮
    $('btnNodeStyleClose')?.addEventListener("click", hideNodeStyleFloat);
    
    // 透明度滑块
    $('nodeStyleOpacity')?.addEventListener("input", () => {
      const type = nodeStyleFloatState.nodeType;
      if (!type) return;
      
      const opacity = parseInt($('nodeStyleOpacity').value, 10);
      const opacityDecimal = opacity / 100;
      
      // 更新显示值
      const valEl = $('nodeStyleOpacityVal');
      if (valEl) valEl.textContent = opacity + '%';
      
      // 应用到FlowEngine
      if (FlowEngine && typeof FlowEngine.setNodeTypeOpacity === 'function') {
        FlowEngine.setNodeTypeOpacity(type, opacityDecimal);
      }
      
      // 保存设置
      if (!MapData.gridSettings.nodeTypeOpacities) {
        MapData.gridSettings.nodeTypeOpacities = {};
      }
      MapData.gridSettings.nodeTypeOpacities[type] = opacityDecimal;
      
      // 同步更新开发者选项面板的滑块
      const devSlider = document.querySelector(`.nodeTypeOpacity[data-type="${type}"]`);
      if (devSlider) {
        devSlider.value = opacity;
        const devValEl = document.querySelector(`.nodeOpVal[data-type="${type}"]`);
        if (devValEl) devValEl.textContent = opacity + '%';
      }
      
      MapData.saveAll();
    });
    
    // 大小滑块
    $('nodeStyleSize')?.addEventListener("input", () => {
      const type = nodeStyleFloatState.nodeType;
      if (!type) return;
      
      const sizePercent = parseInt($('nodeStyleSize').value, 10);
      const sizeScale = sizePercent / 100;
      
      // 更新显示值
      const valEl = $('nodeStyleSizeVal');
      if (valEl) valEl.textContent = sizeScale.toFixed(2) + 'x';
      
      // 应用到FlowEngine
      if (FlowEngine && typeof FlowEngine.setNodeTypeSize === 'function') {
        FlowEngine.setNodeTypeSize(type, sizeScale);
      }
      
      // 保存设置
      if (!MapData.gridSettings.nodeTypeSizes) {
        MapData.gridSettings.nodeTypeSizes = {};
      }
      MapData.gridSettings.nodeTypeSizes[type] = sizeScale;
      
      // 同步更新开发者选项面板的滑块
      const devSlider = document.querySelector(`.nodeTypeSize[data-type="${type}"]`);
      if (devSlider) {
        devSlider.value = sizePercent;
        const devValEl = document.querySelector(`.nodeSizeVal[data-type="${type}"]`);
        if (devValEl) devValEl.textContent = sizeScale.toFixed(2) + 'x';
      }
      
      MapData.saveAll();
    });
    
    // 重置默认按钮
    $('btnNodeStyleReset')?.addEventListener("click", () => {
      const type = nodeStyleFloatState.nodeType;
      if (!type) return;
      
      const defaultOpacity = NODE_TYPE_OPACITY[type] || 0.45;
      const defaultSize = NODE_SIZE_SCALE[type] || 1.0;
      
      // 重置透明度
      if (FlowEngine && typeof FlowEngine.setNodeTypeOpacity === 'function') {
        FlowEngine.setNodeTypeOpacity(type, defaultOpacity);
      }
      delete MapData.gridSettings.nodeTypeOpacities?.[type];
      
      // 重置大小
      if (FlowEngine && typeof FlowEngine.setNodeTypeSize === 'function') {
        FlowEngine.setNodeTypeSize(type, defaultSize);
      }
      delete MapData.gridSettings.nodeTypeSizes?.[type];
      
      // 更新浮窗滑块
      const opacitySlider = $('nodeStyleOpacity');
      const sizeSlider = $('nodeStyleSize');
      if (opacitySlider) {
        opacitySlider.value = Math.round(defaultOpacity * 100);
        $('nodeStyleOpacityVal').textContent = Math.round(defaultOpacity * 100) + '%';
      }
      if (sizeSlider) {
        sizeSlider.value = Math.round(defaultSize * 100);
        $('nodeStyleSizeVal').textContent = defaultSize.toFixed(2) + 'x';
      }
      
      // 同步开发者面板滑块
      const devOpSlider = document.querySelector(`.nodeTypeOpacity[data-type="${type}"]`);
      if (devOpSlider) {
        devOpSlider.value = Math.round(defaultOpacity * 100);
        const devOpVal = document.querySelector(`.nodeOpVal[data-type="${type}"]`);
        if (devOpVal) devOpVal.textContent = Math.round(defaultOpacity * 100) + '%';
      }
      const devSzSlider = document.querySelector(`.nodeTypeSize[data-type="${type}"]`);
      if (devSzSlider) {
        devSzSlider.value = Math.round(defaultSize * 100);
        const devSzVal = document.querySelector(`.nodeSizeVal[data-type="${type}"]`);
        if (devSzVal) devSzVal.textContent = defaultSize.toFixed(2) + 'x';
      }
      
      MapData.saveAll();
      showToast(`已重置 ${TYPE_LABELS[type] || type} 样式`, "success");
    });
    
    // 应用到所有同类型按钮
    $('btnNodeStyleApplyAll')?.addEventListener("click", () => {
      const type = nodeStyleFloatState.nodeType;
      if (!type) return;
      const { TYPE_LABELS } = window.AppConfig;
      showToast(`已应用到所有 ${TYPE_LABELS[type] || type} 节点`, "success");
    });
    
    // 浮窗拖拽
    const nodeStyleFloat = $('nodeStyleFloat');
    const nodeStyleFloatHeader = $('nodeStyleFloatHeader');
    if (nodeStyleFloat && nodeStyleFloatHeader) {
      makeDraggable(nodeStyleFloat, nodeStyleFloatHeader, () => {}, true);
    }
  }
  
  // 显示节点样式调整浮窗
  function showNodeStyleFloat(nodeType, x, y) {
    const { MapData } = window;
    const { TYPE_LABELS, NODE_TYPE_OPACITY, NODE_SIZE_SCALE } = window.AppConfig;
    
    nodeStyleFloatState.open = true;
    nodeStyleFloatState.nodeType = nodeType;
    
    const floatEl = $('nodeStyleFloat');
    if (!floatEl) return;
    
    // 更新浮窗内容
    $('nodeStyleIcon').textContent = typeIcons[nodeType] || '📍';
    $('nodeStyleTypeName').textContent = TYPE_LABELS[nodeType] || nodeType;
    $('nodeStyleTypeKey').textContent = nodeType;
    
    // 获取当前值
    const savedOpacities = MapData.gridSettings?.nodeTypeOpacities || {};
    const savedSizes = MapData.gridSettings?.nodeTypeSizes || {};
    const currentOpacity = savedOpacities[nodeType] !== undefined
      ? savedOpacities[nodeType]
      : (NODE_TYPE_OPACITY[nodeType] || 0.45);
    const currentSize = savedSizes[nodeType] !== undefined
      ? savedSizes[nodeType]
      : (NODE_SIZE_SCALE[nodeType] || 1.0);
    
    // 设置滑块值
    const opacitySlider = $('nodeStyleOpacity');
    const sizeSlider = $('nodeStyleSize');
    if (opacitySlider) {
      opacitySlider.value = Math.round(currentOpacity * 100);
      $('nodeStyleOpacityVal').textContent = Math.round(currentOpacity * 100) + '%';
    }
    if (sizeSlider) {
      sizeSlider.value = Math.round(currentSize * 100);
      $('nodeStyleSizeVal').textContent = currentSize.toFixed(2) + 'x';
    }
    
    // 定位浮窗
    floatEl.style.display = 'block';
    floatEl.style.left = Math.min(x, window.innerWidth - 340) + 'px';
    floatEl.style.top = Math.min(y, window.innerHeight - 300) + 'px';
  }
  
  // 隐藏节点样式浮窗
  function hideNodeStyleFloat() {
    const floatEl = $('nodeStyleFloat');
    if (floatEl) floatEl.style.display = 'none';
    nodeStyleFloatState.open = false;
    nodeStyleFloatState.nodeType = null;
  }
  
  // 检查是否开发者模式
  function isDevModeEnabled() {
    return devModeEnabled;
  }
  
  // 初始化
  function init() {
    bindRoadLabelOpacityControl();
    bindGlobalNodeOpacityControl();
    bindTravelSpeedControl();
    bindIconStyleControls();
    bindNodeTypeOpacityControls();
    bindNodeTypeSizeControls();
    bindNodeStyleExportImportControls();
    bindDevModeControls();
  }
  
  return {
    init,
    isDevModeEnabled,
    showNodeStyleFloat,
    hideNodeStyleFloat
  };
})();

window.UINodeStyle = UINodeStyle;