/**
 * FlowEngine 状态模块 - 共享状态和常量
 */

const FlowState = (() => {
  // ========== 视口状态 ==========
  let vp = { x: 0, y: 0, z: 1 };
  let pan = null;
  let drag = null;
  let selId = null;
  
  // ========== 元素缓存 ==========
  let nodeEls = new Map();
  let edgeEls = new Map();
  
  // ========== 高亮状态 ==========
  let highlightedNodeId = null;
  
  // ========== DOM 引用 ==========
  let ctr = null;      // flowContainer
  let vpEl = null;     // flowViewport
  let svg = null;      // flowEdges
  let nodesCtr = null; // flowNodes
  let mmCanvas = null; // flowMinimapCanvas
  let edgeLabelLayer = null;
  let edgePopup = null;
  let currentEdgeId = null;
  let currentEdgeData = null;
  let scaleBar = null;
  let scaleBarDrag = null;
  let dragDistanceOverlay = null;
  
  // ========== 运行时设置 ==========
  let nodeTypeOpacityOverrides = {};
  let nodeTypeSizeOverrides = {};
  let globalNodeOpacityBoost = 1.0;
  
  // ========== 模式标志 ==========
  let plModeEnabled = false;
  
  // ========== 回调函数 ==========
  let getMapData = () => ({ nodes: [], edges: [] });
  let getPlayerMode = () => false;
  let onNodeSelect = null;
  let onNodeClick = null;
  let onSaveAll = null;
  
  // ========== 常量 ==========
  const ZS = 0.1;
  const MINZ = 0.1;
  const MAXZ = 3;
  const SVG_OFFSET = 2000;
  
  // ========== 地形配置 ==========
  const TERRAIN_INFO = {
    road: { name: '大道', icon: '🛤️', desc: '铺设良好的官道，马车可行', speedFactor: 1.33 },
    trail: { name: '小径', icon: '🥾', desc: '狭窄的土路或林间小道', speedFactor: 1.0 },
    wilderness: { name: '荒野', icon: '🌿', desc: '未开发的荒野，需要跋涉', speedFactor: 0.67 },
    river: { name: '水路', icon: '🚣', desc: '沿河流或需要渡河', speedFactor: 1.67 },
    sea: { name: '海路', icon: '⛵', desc: '需要乘船航行', speedFactor: 3.33 },
    underground: { name: '地下', icon: '🕳️', desc: '洞穴或地下通道', speedFactor: 0.5 },
    portal: { name: '传送', icon: '🌀', desc: '魔法传送门', speedFactor: 0 }
  };
  
  return {
    // 视口状态
    get vp() { return vp; },
    set vp(val) { vp = val; },
    get pan() { return pan; },
    set pan(val) { pan = val; },
    get drag() { return drag; },
    set drag(val) { drag = val; },
    get selId() { return selId; },
    set selId(val) { selId = val; },
    
    // 元素缓存
    get nodeEls() { return nodeEls; },
    get edgeEls() { return edgeEls; },
    
    // 高亮状态
    get highlightedNodeId() { return highlightedNodeId; },
    set highlightedNodeId(val) { highlightedNodeId = val; },
    
    // DOM 引用
    get ctr() { return ctr; },
    set ctr(val) { ctr = val; },
    get vpEl() { return vpEl; },
    set vpEl(val) { vpEl = val; },
    get svg() { return svg; },
    set svg(val) { svg = val; },
    get nodesCtr() { return nodesCtr; },
    set nodesCtr(val) { nodesCtr = val; },
    get mmCanvas() { return mmCanvas; },
    set mmCanvas(val) { mmCanvas = val; },
    get edgeLabelLayer() { return edgeLabelLayer; },
    set edgeLabelLayer(val) { edgeLabelLayer = val; },
    get edgePopup() { return edgePopup; },
    set edgePopup(val) { edgePopup = val; },
    get currentEdgeId() { return currentEdgeId; },
    set currentEdgeId(val) { currentEdgeId = val; },
    get currentEdgeData() { return currentEdgeData; },
    set currentEdgeData(val) { currentEdgeData = val; },
    get scaleBar() { return scaleBar; },
    set scaleBar(val) { scaleBar = val; },
    get scaleBarDrag() { return scaleBarDrag; },
    set scaleBarDrag(val) { scaleBarDrag = val; },
    get dragDistanceOverlay() { return dragDistanceOverlay; },
    set dragDistanceOverlay(val) { dragDistanceOverlay = val; },
    
    // 运行时设置
    get nodeTypeOpacityOverrides() { return nodeTypeOpacityOverrides; },
    set nodeTypeOpacityOverrides(val) { nodeTypeOpacityOverrides = val; },
    get nodeTypeSizeOverrides() { return nodeTypeSizeOverrides; },
    set nodeTypeSizeOverrides(val) { nodeTypeSizeOverrides = val; },
    get globalNodeOpacityBoost() { return globalNodeOpacityBoost; },
    set globalNodeOpacityBoost(val) { globalNodeOpacityBoost = val; },
    
    // 模式标志
    get plModeEnabled() { return plModeEnabled; },
    set plModeEnabled(val) { plModeEnabled = val; },
    
    // 回调函数
    get getMapData() { return getMapData; },
    set getMapData(val) { getMapData = val; },
    get getPlayerMode() { return getPlayerMode; },
    set getPlayerMode(val) { getPlayerMode = val; },
    get onNodeSelect() { return onNodeSelect; },
    set onNodeSelect(val) { onNodeSelect = val; },
    get onNodeClick() { return onNodeClick; },
    set onNodeClick(val) { onNodeClick = val; },
    get onSaveAll() { return onSaveAll; },
    set onSaveAll(val) { onSaveAll = val; },
    
    // 常量
    ZS,
    MINZ,
    MAXZ,
    SVG_OFFSET,
    TERRAIN_INFO,
    
    // 重置方法
    reset() {
      nodeEls.clear();
      edgeEls.clear();
      highlightedNodeId = null;
      selId = null;
      pan = null;
      drag = null;
    }
  };
})();

window.FlowState = FlowState;