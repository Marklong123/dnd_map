/**
 * DND 图谱地图 - 状态管理模块
 * 核心状态变量和常量定义
 */

const MapDataState = (() => {
  const { DEFAULT_MAP } = window.AppConfig;
  
  // AI预设存储键
  const AI_PRESETS_KEY = "dnd_graphmap_ai_presets";
  const AI_LAST_PRESET_KEY = "dnd_graphmap_ai_last_preset";
  const AI_AUTO_SAVE_KEY = "dnd_graphmap_ai_auto_save";
  
  // 备份相关键
  const BACKUP_TIMESTAMP_KEY = "dnd_graphmap_backup_timestamp";
  const BACKUP_REMINDER_INTERVAL = 24 * 60 * 60 * 1000; // 24小时
  const AUTO_BACKUP_SETTINGS_KEY = "dnd_graphmap_auto_backup_settings";
  const INTERNAL_BACKUPS_KEY = "dnd_graphmap_internal_backups";
  
  // 地图数据
  let mapData = structuredClone(DEFAULT_MAP);
  
  // 全局背景
  const globalBg = { imgDataUrl: "" };
  
  // 网格设置
  const gridSettings = { 
    opacity: 15, 
    size: 48, 
    nodeTypeOpacities: {}, 
    nodeTypeSizes: {}, 
    roadLabelOpacity: 100 
  };
  
  // 历史记录
  const historyStack = [];
  const futureStack = [];
  let isTimeTraveling = false;
  let lastContentState = "";
  let saveDebounceTimer = null;
  
  // 当前选中的节点
  let selectedNodeId = null;
  
  // 任务线状态
  let currentQuestlines = null;
  
  // 视口状态
  let viewportState = { x: 0, y: 0, z: 1 };
  
  // 自动备份相关
  let autoBackupDirHandle = null;
  let autoBackupTimer = null;
  let autoBackupSettings = {
    enabled: false,
    intervalMinutes: 30,
    keepCount: 10,
    useInternalBackup: false,
    autoDownload: false
  };
  
  return {
    // 存储键常量
    AI_PRESETS_KEY,
    AI_LAST_PRESET_KEY,
    AI_AUTO_SAVE_KEY,
    BACKUP_TIMESTAMP_KEY,
    BACKUP_REMINDER_INTERVAL,
    AUTO_BACKUP_SETTINGS_KEY,
    INTERNAL_BACKUPS_KEY,
    
    // 地图数据访问器
    get mapData() { return mapData; },
    set mapData(val) { mapData = val; },
    
    // 全局背景
    get globalBg() { return globalBg; },
    
    // 网格设置
    get gridSettings() { return gridSettings; },
    
    // 历史记录
    get historyStack() { return historyStack; },
    get futureStack() { return futureStack; },
    get isTimeTraveling() { return isTimeTraveling; },
    set isTimeTraveling(val) { isTimeTraveling = val; },
    get lastContentState() { return lastContentState; },
    set lastContentState(val) { lastContentState = val; },
    get saveDebounceTimer() { return saveDebounceTimer; },
    set saveDebounceTimer(val) { saveDebounceTimer = val; },
    
    // 选中节点
    get selectedNodeId() { return selectedNodeId; },
    set selectedNodeId(val) { selectedNodeId = val; },
    
    // 任务线
    get currentQuestlines() { return currentQuestlines; },
    set currentQuestlines(val) { currentQuestlines = val; },
    
    // 视口状态
    get viewportState() { return viewportState; },
    set viewportState(val) { viewportState = val; },
    
    // 自动备份
    get autoBackupDirHandle() { return autoBackupDirHandle; },
    set autoBackupDirHandle(val) { autoBackupDirHandle = val; },
    get autoBackupTimer() { return autoBackupTimer; },
    set autoBackupTimer(val) { autoBackupTimer = val; },
    get autoBackupSettings() { return autoBackupSettings; },
    set autoBackupSettings(val) { autoBackupSettings = val; },
    
    // 重置地图数据
    resetMapData() {
      mapData = structuredClone(DEFAULT_MAP);
    }
  };
})();

window.MapDataState = MapDataState;