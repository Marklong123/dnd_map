/**
 * DND 图谱地图 - 详细任务链Prompt
 */

/**
 * 构建详细任务链Prompt
 */
function buildDetailedQuestChainPrompt(ruleSystem, levelMinOrTier, levelMax, style, rewardSettings = {}) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;
  
  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);
  
  // 奖励设置
  const multiplier = parseFloat(rewardSettings.multiplier) || 1;
  const magicFreq = rewardSettings.magicItemFrequency || "uncommon";
  const includeNonMaterial = rewardSettings.includeNonMaterialRewards !== false;
  
  // 根据规则系统定制奖励指南
  const ruleRewardGuides = {
    "dnd5e": `【D&D 5e 奖励指南】
- 金币奖励基准：${tier.level === "1-4级" ? "10-100gp" : tier.level === "5-10级" ? "100-500gp" : tier.level === "11-16级" ? "500-5000gp" : "5000-50000gp"}
- XP奖励：根据任务难度和怪物CR计算，主线任务给予额外50%奖励
- 魔法物品：${magicFreq === "rare" ? "仅Boss战后掉落，稀有度匹配层级" : magicFreq === "common" ? "每个重要任务步骤都可能获得" : "重要任务完成时获得，稀有度略低于层级上限"}
- 非物质奖励：${includeNonMaterial ? "声望（与势力关系）、盟友（NPC关系改善）、情报（隐藏线索）、特权（进入禁区）" : "不生成"}
- 典型物品（${tier.level}）：${tier.rewards}`,

    "coc7": `【克苏鲁的呼唤 7版 奖励指南】
- 金钱奖励：符合1920s物价，1-100美元小任务，100-1000美元大案
- 理智奖励：完成任务恢复1d6 SAN，阻止邪恶仪式恢复1d10 SAN
- 神话知识：获得克苏鲁神话技能点或神话典籍
- 非物质奖励：${includeNonMaterial ? "社会地位、人脉关系、安全屋、可靠联系人" : "不生成"}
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
✓ 技能经验（特定技能提升百分比）`,

    "coc6": `【克苏鲁的呼唤 6版 奖励指南】
- 金钱奖励：符合时代物价
- 理智奖励：完成任务恢复SAN
- 神话知识：获得克苏鲁神话技能
- 禁止使用任何D&D风格的魔法物品或XP奖励`,

    "pf2e": `【Pathfinder 2e 奖励指南】
- 金币奖励：参考等级财富表，${tier.level}对应的标准财富
- XP奖励：标准遭遇给予对应等级XP
- 魔法物品：${magicFreq === "rare" ? "仅重大任务奖励" : magicFreq === "common" ? "符合等级的常见物品" : "不常见物品作为特殊奖励"}
- 非物质奖励：${includeNonMaterial ? "声望点数、公会特权、NPC好感度" : "不生成"}`,

    "custom": `【通用奖励指南】
- 根据世界观合理设置奖励
- 物质奖励：金币、物品、装备
- 非物质奖励：${includeNonMaterial ? "声望、盟友、情报、特权" : "不生成"}`
  };
  
  // 根据风格调整奖励描述
  const styleRewardNotes = {
    "parchment": "奖励描述采用古典措辞：'皇家宝库的赏金'、'祝福之剑'、'圣骑士团的认可'",
    "dark": "奖励往往伴随代价或诅咒：'被诅咒的宝藏'、'危险的知识'、'不稳定的盟友'",
    "bright": "奖励光明正面：'英雄的勋章'、'王国的感谢'、'神圣遗物'",
    "nautical": "海洋主题奖励：'海盗宝藏'、'航海图'、'港口通行证'、'船只改装'",
    "sci-fi": "科幻魔法融合：'能量核心'、'改造插件'、'星际信用'、'AI助手'"
  };
  
  // 根据规则系统定制技能检定格式
  const skillCheckFormat = {
    "dnd5e": `"skillChecks": [
            {
              "skill": "技能名称（如：察觉、调查、说服）",
              "dc": 15,
              "consequence": "成功/失败后果"
            }
          ]`,
    "coc7": `"skillChecks": [
            {
              "skill": "技能名称（如：侦查、图书馆使用、心理学）",
              "difficulty": "普通/困难/极难",
              "sanLoss": "失败时SAN损失（如 0/1d4）",
              "consequence": "成功/失败后果"
            }
          ]`,
    "coc6": `"skillChecks": [
            {
              "skill": "技能名称",
              "difficulty": "普通/困难",
              "sanLoss": "失败时SAN损失",
              "consequence": "成功/失败后果"
            }
          ]`,
    "custom": `"skillChecks": [
            {
              "skill": "技能名称",
              "difficulty": "难度描述",
              "consequence": "成功/失败后果"
            }
          ]`
  };
  
  // COC特有的任务设计原则
  const cocTaskPrinciples = (ruleSystem === "coc7" || ruleSystem === "coc6") ? `
【COC任务设计特别注意 - 极其重要】
1. **调查为主**：COC是调查类游戏，战斗应该是最后手段且往往致命
2. **恐怖氛围**：每个场景都应该有令人不安的细节描述
3. **SAN机制**：合理设置SAN损失触发点，格式为"成功/失败"（如1/1d6）
4. **真相层次**：信息应该逐层揭露，越深入越恐怖
5. **道德困境**：玩家经常需要在两难中抉择
6. **死亡风险**：直面神话生物往往意味着死亡或疯狂
7. **禁止D&D元素**：绝对不能出现法术位、AC、HP、先攻、魔法物品等D&D术语` : '';

  const isCOC = ruleSystem === "coc7" || ruleSystem === "coc6";

  return `${rule.name}详细任务链设计师。只输出严格JSON。

【规则系统】${rule.name}
- 难度层级：${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}
- 奖励倍率：×${multiplier}
- 规则关键词：${rule.keywords}

${ruleRewardGuides[ruleSystem] || ruleRewardGuides["custom"]}

【奖励风格】
${styleRewardNotes[style] || styleRewardNotes["dark"]}
${cocTaskPrinciples}

【任务链设计原则】
1. **可运行性**：每个任务步骤都有明确的触发条件、目标和完成标准
2. **NPC驱动**：任务由NPC发起，通过NPC推进，NPC参与结局
3. **多路径**：提供多种完成方式（${isCOC ? "调查/潜行/社交/逃跑" : "战斗/潜行/外交/魔法"}等）
4. **连锁反应**：任务选择影响后续剧情和NPC态度
5. **奖励合理**：奖励必须符合${rule.name}规则系统和世界观
6. **关联性**：NPC ID必须使用提供的NPC列表中的有效ID，地点必须使用有效的节点ID

【主线任务详细化要求 - 极其重要】
主线任务的每个步骤必须非常详细，包含：
1. **详细描述**：不少于100字的步骤描述，说明玩家需要做什么、会遇到什么
2. **多个目标**：每个步骤至少2-4个具体objectives
3. **技能检定**：每个步骤至少1-2个skillChecks，使用${rule.name}的检定格式
4. **${isCOC ? "威胁信息" : "敌人信息"}**：${isCOC ? "如果有神话生物，详细描述其恐怖特征和SAN损失" : "如果有战斗，详细列出敌人类型、数量、CR、战术"}
5. **对话内容**：提供完整的intro/progress/complete三段对话
6. **分支选择**：提供至少1-2个分支条件和对应结果
7. **步骤奖励**：每个重要步骤都有即时奖励（${isCOC ? "线索、人脉或少量SAN恢复" : "金币、物品或信息"}）

【关联规则 - 极其重要】
- questGiverId 必须是【可用NPC】列表中的有效NPC ID
- locationId 必须是【地图节点】列表中的有效节点ID
- npcsInvolved 数组中的每个ID都必须是有效的NPC ID
- 每个步骤要指定在小地图上的具体位置（battleMapPosition），方便生成小地图时关联

【输出格式】
{
  "questChains": [
    {
      "id": "任务链ID",
      "name": "任务链名称",
      "type": "main/side",
      "description": "任务链整体描述",
      "questGiverId": "任务发布者NPC的ID（必须是有效NPC ID）",
      "questGiverName": "NPC名字（冗余显示用）",
      "rewards": {
        "gold": 100,
        "xp": 500,
        "items": [
          {
            "name": "物品名称",
            "type": "weapon/armor/consumable/magic/misc",
            "rarity": "common/uncommon/rare/very_rare/legendary",
            "description": "物品描述"
          }
        ],
        "reputation": "声望变化描述",
        "nonMaterial": [
          {
            "type": "ally/info/privilege/title",
            "name": "奖励名称",
            "description": "具体描述"
          }
        ]
      },
      "steps": [
        {
          "id": "步骤ID",
          "name": "步骤名称",
          "description": "步骤描述",
          "locationId": "地点节点ID（必须是有效节点ID）",
          "locationName": "地点名称（冗余显示用）",
          "battleMapPosition": {
            "description": "在小地图上的具体位置描述，如'酒馆二楼密室'",
            "entityType": "poi/treasure/enemy/npc",
            "suggestedName": "建议的实体名称"
          },
          "objectives": [
            {
              "type": "kill/collect/talk/explore/escort/defend",
              "target": "目标描述",
              "targetNpcId": "如果目标是NPC则填写NPC ID",
              "count": 1,
              "optional": false
            }
          ],
          "npcsInvolved": [
            {
              "npcId": "NPC的ID（必须有效）",
              "npcName": "NPC名字",
              "role": "角色作用（任务给予者/线索提供者/敌人/盟友等）"
            }
          ],
          "${isCOC ? "threats" : "enemies"}": [
            {
              "name": "${isCOC ? "威胁/神话生物名称" : "敌人名称"}",
              "count": 1,
              "${isCOC ? "sanLoss" : "cr"}": "${isCOC ? "目击时SAN损失（如1/1d10）" : "挑战等级"}",
              "tactics": "${isCOC ? "行为模式和恐怖描述" : "战术描述"}",
              "${isCOC ? "weakness" : "loot"}": ${isCOC ? '"可能的弱点或规避方式"' : '["可能掉落的物品"]'}
            }
          ],
          ${skillCheckFormat[ruleSystem] || skillCheckFormat["custom"]},
          "stepRewards": {
            "gold": 0,
            "items": [],
            "note": "步骤完成的即时奖励（可选）"
          },
          "branches": [
            {
              "condition": "分支条件",
              "nextStep": "下一步骤ID或结局"
            }
          ],
          "dialogue": {
            "intro": "任务介绍对话",
            "progress": "进行中对话",
            "complete": "完成对话"
          }
        }
      ],
      "endings": [
        {
          "id": "结局ID",
          "name": "结局名称",
          "condition": "达成条件",
          "description": "结局描述",
          "affectedNpcs": [
            {
              "npcId": "受影响的NPC ID",
              "change": "NPC状态/态度变化"
            }
          ],
          "bonusRewards": {
            "gold": 0,
            "items": [],
            "note": "此结局的额外奖励"
          },
          "consequences": ["后果1", "后果2"]
        }
      ]
    }
  ]
}`;
}

