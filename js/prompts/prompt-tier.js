/**
 * DND 图谱地图 - 难度层级配置
 */

/**
 * 根据自定义等级区间生成tier配置
 * @param {number} levelMin - 最小等级
 * @param {number} levelMax - 最大等级
 * @returns {Object} tier配置对象
 */
function buildCustomTierConfig(levelMin, levelMax) {
  levelMin = Math.max(1, Math.min(20, parseInt(levelMin) || 1));
  levelMax = Math.max(levelMin, Math.min(20, parseInt(levelMax) || 10));
  
  // 根据等级范围确定敌人和奖励类型
  let enemies, rewards, desc;
  
  if (levelMax <= 4) {
    desc = "入门冒险者，本地威胁";
    enemies = "地精、强盗、骷髅、低级亡灵、野兽";
    rewards = "少量金币（10-100gp）、普通装备、偶见不常见魔法物品";
  } else if (levelMax <= 10) {
    desc = "区域英雄，影响一方";
    enemies = "食人魔、吸血鬼衍体、元素生物、小型龙类、巨人";
    rewards = "金币（100-1000gp）、不常见/稀有魔法物品、地产";
  } else if (levelMax <= 16) {
    desc = "王国守护者，大陆知名";
    enemies = "巨龙成年体、巫妖、深渊恶魔、远古元素";
    rewards = "大量金币（1000-10000gp）、稀有/极稀有物品、爵位、领地";
  } else {
    desc = "传奇人物，位面级威胁";
    enemies = "远古龙、大恶魔、神裔、位面领主";
    rewards = "海量金币、传说物品、神器碎片、神性眷顾";
  }
  
  return {
    level: `${levelMin}-${levelMax}级`,
    desc,
    enemies,
    rewards
  };
}

/**
 * 获取难度层级配置（支持自定义等级区间）
 * @param {string|number} levelMinOrTier - 最小等级或旧式tier key
 * @param {number} levelMax - 最大等级（可选）
 * @returns {Object} tier配置对象
 */
function getTierConfig(levelMinOrTier, levelMax) {
  const DIFFICULTY_TIER_CONFIG = window.AppConfig.DIFFICULTY_TIER_CONFIG;
  
  // 如果传入的是旧式tier key（向后兼容）
  if (typeof levelMinOrTier === 'string' && DIFFICULTY_TIER_CONFIG[levelMinOrTier]) {
    return DIFFICULTY_TIER_CONFIG[levelMinOrTier];
  }
  
  // 使用自定义等级区间
  return buildCustomTierConfig(levelMinOrTier, levelMax);
}

/**
 * 构建规则系统上下文
 * @param {string} ruleSystem - 规则系统ID
 * @param {string|number} levelMinOrTier - 最小等级或旧式tier key
 * @param {number} levelMax - 最大等级（可选）
 * @returns {string} 规则系统上下文字符串
 */
function buildRuleSystemContext(ruleSystem, levelMinOrTier, levelMax) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  
  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);
  
  return `【规则系统】${rule.name}
- 检定方式：${rule.checkType}
- 生命值系统：${rule.hpStyle}
- 挑战等级范围：${rule.crRange}
- 核心关键词：${rule.keywords}

【难度层级】${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}
- 典型奖励：${tier.rewards}`;
}

// 导出模块
window.PromptTier = {
  buildCustomTierConfig,
  getTierConfig,
  buildRuleSystemContext
};