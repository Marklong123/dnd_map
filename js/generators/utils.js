/**
 * DND 图谱地图 - 生成工具函数模块
 * 共享的工具函数和配置获取
 */

const GenUtils = (() => {
  const { $ } = window.AppUtils;
  
  /**
   * 并发控制函数：限制同时执行的Promise数量
   * @param {number} poolLimit - 并发限制数
   * @param {Array} items - 要处理的项目数组
   * @param {Function} iteratorFn - 迭代函数
   * @returns {Promise<Array>} 所有结果
   */
  async function asyncPool(poolLimit, items, iteratorFn) {
    const results = [];
    const executing = new Set();
    
    for (const [index, item] of items.entries()) {
      const promise = Promise.resolve().then(() => iteratorFn(item, index));
      results.push(promise);
      executing.add(promise);
      
      const clean = () => executing.delete(promise);
      promise.then(clean, clean);
      
      if (executing.size >= poolLimit) {
        await Promise.race(executing);
      }
    }
    
    return Promise.all(results);
  }
  
  /**
   * 获取并发设置
   * @returns {Object} 并发设置对象
   */
  function getConcurrencySettings() {
    return {
      concurrencyLimit: parseInt($('concurrencyLimit')?.value || '3', 10) || 3,
      apiEndpoint: $('concurrencyApiEndpoint')?.value || 'node',
      batchSize: parseInt($('batchSize')?.value || '4', 10) || 4,
      respectRpm: $('concurrencyRespectRpm')?.checked !== false,
      // 并发功能开关
      enableNPC: $('concurrencyEnableNPC')?.checked !== false,
      enableIntel: $('concurrencyEnableIntel')?.checked !== false,
      enableBattleMap: $('concurrencyEnableBattleMap')?.checked === true
    };
  }
  
  // ========== 转场描述/道路名称生成系统 ==========
  
  /**
   * 道路名称词池
   * 使用沉浸感强的名词形式道路名，而非动作描述
   * 根据地形和节点类型生成符合DND风格的道路名
   */
  const TRANSITION_PHRASES = {
    // 通用道路名（当没有特定匹配时使用）
    generic: [
      '旅人路', '商队道', '古老小径', '无名土路', '行者之道',
      '风尘古道', '羊肠小路', '石子路', '林荫道', '尘土路',
      '蜿蜒小道', '狭窄山路', '废弃古道', '隐秘小径', '荒芜路'
    ],
    
    // 根据起点类型的道路名
    fromType: {
      forest: ['林间小径', '猎人路', '伐木道', '橡树路', '精灵古道', '落叶径', '野兽小道', '树影路'],
      mountain: ['山脊道', '峭壁路', '岩石小径', '高山古道', '矮人路', '云端径', '巨人阶梯', '雪线路'],
      swamp: ['沼泽栈道', '苇荡路', '湿地径', '泥沼浮桥', '蛙鸣路', '烂泥道', '枯木桥', '迷雾径'],
      dungeon: ['地牢出口', '暗影通道', '逃生路', '地下密道', '囚徒径', '黑暗阶梯', '石门路'],
      ruins: ['废墟古道', '断壁路', '遗迹径', '荒芜古道', '残垣路', '忘却之径', '荒废大道'],
      cave: ['洞穴通道', '石室小径', '岩洞路', '幽暗道', '地底径', '钟乳石路', '蝙蝠洞道'],
      mine: ['矿道', '矿车轨路', '采掘径', '矿工路', '深坑阶梯', '矿石小道', '塌方路'],
      desert: ['沙漠商道', '驼队路', '绿洲径', '沙丘路', '干涸河床', '流沙道', '烈日路'],
      lake: ['湖畔小径', '水边路', '垂柳道', '渔人路', '波光径', '芦苇路', '码头道'],
      ocean: ['海滨路', '沙滩道', '礁石径', '渔村路', '海风道', '潮汐路', '贝壳径'],
      port: ['码头路', '栈桥道', '海港大道', '水手路', '船坞径', '货运道', '灯塔路'],
      temple: ['朝圣路', '神殿大道', '祭司径', '圣地路', '祈祷道', '钟楼路', '香火径'],
      cemetery: ['墓园路', '亡者径', '送葬道', '石碑路', '幽冥径', '枯叶道', '哀悼路'],
      tower: ['塔楼阶梯', '法师路', '观星径', '塔门道', '尖塔路', '巫师径', '守望道'],
      castle: ['城堡大道', '骑士路', '城门径', '护城道', '城墙路', '领主径', '卫兵道'],
      wilderness: ['荒野小道', '莽原路', '草原径', '灌丛道', '野径', '蛮荒路', '兽道']
    },
    
    // 根据终点类型的道路名
    toType: {
      city: ['城门大道', '市井路', '繁华街', '商业道', '城郭路', '都城大道', '王都径'],
      town: ['镇门路', '集市道', '小镇径', '街巷路', '市镇道', '中心路', '钟楼街'],
      village: ['村道', '田园路', '乡间小径', '村口道', '农舍路', '麦田径', '牧场道'],
      tavern: ['酒馆路', '客栈道', '歇脚径', '旅店街', '醉仙路', '篝火道', '驿路'],
      shop: ['商铺街', '市集道', '店铺路', '商行径', '货栈道', '铺面路', '交易街'],
      camp: ['营地路', '帐篷道', '扎营径', '营火路', '军帐道', '哨站径', '露营道'],
      waystation: ['驿站路', '中途站道', '客舍径', '歇马道', '换马路', '补给站径'],
      temple: ['神殿路', '圣地道', '庙宇径', '祭坛路', '圣堂道', '祈福径', '神迹路'],
      port: ['港口大道', '码头路', '海港街', '渔港道', '船坞径', '航海路', '水手道'],
      faction: ['据点路', '会所道', '公会径', '堂口路', '基地道', '秘密径', '盟会路']
    },
    
    // 根据地形类型的道路名
    byTerrain: {
      road: ['官道', '王道', '商道', '大道', '石板路', '铺砖道', '驿道', '御道', '通衢大道'],
      trail: ['小径', '土路', '羊肠道', '泥路', '草径', '乡道', '便道', '捷径', '田埂路'],
      wilderness: ['荒野道', '无人路', '兽径', '猎人道', '蛮荒路', '草原径', '野外道'],
      river: ['河畔路', '溪边道', '渡口径', '浮桥路', '水边道', '沿河路', '渔舟道'],
      sea: ['航道', '海路', '远洋航线', '近海道', '商船路', '海上通道', '航海径'],
      underground: ['地道', '暗道', '密道', '地下通道', '隧道', '矮人路', '暗影径'],
      portal: ['传送门', '传送阵道', '跃迁路', '魔法门径', '次元道', '瞬移径', '法阵路']
    }
  };
  
  /**
   * 生成转场描述
   * @param {Object} sourceNode - 起点节点
   * @param {Object} targetNode - 终点节点
   * @param {string} terrain - 地形类型（可选）
   * @returns {string} 转场描述
   */
  function generateTransitionLabel(sourceNode, targetNode, terrain) {
    const sourceType = sourceNode?.type || 'poi';
    const targetType = targetNode?.type || 'poi';
    
    // 收集候选描述
    const candidates = [];
    
    // 1. 根据地形类型添加候选
    if (terrain && TRANSITION_PHRASES.byTerrain[terrain]) {
      candidates.push(...TRANSITION_PHRASES.byTerrain[terrain]);
    }
    
    // 2. 根据起点类型添加候选
    if (TRANSITION_PHRASES.fromType[sourceType]) {
      candidates.push(...TRANSITION_PHRASES.fromType[sourceType]);
    }
    
    // 3. 根据终点类型添加候选
    if (TRANSITION_PHRASES.toType[targetType]) {
      candidates.push(...TRANSITION_PHRASES.toType[targetType]);
    }
    
    // 4. 如果没有特定匹配，使用通用描述
    if (candidates.length === 0) {
      candidates.push(...TRANSITION_PHRASES.generic);
    }
    
    // 随机选择一个描述
    const randomIndex = Math.floor(Math.random() * candidates.length);
    return candidates[randomIndex];
  }
  
  /**
   * 根据节点类型推断地形
   * @param {string} sourceType - 起点节点类型
   * @param {string} targetType - 终点节点类型
   * @returns {string} 推断的地形类型
   */
  function inferTerrainFromNodes(sourceType, targetType) {
    // 地下类型
    const undergroundTypes = ['dungeon', 'mine', 'cave', 'ruins'];
    if (undergroundTypes.includes(sourceType) || undergroundTypes.includes(targetType)) {
      return 'underground';
    }
    
    // 水域类型
    const waterTypes = ['port', 'lake', 'ocean'];
    if (waterTypes.includes(sourceType) && waterTypes.includes(targetType)) {
      return 'sea';
    }
    if (waterTypes.includes(sourceType) || waterTypes.includes(targetType)) {
      return 'river';
    }
    
    // 城镇类型 - 通常有大路
    const urbanTypes = ['city', 'town', 'village', 'castle'];
    if (urbanTypes.includes(sourceType) && urbanTypes.includes(targetType)) {
      return 'road';
    }
    if (urbanTypes.includes(sourceType) || urbanTypes.includes(targetType)) {
      return 'trail';
    }
    
    // 荒野类型
    const wildTypes = ['forest', 'mountain', 'swamp', 'desert', 'wilderness'];
    if (wildTypes.includes(sourceType) || wildTypes.includes(targetType)) {
      return 'wilderness';
    }
    
    // 默认小径
    return 'trail';
  }
  
  // 有效的地形类型
  const VALID_TERRAIN_TYPES = ['road', 'trail', 'wilderness', 'river', 'sea', 'underground', 'portal'];
  
  /**
   * 节点类型的规模等级（用于计算距离）
   * 等级越高，节点影响范围越大，与其他节点的距离也越远
   */
  const NODE_SCALE = {
    // 大型定居点（5级）- 大城市/首都
    city: 5,
    // 中型定居点（4级）
    town: 4, castle: 4, port: 4,
    // 小型定居点（3级）
    village: 3, temple: 3, faction: 3,
    // 路边设施（1级）- 通常在道路旁边，距离很近
    tavern: 1, shop: 1, camp: 1, waystation: 1, crossroads: 1, waypoint: 1,
    // 独立建筑（2级）
    tower: 2,
    // 野外地点（2级）
    forest: 2, mountain: 2, swamp: 2, lake: 2, desert: 2, wilderness: 2, plains: 2, ocean: 2,
    // 地下/特殊地点（2级）
    dungeon: 2, mine: 2, cave: 2, ruins: 2, cemetery: 2,
    // 传送门特殊处理
    portal: 0,
    // 默认
    poi: 2
  };
  
  /**
   * 路边设施类型 - 这些节点通常紧邻道路，彼此距离很近
   */
  const ROADSIDE_TYPES = ['tavern', 'shop', 'camp', 'waystation', 'crossroads', 'waypoint'];
  
  /**
   * 节点类型之间的典型距离矩阵（公里）
   * 基于中世纪旅行的真实距离
   */
  const DISTANCE_MATRIX = {
    // ========== 大型定居点（城市）==========
    // 城市之间：100-300公里（相当于2-6天骑马旅程）
    city_city: { min: 100, max: 300, typical: 180 },
    city_town: { min: 30, max: 100, typical: 60 },
    city_village: { min: 15, max: 50, typical: 30 },
    city_port: { min: 20, max: 80, typical: 40 },
    
    // ========== 中型定居点（城镇、城堡）==========
    // 城镇之间：30-80公里（1-2天旅程）
    town_town: { min: 30, max: 80, typical: 50 },
    town_village: { min: 8, max: 30, typical: 15 },
    town_castle: { min: 15, max: 60, typical: 35 },
    castle_castle: { min: 40, max: 120, typical: 70 },
    port_town: { min: 10, max: 50, typical: 25 },
    port_port: { min: 50, max: 200, typical: 100 },
    
    // ========== 小型定居点（村庄）==========
    // 村庄之间：5-20公里（半天到一天步行）
    village_village: { min: 5, max: 20, typical: 10 },
    village_temple: { min: 3, max: 15, typical: 8 },
    village_faction: { min: 5, max: 25, typical: 12 },
    
    // ========== 路边设施（酒馆、商店、营地、岔路）==========
    // 路边设施通常紧邻道路，彼此很近
    tavern_crossroads: { min: 0.1, max: 2, typical: 0.5 },  // 酒馆就在岔路口
    tavern_tavern: { min: 10, max: 40, typical: 20 },       // 酒馆之间间隔一天旅程
    tavern_waystation: { min: 0.5, max: 3, typical: 1 },    // 酒馆和驿站通常相邻
    shop_crossroads: { min: 0.1, max: 1, typical: 0.3 },    // 商店在岔路口
    camp_crossroads: { min: 0.5, max: 3, typical: 1 },      // 营地在岔路附近
    waystation_crossroads: { min: 0.1, max: 1, typical: 0.3 }, // 驿站在岔路口
    crossroads_crossroads: { min: 10, max: 40, typical: 20 },  // 岔路之间
    waypoint_waypoint: { min: 5, max: 20, typical: 10 },    // 路标之间
    
    // 定居点到路边设施
    village_tavern: { min: 1, max: 8, typical: 3 },         // 村口有酒馆
    village_crossroads: { min: 0.5, max: 5, typical: 2 },   // 村庄在岔路附近
    village_waystation: { min: 1, max: 10, typical: 4 },
    town_tavern: { min: 0.5, max: 5, typical: 2 },          // 城镇里有酒馆
    town_crossroads: { min: 1, max: 8, typical: 3 },
    city_tavern: { min: 0.5, max: 3, typical: 1 },          // 城市里有很多酒馆
    city_crossroads: { min: 2, max: 15, typical: 5 },
    
    // ========== 野外地点 ==========
    // 野外地点到定居点
    city_wilderness: { min: 20, max: 80, typical: 40 },
    town_wilderness: { min: 10, max: 50, typical: 25 },
    village_wilderness: { min: 3, max: 20, typical: 10 },
    
    // 野外地点之间
    wilderness_wilderness: { min: 8, max: 40, typical: 20 },
    forest_mountain: { min: 10, max: 50, typical: 25 },
    forest_forest: { min: 5, max: 30, typical: 15 },
    mountain_mountain: { min: 15, max: 60, typical: 35 },
    swamp_forest: { min: 5, max: 25, typical: 12 },
    lake_forest: { min: 3, max: 20, typical: 10 },
    desert_desert: { min: 20, max: 100, typical: 50 },
    
    // 野外地点到路边设施
    forest_tavern: { min: 2, max: 15, typical: 6 },
    forest_crossroads: { min: 1, max: 10, typical: 4 },
    mountain_tavern: { min: 5, max: 25, typical: 12 },
    mountain_crossroads: { min: 3, max: 20, typical: 8 },
    
    // ========== 地下/特殊地点 ==========
    // 定居点到地下城/遗迹
    city_dungeon: { min: 30, max: 120, typical: 60 },
    town_dungeon: { min: 15, max: 80, typical: 40 },
    village_dungeon: { min: 8, max: 50, typical: 25 },
    
    // 地下地点之间
    dungeon_dungeon: { min: 20, max: 80, typical: 45 },
    dungeon_ruins: { min: 5, max: 30, typical: 15 },
    dungeon_cave: { min: 3, max: 20, typical: 10 },
    cave_cave: { min: 5, max: 25, typical: 12 },
    mine_mine: { min: 8, max: 40, typical: 20 },
    ruins_ruins: { min: 10, max: 50, typical: 25 },
    cemetery_village: { min: 1, max: 5, typical: 2 },       // 墓地在村庄附近
    cemetery_town: { min: 1, max: 3, typical: 1.5 },        // 墓地在城镇边上
    
    // 地下地点到路边设施
    dungeon_tavern: { min: 5, max: 30, typical: 15 },
    dungeon_crossroads: { min: 3, max: 25, typical: 12 },
    ruins_tavern: { min: 3, max: 20, typical: 10 },
    cave_tavern: { min: 2, max: 15, typical: 8 },
    
    // ========== 海港相关 ==========
    port_ocean: { min: 0.5, max: 3, typical: 1 },           // 港口就在海边
    port_lake: { min: 0.5, max: 5, typical: 2 },
    ocean_ocean: { min: 50, max: 500, typical: 150 },       // 海上航线
    
    // ========== 传送门 ==========
    portal_any: { min: 0, max: 0, typical: 0 },
    
    // ========== 默认距离 ==========
    default: { min: 8, max: 40, typical: 20 }
  };
  
  /**
   * 获取两个节点类型之间的距离范围（公里）
   * @param {string} type1 - 节点类型1
   * @param {string} type2 - 节点类型2
   * @returns {object} { min, max, typical }
   */
  function getDistanceRange(type1, type2) {
    // 传送门特殊处理
    if (type1 === 'portal' || type2 === 'portal') {
      return DISTANCE_MATRIX.portal_any;
    }
    
    // 尝试精确匹配
    const key1 = `${type1}_${type2}`;
    const key2 = `${type2}_${type1}`;
    if (DISTANCE_MATRIX[key1]) return DISTANCE_MATRIX[key1];
    if (DISTANCE_MATRIX[key2]) return DISTANCE_MATRIX[key2];
    
    // 检查是否涉及路边设施
    const isRoadside1 = ROADSIDE_TYPES.includes(type1);
    const isRoadside2 = ROADSIDE_TYPES.includes(type2);
    
    // 两个都是路边设施 - 距离很近
    if (isRoadside1 && isRoadside2) {
      return { min: 0.2, max: 3, typical: 1 };
    }
    
    // 一个是路边设施 - 根据另一个的规模计算
    if (isRoadside1 || isRoadside2) {
      const otherType = isRoadside1 ? type2 : type1;
      const otherScale = NODE_SCALE[otherType] || 2;
      
      // 路边设施到定居点的距离
      if (otherScale >= 4) {
        // 城市/城镇 - 路边设施在周边
        return { min: 1, max: 10, typical: 4 };
      } else if (otherScale === 3) {
        // 村庄 - 路边设施很近
        return { min: 0.5, max: 5, typical: 2 };
      } else {
        // 野外/地下地点 - 路边设施在入口附近
        return { min: 1, max: 15, typical: 5 };
      }
    }
    
    // 尝试类别匹配
    const scale1 = NODE_SCALE[type1] || 2;
    const scale2 = NODE_SCALE[type2] || 2;
    
    // 根据规模等级计算基础距离（公里）
    // 使用更合理的公式
    const avgScale = (scale1 + scale2) / 2;
    const maxScale = Math.max(scale1, scale2);
    
    // 基础距离：5-10公里每级
    const baseMin = Math.round(avgScale * 3);
    const baseMax = Math.round(maxScale * 15 + avgScale * 5);
    const baseTypical = Math.round((baseMin + baseMax) / 2);
    
    return { min: baseMin, max: baseMax, typical: baseTypical };
  }
  
  /**
   * 根据节点类型估算真实距离
   * @param {string} sourceType - 源节点类型
   * @param {string} targetType - 目标节点类型
   * @param {string} terrain - 地形类型（可选）
   * @returns {number} 估算的距离（公里）
   */
  function estimateRealisticDistance(sourceType, targetType, terrain) {
    const range = getDistanceRange(sourceType, targetType);
    
    // 传送门直接返回0
    if (range.typical === 0) return 0;
    
    // 使用高斯分布生成更自然的随机距离
    // Box-Muller 变换生成正态分布
    const u1 = Math.random();
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1)) * Math.cos(2 * Math.PI * u2);
    
    // 标准差为范围的1/4
    const stdDev = (range.max - range.min) / 4;
    let distance = range.typical + z * stdDev;
    
    // 限制在范围内
    distance = Math.max(range.min, Math.min(range.max, distance));
    
    // 根据地形微调
    if (terrain) {
      const terrainModifiers = {
        'road': 0.9,       // 大路距离略短（道路更直）
        'trail': 1.0,      // 小径标准
        'wilderness': 1.15, // 荒野需要绕行
        'river': 0.95,     // 河流较直接
        'sea': 1.0,        // 海路标准
        'underground': 0.8, // 地下通道距离较短
        'portal': 0        // 传送门无距离
      };
      distance *= terrainModifiers[terrain] || 1.0;
    }
    
    // 四舍五入到整数
    return Math.round(distance);
  }
  
  /**
   * 根据地形类型估算距离系数（用于简单估算）
   * @param {string} terrain - 地形类型
   * @param {number} baseDistance - 基础距离
   * @returns {number} 估算距离
   */
  function estimateDistanceByTerrain(terrain, baseDistance = 10) {
    const terrainFactors = {
      'road': 0.9,       // 大路更直接
      'trail': 1.0,      // 小径标准
      'wilderness': 1.15, // 荒野需要绕行
      'river': 0.95,     // 河流较直接
      'sea': 1.0,        // 海路标准
      'underground': 0.8, // 地下通道较短
      'portal': 0        // 传送门无距离
    };
    return Math.round(baseDistance * (terrainFactors[terrain] || 1.0));
  }
  
  /**
   * 规范化边的距离信息
   * @param {Object} raw - 原始边数据
   * @param {Object} sourceNode - 源节点（可选，用于智能估算）
   * @param {Object} targetNode - 目标节点（可选，用于智能估算）
   * @returns {{ distance: number, terrain: string }}
   */
  function normalizeEdgeDistance(raw, sourceNode = null, targetNode = null) {
    let distance = raw.distance || raw.d;
    let terrain = raw.terrain || raw.t;
    
    // 验证地形类型
    if (!VALID_TERRAIN_TYPES.includes(terrain)) {
      // 如果有节点信息，智能推断地形
      if (sourceNode && targetNode) {
        terrain = inferTerrainFromNodes(sourceNode.type, targetNode.type);
      } else {
        terrain = 'trail'; // 默认小径
      }
    }
    
    // 验证距离
    if (typeof distance !== 'number' || !Number.isFinite(distance) || distance < 0) {
      // 如果有节点信息，使用智能估算
      if (sourceNode && targetNode) {
        distance = estimateRealisticDistance(sourceNode.type, targetNode.type, terrain);
      } else {
        // 回退到简单估算
        distance = estimateDistanceByTerrain(terrain, 10);
      }
    }
    
    // 限制距离范围
    distance = Math.max(0, Math.min(1000, distance));
    
    return { distance, terrain };
  }
  
  // ========== Token 估算系统 ==========
  
  /**
   * 估算文本的 token 数量
   * 使用简化的估算规则：
   * - 英文：约 4 字符 = 1 token
   * - 中文：约 1.5 字符 = 1 token
   * - JSON/代码：约 3 字符 = 1 token
   * @param {string} text - 要估算的文本
   * @returns {number} 估算的 token 数量
   */
  function estimateTokens(text) {
    if (!text || typeof text !== 'string') return 0;
    
    // 统计中文字符数
    const chineseChars = (text.match(/[\u4e00-\u9fff]/g) || []).length;
    // 统计英文单词数（包括数字）
    const englishWords = (text.match(/[a-zA-Z0-9]+/g) || []).length;
    // 统计标点和特殊字符
    const punctuation = (text.match(/[^\u4e00-\u9fff\sa-zA-Z0-9]/g) || []).length;
    // 统计空白字符
    const whitespace = (text.match(/\s/g) || []).length;
    
    // 估算 token 数
    // 中文：每个字符约 0.7 token（因为通常需要额外的 token 表示）
    // 英文单词：每个单词约 1.3 token
    // 标点：每 2-3 个约 1 token
    // JSON 结构符号会增加 token
    const chineseTokens = Math.ceil(chineseChars * 0.7);
    const englishTokens = Math.ceil(englishWords * 1.3);
    const punctuationTokens = Math.ceil(punctuation * 0.5);
    
    return chineseTokens + englishTokens + punctuationTokens;
  }
  
  /**
   * 估算地图生成的 prompt token 数量
   * @param {Object} options - 生成选项
   * @returns {Object} { inputTokens, outputTokens, totalTokens, cost }
   */
  function estimateMapGenerationTokens(options = {}) {
    const { buildQuestlineSysPrompt, buildMapFromQuestsPrompt, buildNodesFirstPrompt, buildSystemPromptForGraph } = window.AppPrompts || {};
    const { $ } = window.AppUtils || {};
    
    const isQuestFirst = $('genModeQuestFirst')?.checked !== false;
    const campaign = $('campaign')?.value?.trim() || '';
    const prompt = $('prompt')?.value?.trim() || '';
    const style = $('style')?.value || 'dark';
    const scope = $('scope')?.value || 'region';
    const ruleSystem = $('ruleSystem')?.value || 'dnd5e';
    const levelMin = parseInt($('levelMin')?.value) || 1;
    const levelMax = parseInt($('levelMax')?.value) || 10;
    const mainQuestCount = parseInt($('mainQuestCount')?.value || '5', 10);
    const sideQuestCount = parseInt($('sideQuestCount')?.value || '3', 10);
    const mainNodesPerStage = parseInt($('mainNodesPerStage')?.value || '2', 10);
    const sideNodesPerQuest = parseInt($('sideNodesPerQuest')?.value || '2', 10);
    
    let systemPrompt = '';
    let userPrompt = '';
    let estimatedOutputTokens = 0;
    
    if (isQuestFirst) {
      // 任务优先模式 - 第一步：生成任务线
      if (typeof buildQuestlineSysPrompt === 'function') {
        systemPrompt = buildQuestlineSysPrompt(ruleSystem, levelMin, levelMax, style);
      }
      userPrompt = `请为以下战役设定生成任务线结构。
战役设定：${campaign}
要求：主线任务包含 ${mainQuestCount} 个阶段，生成 ${sideQuestCount} 条支线任务
风格：${style}，范围：${scope}
${prompt}`;
      
      // 估算输出：每个主线阶段约 200 token，每条支线约 300 token
      estimatedOutputTokens = mainQuestCount * 200 + sideQuestCount * 300 + 500;
    } else {
      // 地图优先模式 - 第一步：生成节点
      if (typeof buildNodesFirstPrompt === 'function') {
        systemPrompt = buildNodesFirstPrompt(ruleSystem, levelMin, levelMax, style, scope);
      }
      const totalNodes = mainQuestCount * mainNodesPerStage + sideQuestCount * sideNodesPerQuest + 2;
      userPrompt = `请为以下战役背景生成地图节点网络。
战役背景：${campaign}
要求：生成约 ${totalNodes} 个节点
风格：${style}，范围：${scope}
${prompt}`;
      
      // 估算输出：每个节点约 150 token，加上边约 50 token
      estimatedOutputTokens = totalNodes * 150 + totalNodes * 50 + 500;
    }
    
    const inputTokens = estimateTokens(systemPrompt) + estimateTokens(userPrompt);
    const outputTokens = estimatedOutputTokens;
    const totalTokens = inputTokens + outputTokens;
    
    // 估算成本（以 GPT-4o-mini 为基准：输入 $0.15/1M，输出 $0.60/1M）
    const inputCost = (inputTokens / 1000000) * 0.15;
    const outputCost = (outputTokens / 1000000) * 0.60;
    const totalCost = inputCost + outputCost;
    
    return {
      inputTokens,
      outputTokens,
      totalTokens,
      inputCost,
      outputCost,
      totalCost,
      isQuestFirst,
      // 详细信息
      details: {
        systemPromptTokens: estimateTokens(systemPrompt),
        userPromptTokens: estimateTokens(userPrompt),
        campaignTokens: estimateTokens(campaign),
        promptTokens: estimateTokens(prompt)
      }
    };
  }
  
  /**
   * 格式化 token 数量显示
   * @param {number} tokens - token 数量
   * @returns {string} 格式化的字符串
   */
  function formatTokenCount(tokens) {
    if (tokens < 1000) return tokens.toString();
    if (tokens < 10000) return (tokens / 1000).toFixed(1) + 'k';
    return Math.round(tokens / 1000) + 'k';
  }
  
  /**
   * 格式化成本显示
   * @param {number} cost - 成本（美元）
   * @returns {string} 格式化的字符串
   */
  function formatCost(cost) {
    if (cost < 0.001) return '< $0.001';
    if (cost < 0.01) return '$' + cost.toFixed(4);
    if (cost < 0.1) return '$' + cost.toFixed(3);
    return '$' + cost.toFixed(2);
  }
  
  /**
   * 获取完整生成流程的 token 估算
   * 包括多步骤的累计估算
   * @returns {Object} 完整的估算信息
   */
  function estimateFullGenerationTokens() {
    const { $ } = window.AppUtils || {};
    
    const isQuestFirst = $('genModeQuestFirst')?.checked !== false;
    const mainQuestCount = parseInt($('mainQuestCount')?.value || '5', 10);
    const sideQuestCount = parseInt($('sideQuestCount')?.value || '3', 10);
    const mainNodesPerStage = parseInt($('mainNodesPerStage')?.value || '2', 10);
    const sideNodesPerQuest = parseInt($('sideNodesPerQuest')?.value || '2', 10);
    const totalNodes = mainQuestCount * mainNodesPerStage + sideQuestCount * sideNodesPerQuest + 2;
    
    // 获取第一步的估算
    const step1 = estimateMapGenerationTokens();
    
    // 估算第二步
    let step2InputTokens = 0;
    let step2OutputTokens = 0;
    
    if (isQuestFirst) {
      // 第二步：根据任务线生成地图
      // 系统 prompt 约 2000 token + 任务线数据约 1000 token + 用户输入
      step2InputTokens = 2000 + (mainQuestCount + sideQuestCount) * 200 + step1.details.campaignTokens;
      // 输出：节点和边
      step2OutputTokens = totalNodes * 100 + totalNodes * 30 + 300;
    } else {
      // 第二步：根据节点生成任务线
      // 系统 prompt 约 1500 token + 节点数据
      step2InputTokens = 1500 + totalNodes * 50 + step1.details.campaignTokens;
      // 输出：任务线结构
      step2OutputTokens = mainQuestCount * 200 + sideQuestCount * 300 + 500;
    }
    
    // 第三步（仅地图优先模式）：应用任务线到地图
    let step3InputTokens = 0;
    let step3OutputTokens = 0;
    if (!isQuestFirst) {
      // 这一步主要是本地处理，不需要 AI 调用
      step3InputTokens = 0;
      step3OutputTokens = 0;
    }
    
    const totalInputTokens = step1.inputTokens + step2InputTokens + step3InputTokens;
    const totalOutputTokens = step1.outputTokens + step2OutputTokens + step3OutputTokens;
    const totalTokens = totalInputTokens + totalOutputTokens;
    
    // 成本计算
    const inputCost = (totalInputTokens / 1000000) * 0.15;
    const outputCost = (totalOutputTokens / 1000000) * 0.60;
    const totalCost = inputCost + outputCost;
    
    return {
      step1,
      step2: {
        inputTokens: step2InputTokens,
        outputTokens: step2OutputTokens,
        totalTokens: step2InputTokens + step2OutputTokens
      },
      step3: {
        inputTokens: step3InputTokens,
        outputTokens: step3OutputTokens,
        totalTokens: step3InputTokens + step3OutputTokens
      },
      total: {
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens,
        inputCost,
        outputCost,
        totalCost
      },
      isQuestFirst,
      steps: isQuestFirst ? 2 : 3,
      nodeCount: totalNodes,
      questCount: mainQuestCount + sideQuestCount
    };
  }
  
  /**
   * 估算战役内容生成的 Token 消耗
   * 包括：任务链、NPC、情报、战斗地图
   * @param {number} extraNPCCount - 额外NPC数量（任务外的背景角色）
   * @returns {Object} 完整的估算信息
   */
  function estimateCampaignContentTokens(extraNPCCount = 3) {
    const { MapData } = window;
    const nodes = MapData?.mapData?.nodes || [];
    const npcs = MapData?.mapData?.npcs || [];
    const questChains = MapData?.mapData?.detailedQuestChains || [];
    const nodeCount = nodes.length;
    
    // 统计已有情报和战斗地图的节点数
    let nodesWithIntel = 0;
    let nodesWithBattleMap = 0;
    nodes.forEach(n => {
      if (n.intel && n.intel.trim()) nodesWithIntel++;
      if (n.battleMap && n.battleMap.objects && n.battleMap.objects.length > 0) nodesWithBattleMap++;
    });
    
    const nodesNeedIntel = nodeCount - nodesWithIntel;
    const nodesNeedBattleMap = nodeCount - nodesWithBattleMap;
    
    // ========== 任务链生成估算 ==========
    // 系统 prompt 约 2000 token + 节点数据 + 用户输入
    const questChainInputTokens = nodeCount > 0
      ? 2000 + nodeCount * 80 + 500
      : 2500;
    // 每条任务链约 500 token（包含阶段、描述、奖励等）
    const estimatedQuestCount = Math.max(3, Math.ceil(nodeCount / 3));
    const questChainOutputTokens = estimatedQuestCount * 500 + 300;
    
    // ========== NPC 生成估算 ==========
    // 系统 prompt 约 1500 token + 节点/任务数据
    const npcInputTokens = 1500 + nodeCount * 50 + questChains.length * 100;
    // 每个 NPC 约 300 token（包含属性、背景、服务等）
    // 任务相关NPC + 额外背景NPC
    const questRelatedNPCCount = Math.max(3, Math.ceil(nodeCount * 0.7) + Math.ceil(questChains.length * 1.5));
    const estimatedNPCCount = questRelatedNPCCount + (extraNPCCount || 0);
    const npcOutputTokens = estimatedNPCCount * 300 + 200;
    
    // ========== 情报生成估算 ==========
    // 每个节点的情报生成：系统 prompt 约 800 token + 节点信息
    const intelInputPerNode = 800 + 150;
    // 每个节点的情报输出约 400 token
    const intelOutputPerNode = 400;
    const intelTotalInputTokens = nodesNeedIntel * intelInputPerNode;
    const intelTotalOutputTokens = nodesNeedIntel * intelOutputPerNode;
    
    // ========== 战斗地图生成估算 ==========
    // 每个节点的战斗地图生成：系统 prompt 约 1200 token + 节点信息
    const battleMapInputPerNode = 1200 + 200;
    // 每个节点的战斗地图输出约 600 token（JSON 结构）
    const battleMapOutputPerNode = 600;
    const battleMapTotalInputTokens = nodesNeedBattleMap * battleMapInputPerNode;
    const battleMapTotalOutputTokens = nodesNeedBattleMap * battleMapOutputPerNode;
    
    // ========== 汇总 ==========
    const totalInputTokens = questChainInputTokens + npcInputTokens + intelTotalInputTokens + battleMapTotalInputTokens;
    const totalOutputTokens = questChainOutputTokens + npcOutputTokens + intelTotalOutputTokens + battleMapTotalOutputTokens;
    const totalTokens = totalInputTokens + totalOutputTokens;
    
    // 成本计算（以 GPT-4o-mini 为基准）
    const inputCost = (totalInputTokens / 1000000) * 0.15;
    const outputCost = (totalOutputTokens / 1000000) * 0.60;
    const totalCost = inputCost + outputCost;
    
    return {
      questChains: {
        inputTokens: questChainInputTokens,
        outputTokens: questChainOutputTokens,
        totalTokens: questChainInputTokens + questChainOutputTokens,
        estimatedCount: estimatedQuestCount,
        existingCount: questChains.length
      },
      npcs: {
        inputTokens: npcInputTokens,
        outputTokens: npcOutputTokens,
        totalTokens: npcInputTokens + npcOutputTokens,
        estimatedCount: estimatedNPCCount,
        existingCount: npcs.length
      },
      intel: {
        inputTokens: intelTotalInputTokens,
        outputTokens: intelTotalOutputTokens,
        totalTokens: intelTotalInputTokens + intelTotalOutputTokens,
        nodesNeed: nodesNeedIntel,
        nodesHave: nodesWithIntel
      },
      battleMaps: {
        inputTokens: battleMapTotalInputTokens,
        outputTokens: battleMapTotalOutputTokens,
        totalTokens: battleMapTotalInputTokens + battleMapTotalOutputTokens,
        nodesNeed: nodesNeedBattleMap,
        nodesHave: nodesWithBattleMap
      },
      total: {
        inputTokens: totalInputTokens,
        outputTokens: totalOutputTokens,
        totalTokens,
        inputCost,
        outputCost,
        totalCost
      },
      nodeCount,
      apiCalls: {
        questChains: 1,
        npcs: 1,
        intel: nodesNeedIntel,
        battleMaps: nodesNeedBattleMap,
        total: 2 + nodesNeedIntel + nodesNeedBattleMap
      }
    };
  }
  
  return {
    asyncPool,
    getConcurrencySettings,
    TRANSITION_PHRASES,
    generateTransitionLabel,
    inferTerrainFromNodes,
    VALID_TERRAIN_TYPES,
    NODE_SCALE,
    DISTANCE_MATRIX,
    getDistanceRange,
    estimateRealisticDistance,
    estimateDistanceByTerrain,
    normalizeEdgeDistance,
    // Token 估算函数
    estimateTokens,
    estimateMapGenerationTokens,
    formatTokenCount,
    formatCost,
    estimateFullGenerationTokens,
    estimateCampaignContentTokens
  };
})();

window.GenUtils = GenUtils;