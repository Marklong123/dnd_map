/**
 * DND 图谱地图 - 规则系统Prompt配置管理
 */

// 规则系统Prompt配置存储键
const RULE_PROMPTS_STORAGE_KEY = 'dndMap_ruleSystemPrompts';

// 默认规则系统Prompt配置
const DEFAULT_RULE_SYSTEM_PROMPTS = {
  "dnd5e": {
    questGuide: `【D&D 5e 任务风格】
- 任务结构：遭遇战、探索、社交三支柱平衡
- 阶段设计：包含战斗遭遇(使用CR敌人)、技能挑战、角色扮演机会
- 奖励导向：经验值、金币、魔法物品、声望
- 典型目标：击败Boss、解救人质、获取神器、阻止邪恶仪式
- 秘密信息：包含怪物弱点、隐藏宝箱、NPC隐藏动机`,
    terms: `【D&D术语规范】
使用D&D术语：
✓ 法术位、施法等级、法术槽
✓ AC（护甲等级）、HP（生命值）
✓ 先攻、优势/劣势
✓ DC检定、豁免检定
✓ 魔法物品、神器
✓ 法师、牧师、圣武士等D&D职业`,
    npcGuide: `【D&D 5e NPC设计】
- 使用D&D种族：人类、精灵、矮人、半身人、龙裔、提夫林、半兽人等
- 使用D&D职业：战士、法师、牧师、盗贼、游侠、圣武士、术士、吟游诗人、德鲁伊、武僧、邪术师等
- 阵营系统：九宫格阵营（LG/NG/CG/LN/N/CN/LE/NE/CE）
- 能力描述使用D&D术语：法术位、先攻、优势/劣势、豁免检定`,
    rewardGuide: `【D&D 5e 奖励指南】
- 金币奖励基准：根据等级层级调整
- XP奖励：根据任务难度和怪物CR计算，主线任务给予额外50%奖励
- 魔法物品：根据稀有度设置匹配层级
- 非物质奖励：声望（与势力关系）、盟友（NPC关系改善）、情报（隐藏线索）、特权（进入禁区）`
  },
  "coc7": {
    questGuide: `【克苏鲁的呼唤 7版 任务风格】
- 任务结构：调查→发现→恐怖→抉择，注重氛围和心理恐惧
- 阶段设计：线索收集、理智检定、推进检定场景
- 奖励导向：真相揭露、生存本身、理智保留
- 典型目标：调查神秘事件、阻止邪教仪式、封印远古恐怖（通常是暂时的）
- 秘密信息：SAN值损失触发点、隐藏真相的层次、NPC的疯狂程度
- 特别注意：任务目标往往是"延缓"而非"战胜"，强调恐怖氛围和道德困境`,
    terms: `【COC术语规范 - 极其重要】
必须使用的COC术语：
✓ 理智值(SAN)、理智检定、SAN损失（如"1/1d6"格式）
✓ 技能检定（百分比形式，如"侦查检定 难度：困难"）
✓ 推进检定、奖励骰、惩罚骰
✓ 灵感、幸运值、信用评级
✓ 神话知识、克苏鲁神话技能

禁止使用的D&D术语：
✗ 法术位、施法等级、法术槽
✗ AC（护甲等级）、HP（生命值）
✗ 先攻、优势/劣势
✗ DC检定（改用"难度：普通/困难/极难"）
✗ 豁免检定（改用"对抗检定"或具体技能检定）
✗ 魔法物品、神器（改用"神话物品"、"被诅咒的遗物"）
✗ 法师、牧师、圣武士等D&D职业`,
    npcGuide: `【克苏鲁的呼唤 7版 NPC设计】
- 使用1920s或现代背景的普通人职业：教授、记者、私家侦探、医生、图书管理员、艺术家、警察、水手等
- 不使用任何奇幻种族或魔法职业（禁止使用精灵、矮人、法师、牧师等D&D术语）
- 没有阵营系统，改用道德倾向描述：正直、贪婪、疯狂、虔诚、理性等
- 能力描述使用COC术语：技能百分比、理智值、幸运值、信用评级
- 禁止出现任何D&D术语：禁止"法术位"、"AC"、"豁免"、"先攻"、"职业等级"等`,
    rewardGuide: `【克苏鲁的呼唤 7版 奖励指南】
- 金钱奖励：符合1920s物价，1-100美元小任务，100-1000美元大案
- 理智奖励：完成任务恢复1d6 SAN，阻止邪恶仪式恢复1d10 SAN
- 神话知识：获得克苏鲁神话技能点或神话典籍
- 非物质奖励：社会地位、人脉关系、安全屋、可靠联系人
- 生存本身就是奖励：强调调查员的心理创伤和成长

【COC奖励术语规范】
禁止使用的奖励类型：
✗ 魔法物品、神器、附魔装备
✗ 经验值XP、等级提升
✗ 法术卷轴、魔法药水

应该使用的奖励类型：
✓ 神话典籍（会增加克苏鲁神话技能，但可能损失SAN）
✓ 被诅咒的遗物（往往有代价）
✓ 人脉和情报
✓ 理智恢复（有限的）
✓ 技能经验（特定技能提升百分比）`
  },
  "coc6": {
    questGuide: `【克苏鲁的呼唤 6版 任务风格】
- 任务结构：调查→发现→恐怖→抉择
- 阶段设计：线索收集、理智检定、灵感检定场景
- 奖励导向：真相揭露、生存本身
- 典型目标：调查神秘事件、阻止邪教仪式`,
    terms: `【COC 6版术语规范】
- 使用：理智值SAN、技能百分比检定、灵感
- 禁止：任何D&D术语如法术位、AC、DC等`,
    npcGuide: `【克苏鲁的呼唤 6版 NPC设计】
- 使用1920s或现代背景的普通人职业
- 不使用任何奇幻种族或魔法职业
- 能力描述使用COC术语：技能百分比、理智值SAN、灵感
- 禁止出现任何D&D术语`,
    rewardGuide: `【克苏鲁的呼唤 6版 奖励指南】
- 金钱奖励：符合时代物价
- 理智奖励：完成任务恢复SAN
- 神话知识：获得克苏鲁神话技能
- 禁止使用任何D&D风格的魔法物品或XP奖励`
  },
  "pf2e": {
    questGuide: `【Pathfinder 2e 任务风格】
- 任务结构：三动作系统战术战斗、技能挑战、社交
- 阶段设计：符合PF2等级曲线的挑战
- 奖励导向：XP、金币、魔法物品
- 典型目标：探索、战斗、社交多元化`,
    terms: `【PF2e术语规范】
使用PF2术语：
✓ 三动作系统、反应、专注
✓ AC、HP、等级
✓ 技能检定DC
✓ 魔法物品等级`,
    npcGuide: `【Pathfinder 2e NPC设计】
- 使用PF2种族：人类、精灵、矮人、半身人、地精、兽人等
- 使用PF2职业和原型：战士、法师、牧师、盗贼等
- 能力描述使用PF2术语：三动作系统、反应、专注`,
    rewardGuide: `【Pathfinder 2e 奖励指南】
- 金币奖励：参考等级财富表
- XP奖励：标准遭遇给予对应等级XP
- 魔法物品：符合等级的物品`
  },
  "custom": {
    questGuide: `【通用TRPG 任务风格】
- 任务结构：灵活设计，适应任何规则系统
- 阶段设计：探索、战斗、社交、谜题均衡
- 奖励导向：根据系统调整
- 典型目标：冒险、解谜、拯救、探索
- 秘密信息：剧情转折、隐藏真相、NPC秘密`,
    terms: `【自定义术语规范】
根据您使用的规则系统，在这里定义：
- 必须使用的术语
- 禁止使用的术语
- 特殊格式要求`,
    npcGuide: `【通用NPC设计】
- 根据世界观选择合适的种族和职业
- 能力描述符合世界观设定`,
    rewardGuide: `【通用奖励指南】
- 根据世界观合理设置奖励
- 物质奖励：金币、物品、装备
- 非物质奖励：声望、盟友、情报、特权`
  }
};