/**
 * 构建任务链概要Prompt（分步生成 - 第一步）
 * 只生成任务链的基本框架，不包含详细步骤
 */
function buildQuestChainOverviewPrompt(ruleSystem, levelMinOrTier, levelMax, style) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;
  const { getRulePromptConfig } = window.PromptConfig;
  
  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);
  
  // 从可编辑配置获取奖励指南
  const rulePromptConfig = getRulePromptConfig(ruleSystem);
  const rewardGuide = rulePromptConfig.rewardGuide || '';
  
  return `${rule.name}任务链概要设计师。只输出严格JSON。

【规则系统】${rule.name}
- 难度层级：${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}
- 典型奖励：${tier.rewards}

${rewardGuide}

【任务】
根据提供的任务线框架，生成任务链的概要信息。
这是分步生成的第一步，只需要生成每条任务链的基本信息，不需要详细步骤。

【概要包含】
1. 任务链ID和名称
2. 类型（main/side）
3. 整体描述（50-100字）
4. 任务发布者NPC ID
5. 预估步骤数量
6. 总体奖励概要
7. 难度评级

【输出格式】
{
  "questChainOverviews": [
    {
      "id": "qc-任务链ID",
      "name": "任务链名称",
      "type": "main/side",
      "description": "任务链整体描述（50-100字）",
      "questGiverId": "任务发布者NPC的ID（必须是有效NPC ID）",
      "questGiverName": "NPC名字（冗余显示用）",
      "estimatedSteps": 3,
      "difficulty": "easy/medium/hard/deadly",
      "themes": ["主题标签1", "主题标签2"],
      "rewardSummary": {
        "goldRange": "100-500",
        "xpEstimate": 500,
        "hasSpecialItems": true,
        "specialRewardHint": "可获得稀有魔法物品"
      },
      "locationIds": ["涉及的地点节点ID数组"],
      "prerequisites": ["前置条件描述"]
    }
  ]
}

【重要】
- questGiverId 必须是【可用NPC】列表中的有效NPC ID
- locationIds 必须是【地图节点】列表中的有效节点ID
- 此步骤不需要生成steps和endings，只需要概要信息
- 保持JSON简洁，避免输出过长被截断`;
}

/**
 * 构建单个任务链详情Prompt（分步生成 - 第二步）
 * 为单个任务链生成完整的详细步骤
 */
function buildSingleQuestChainDetailPrompt(ruleSystem, levelMinOrTier, levelMax, style, questChainOverview) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;
  const { getRulePromptConfig } = window.PromptConfig;
  
  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);
  
  // 从可编辑配置获取规则系统Prompt
  const rulePromptConfig = getRulePromptConfig(ruleSystem);
  const questGuide = rulePromptConfig.questGuide || '';
  const termsGuide = rulePromptConfig.terms || '';
  const rewardGuide = rulePromptConfig.rewardGuide || '';
  
  // 根据规则系统定制技能检定格式
  const skillCheckFormat = {
    "dnd5e": `"skillChecks": [
          {
            "skill": "技能名称（如：察觉、调查、说服）",
            "dc": 15,
            "consequence": "成功/失败后果"
          }
        ]`,
    "coc7": `"skillChecks": [
          {
            "skill": "技能名称（如：侦查、图书馆使用、心理学）",
            "difficulty": "普通/困难/极难",
            "sanLoss": "失败时SAN损失（如 0/1d4）",
            "consequence": "成功/失败后果"
          }
        ]`,
    "coc6": `"skillChecks": [
          {
            "skill": "技能名称",
            "difficulty": "普通/困难",
            "sanLoss": "失败时SAN损失",
            "consequence": "成功/失败后果"
          }
        ]`,
    "custom": `"skillChecks": [
          {
            "skill": "技能名称",
            "difficulty": "难度描述",
            "consequence": "成功/失败后果"
          }
        ]`
  };
  
  const isCOC = ruleSystem === "coc7" || ruleSystem === "coc6";
  
  return `${rule.name}任务链详情设计师。只输出严格JSON。

【规则系统】${rule.name}
- 难度层级：${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}
- 规则关键词：${rule.keywords}

${questGuide}
${termsGuide}
${rewardGuide}

【任务】
为以下任务链生成详细的步骤和结局。这是分步生成的第二步。

【待详细化的任务链】
${JSON.stringify(questChainOverview, null, 2)}

【设计原则】
1. **可运行性**：每个步骤都有明确的触发条件、目标和完成标准
2. **NPC驱动**：任务由NPC发起，通过NPC推进
3. **多路径**：提供多种完成方式（${isCOC ? "调查/潜行/社交/逃跑" : "战斗/潜行/外交/魔法"}）
4. **步骤数量**：生成约 ${questChainOverview.estimatedSteps || 3} 个详细步骤

【输出格式】
{
  "questChainDetail": {
    "id": "${questChainOverview.id}",
    "name": "${questChainOverview.name}",
    "type": "${questChainOverview.type}",
    "description": "${questChainOverview.description}",
    "questGiverId": "${questChainOverview.questGiverId}",
    "questGiverName": "${questChainOverview.questGiverName}",
    "rewards": {
      "gold": 100,
      "xp": 500,
      "items": [
        {
          "name": "物品名称",
          "type": "weapon/armor/consumable/magic/misc",
          "rarity": "common/uncommon/rare/very_rare/legendary",
          "description": "物品描述"
        }
      ],
      "reputation": "声望变化描述",
      "nonMaterial": []
    },
    "steps": [
      {
        "id": "步骤ID",
        "name": "步骤名称",
        "description": "步骤描述（80-150字）",
        "locationId": "地点节点ID",
        "locationName": "地点名称",
        "objectives": [
          {
            "type": "kill/collect/talk/explore/escort/defend",
            "target": "目标描述",
            "count": 1,
            "optional": false
          }
        ],
        "npcsInvolved": [
          {
            "npcId": "NPC的ID",
            "npcName": "NPC名字",
            "role": "角色作用"
          }
        ],
        "${isCOC ? "threats" : "enemies"}": [],
        ${skillCheckFormat[ruleSystem] || skillCheckFormat["custom"]},
        "stepRewards": {
          "gold": 0,
          "items": [],
          "note": "步骤完成的即时奖励"
        },
        "branches": [
          {
            "condition": "分支条件",
            "nextStep": "下一步骤ID或结局"
          }
        ],
        "dialogue": {
          "intro": "任务介绍对话",
          "progress": "进行中对话",
          "complete": "完成对话"
        }
      }
    ],
    "endings": [
      {
        "id": "结局ID",
        "name": "结局名称",
        "condition": "达成条件",
        "description": "结局描述",
        "affectedNpcs": [],
        "bonusRewards": {},
        "consequences": []
      }
    ]
  }
}

【重要】
- 只输出一个完整的questChainDetail对象
- 确保steps数组包含完整的步骤信息
- 每个步骤的描述要详细具体
- 所有NPC ID和地点ID必须是有效的`;
}

// 导出模块
window.PromptDetail = {
  buildDetailedQuestChainPrompt,
  buildQuestChainOverviewPrompt,
  buildSingleQuestChainDetailPrompt
};