// 当前使用的规则系统Prompt配置（运行时合并默认值和用户自定义）
let ruleSystemPrompts = null;

/**
 * 获取规则系统Prompt配置
 * @returns {Object} 规则系统Prompt配置对象
 */
function getRuleSystemPrompts() {
  if (ruleSystemPrompts === null) {
    // 尝试从localStorage加载
    try {
      const saved = localStorage.getItem(RULE_PROMPTS_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        // 合并默认值和用户自定义（用户自定义优先）
        ruleSystemPrompts = {};
        for (const key of Object.keys(DEFAULT_RULE_SYSTEM_PROMPTS)) {
          ruleSystemPrompts[key] = {
            ...DEFAULT_RULE_SYSTEM_PROMPTS[key],
            ...(parsed[key] || {})
          };
        }
        // 添加用户可能创建的新规则系统
        for (const key of Object.keys(parsed)) {
          if (!ruleSystemPrompts[key]) {
            ruleSystemPrompts[key] = parsed[key];
          }
        }
      } else {
        ruleSystemPrompts = JSON.parse(JSON.stringify(DEFAULT_RULE_SYSTEM_PROMPTS));
      }
    } catch (e) {
      console.warn('加载规则系统Prompt配置失败，使用默认值:', e);
      ruleSystemPrompts = JSON.parse(JSON.stringify(DEFAULT_RULE_SYSTEM_PROMPTS));
    }
  }
  return ruleSystemPrompts;
}

/**
 * 保存规则系统Prompt配置
 * @param {Object} prompts - 规则系统Prompt配置对象
 * @returns {boolean} 是否保存成功
 */
function saveRuleSystemPrompts(prompts) {
  ruleSystemPrompts = prompts;
  try {
    localStorage.setItem(RULE_PROMPTS_STORAGE_KEY, JSON.stringify(prompts));
    return true;
  } catch (e) {
    console.error('保存规则系统Prompt配置失败:', e);
    return false;
  }
}

/**
 * 获取单个规则系统的Prompt配置
 * @param {string} ruleSystem - 规则系统ID
 * @returns {Object} 该规则系统的Prompt配置
 */
function getRulePromptConfig(ruleSystem) {
  const prompts = getRuleSystemPrompts();
  return prompts[ruleSystem] || prompts["custom"];
}

/**
 * 保存单个规则系统的Prompt配置
 * @param {string} ruleSystem - 规则系统ID
 * @param {Object} config - 配置对象
 * @returns {boolean} 是否保存成功
 */
function saveRulePromptConfig(ruleSystem, config) {
  const prompts = getRuleSystemPrompts();
  prompts[ruleSystem] = {
    ...prompts[ruleSystem],
    ...config
  };
  return saveRuleSystemPrompts(prompts);
}

/**
 * 重置单个规则系统的Prompt配置为默认值
 * @param {string} ruleSystem - 规则系统ID
 * @returns {boolean} 是否重置成功
 */
function resetRulePromptConfig(ruleSystem) {
  const prompts = getRuleSystemPrompts();
  if (DEFAULT_RULE_SYSTEM_PROMPTS[ruleSystem]) {
    prompts[ruleSystem] = JSON.parse(JSON.stringify(DEFAULT_RULE_SYSTEM_PROMPTS[ruleSystem]));
    return saveRuleSystemPrompts(prompts);
  }
  return false;
}

/**
 * 导出所有规则系统Prompt配置
 * @returns {string} JSON字符串
 */
function exportRuleSystemPrompts() {
  return JSON.stringify(getRuleSystemPrompts(), null, 2);
}

/**
 * 导入规则系统Prompt配置
 * @param {string} jsonString - JSON字符串
 * @returns {boolean} 是否导入成功
 */
function importRuleSystemPrompts(jsonString) {
  try {
    const imported = JSON.parse(jsonString);
    // 验证格式
    for (const key of Object.keys(imported)) {
      if (typeof imported[key] !== 'object') {
        throw new Error(`规则系统 "${key}" 的配置格式无效`);
      }
    }
    return saveRuleSystemPrompts(imported);
  } catch (e) {
    console.error('导入规则系统Prompt配置失败:', e);
    return false;
  }
}

// 导出模块
window.PromptConfig = {
  RULE_PROMPTS_STORAGE_KEY,
  DEFAULT_RULE_SYSTEM_PROMPTS,
  getRuleSystemPrompts,
  saveRuleSystemPrompts,
  getRulePromptConfig,
  saveRulePromptConfig,
  resetRulePromptConfig,
  exportRuleSystemPrompts,
  importRuleSystemPrompts
};