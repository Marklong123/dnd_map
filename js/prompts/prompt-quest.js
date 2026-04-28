/**
 * DND 图谱地图 - 任务线和地图生成Prompt
 */

/**
 * 构建任务线系统Prompt
 */
function buildQuestlineSysPrompt(ruleSystem, levelMinOrTier, levelMax, style) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;
  const { getRulePromptConfig } = window.PromptConfig;

  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);

  // 从可编辑配置获取规则系统Prompt
  const rulePromptConfig = getRulePromptConfig(ruleSystem);

  // 组合任务指南和术语规范
  const ruleSpecificGuideline = `${rulePromptConfig.questGuide || ''}

${rulePromptConfig.terms || ''}`;

  const styleGuidelines = {
    "parchment": "古典奇幻风格：骑士精神、魔法神秘、善恶分明的史诗叙事",
    "dark": "黑暗奇幻风格：道德灰色、危险阴谋、角色可能失败或堕落",
    "bright": "英雄史诗风格：光明正义、英勇冒险、正义必胜",
    "nautical": "航海冒险风格：海盗传奇、神秘岛屿、海上生存",
    "sci-fi": "科幻魔法风格：星际冒险、科技魔法融合、外星威胁"
  };

  return `你是${rule.name}战役任务线设计师。
只输出严格 JSON（不要 Markdown，不要解释）。
目标：根据战役描述生成符合${rule.name}规则特色的任务线结构。

【当前规则系统】${rule.name}
- 检定方式：${rule.checkType}
- 难度层级：${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}
- 典型奖励：${tier.rewards}

${ruleSpecificGuideline}

【叙事风格】
${styleGuidelines[style] || styleGuidelines["dark"]}

【任务线设计原则】
1. 主线任务：推动核心剧情，有明确的起点和终点，符合${rule.name}的典型冒险结构
2. 支线任务：丰富世界观，提供${rule.name}特色的玩法内容
3. 子支线：从支线分叉出的更小任务线，增加探索深度
4. 每个阶段的objectives要使用${rule.name}的术语（如：${rule.keywords}）
5. secrets信息要包含GM运行所需的规则相关信息

【输出格式】
{
  "title": "战役标题",
  "mainQuest": {
    "name": "主线任务名称",
    "description": "主线任务整体描述",
    "stages": [
      {
        "id": "main_1",
        "name": "阶段名称",
        "description": "阶段描述",
        "location": "建议地点类型",
        "objectives": ["目标1", "目标2"],
        "secrets": "GM专属信息"
      }
    ]
  },
  "sideQuests": [
    {
      "name": "支线任务名称",
      "description": "支线任务描述",
      "triggerCondition": "触发条件（可选）",
      "relatedMainStage": "关联的主线阶段ID（可选）",
      "stages": [
        {
          "id": "side1_1",
          "name": "阶段名称",
          "description": "阶段描述",
          "location": "建议地点类型",
          "objectives": ["目标1"],
          "secrets": "GM专属信息"
        }
      ],
      "subSideQuests": []
    }
  ]
}`;
}

/**
 * 构建地图生成Prompt（从任务线生成）
 */
function buildMapFromQuestsPrompt(ruleSystem, levelMinOrTier, levelMax, style, scope) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;

  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);

  const styleNarratives = {
    "parchment": "古典奇幻风格，使用中世纪欧洲的意象：石砌城堡、骑士、古老森林、神秘法师塔",
    "dark": "黑暗奇幻风格，强调危险与阴谋：腐败的势力、诅咒之地、阴森遗迹、道德灰色地带",
    "bright": "明亮英雄风格，正邪分明：英勇冒险者、邪恶反派、光明神殿、充满希望的村庄",
    "nautical": "航海冒险风格，海洋元素为主：港口城市、海盗巢穴、神秘岛屿、沉船遗迹、海怪传说",
    "sci-fi": "科幻风格，融合魔法与科技：星际港口、废弃太空站、外星遗迹、赛博城区、异次元裂隙"
  };

  const scopeDescriptions = {
    "region": "区域地图，包含多个城镇、村庄、荒野和地下城，旅程需要数天",
    "city": "城市地图，所有地点都在一座大城市内，包含不同区域：贫民窟、贵族区、港口、下水道等",
    "dungeon": "地下城地图，所有地点都在一个大型地下建筑群内：入口、走廊、房间、密室、Boss巢穴",
    "world": "世界地图，跨越多个国家或大陆，地点可以是首都、王国、荒原、海洋、山脉等"
  };

  return `${rule.name}冒险地图JSON生成器。只输出JSON。

【规则系统】${rule.name}
- 检定方式：${rule.checkType}
- 关键词汇：${rule.keywords}
- 当前难度层级：${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}

【叙事风格】
${styleNarratives[style] || styleNarratives["dark"]}

【地图范围】
${scopeDescriptions[scope] || scopeDescriptions["region"]}

【核心设计理念】
1. **地理连贯性**：相邻节点在地理上有合理连接
2. **探索渐进性**：起点安全，越深入越危险
3. **支线有机融合**：通过传闻或线索自然引入

【路径规则】
1. 起点(id=start)：冒险出发地，连接2-3个邻近节点
2. 终点(id=end)：唯一，只能作为边的target，入边1-3条
3. 主线：start → 阶段1 → 阶段2 → ... → end
4. 支线：从主线分叉，回归到主线后续节点

【连接数限制 - 必须严格遵守，避免蜘蛛网】
每个节点的边数必须控制：
- 城市/城镇/港口：最多5-6条边
- 村庄/营地/酒馆：最多3-4条边
- 自然地形/建筑：最多3-4条边
- 禁止任何节点超过6条连接边！
- 禁止星形辐射结构（一个节点连接所有其他节点）

【节点summary规则 - 极其重要】
summary是玩家可见的"表面信息"，只能包含：
✓ 地点的外观描述（建筑样式、自然景观、地形特征）
✓ 能直接观察到的环境（光线、气味、声音、天气）
✓ 表面的氛围感受（阴森、热闘、荒凉、神秘）

summary禁止包含：
✗ 任何DC检定（如"DC 15 察觉检定"）
✗ 任何技能检定要求
✗ 隐藏危险的提示
✗ 敌人埋伏信息
✗ 需要检定才能发现的内容

【输出格式】
{"t":"标题","n":[["id","name","type","quest","summary"],...],"e":[["源","目标","路径标签","距离","地形"],...]}
type:city/town/village/port/camp/forest/mountain/swamp/desert/plains/wilderness/lake/ocean/castle/temple/tower/dungeon/ruins/mine/cemetery/tavern/shop/waystation/portal/faction/poi
quest:任务阶段id
summary:纯环境描述文字，禁止包含DC检定或技能检定
距离:数值（里格），反映真实地理距离
地形:road/trail/wilderness/river/sea/underground/portal

【类型使用建议】
- 起点常用：tavern(酒馆)、village(村庄)、waystation(驿站)
- 途中探索：forest、mountain、swamp、plains、wilderness
- 补给休息：town、camp、waystation、shop
- 任务目标：castle、temple、dungeon、ruins、mine
- 终点常用：castle(城堡)、temple(神殿)、dungeon(地下城)`;
}

/**
 * 构建"先节点后任务"模式的节点生成Prompt
 */
function buildNodesFirstPrompt(ruleSystem, levelMinOrTier, levelMax, style, scope) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;

  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);

  const styleNarratives = {
    "parchment": "古典奇幻风格，使用中世纪欧洲的意象：石砌城堡、骑士、古老森林、神秘法师塔",
    "dark": "黑暗奇幻风格，强调危险与阴谋：腐败的势力、诅咒之地、阴森遗迹、道德灰色地带",
    "bright": "明亮英雄风格，正邪分明：英勇冒险者、邪恶反派、光明神殿、充满希望的村庄",
    "nautical": "航海冒险风格，海洋元素为主：港口城市、海盗巢穴、神秘岛屿、沉船遗迹、海怪传说",
    "sci-fi": "科幻风格，融合魔法与科技：星际港口、废弃太空站、外星遗迹、赛博城区、异次元裂隙"
  };

  const scopeDescriptions = {
    "region": "区域地图，包含多个城镇、村庄、荒野和地下城，旅程需要数天",
    "city": "城市地图，所有地点都在一座大城市内，包含不同区域：贫民窟、贵族区、港口、下水道等",
    "dungeon": "地下城地图，所有地点都在一个大型地下建筑群内：入口、走廊、房间、密室、Boss巢穴",
    "world": "世界地图，跨越多个国家或大陆，地点可以是首都、王国、荒原、海洋、山脉等"
  };

  return `${rule.name}冒险地图节点生成器。只输出严格JSON。

【任务】
根据用户的战役背景，生成一个丰富、有趣、可探索的地图节点网络。
这些节点将作为后续任务线设计的基础。

【规则系统】${rule.name}
- 难度层级：${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}

【叙事风格】
${styleNarratives[style] || styleNarratives["dark"]}

【地图范围】
${scopeDescriptions[scope] || scopeDescriptions["region"]}

【节点设计原则】
1. **地理多样性**：使用多种节点类型，避免单一
2. **探索渐进性**：从安全起点逐步深入危险区域
3. **秘密丰富**：每个节点都有表面信息和隐藏秘密
4. **连接合理**：节点间的边要有地理逻辑

【路径规则】
1. 起点(id=start)：冒险出发地，安全区域，连接2-3个邻近节点
2. 终点(id=end)：唯一的最终目的地，最危险的地方，入边1-3条
3. 路径自然分叉：从起点分出2-3条路线
4. 支线最终汇聚回主线或后续节点

【连接数限制 - 避免蜘蛛网结构】
每个节点的边数必须严格控制：
- 城市/城镇/港口（交通枢纽）：最多5-6条边
- 村庄/营地/酒馆/商铺：最多3-4条边
- 森林/山脉/沼泽/荒野：最多3-4条边
- 地下城/废墟/神殿/塔楼：最多3条边
- 严禁任何节点超过6条边！
- 严禁星形辐射：一个节点连接所有其他节点

【输出格式】
{
  "title": "地图标题",
  "nodes": [
    {
      "id": "节点ID（英文）",
      "name": "节点名称（中文）",
      "type": "节点类型",
      "x": 0,
      "y": 0,
      "discovered": false,
      "summary": "表面描述（玩家可见）",
      "secrets": "秘密信息（GM专用，包含DC检定等）"
    }
  ],
  "edges": [
    {
      "source": "起点ID",
      "target": "终点ID",
      "label": "路径描述",
      "distance": 10,
      "terrain": "trail"
    }
  ]
}

【边的距离信息 - 极其重要】
每条边必须包含：
- distance: 数值（里格），反映两地实际距离
- terrain: 地形类型（road/trail/wilderness/river/sea/underground/portal）

【距离参考】
- 城镇内：0.5-2里格
- 相邻村庄：5-15里格
- 到附近荒野：10-30里格
- 跨区域：30-100里格

type可选值：city/town/village/port/camp/forest/mountain/swamp/desert/plains/wilderness/lake/ocean/castle/temple/tower/dungeon/ruins/mine/cemetery/tavern/shop/waystation/portal/faction/poi`;
}

/**
 * 构建"根据节点生成任务线"的Prompt
 */
function buildQuestsFromNodesPrompt(ruleSystem, levelMinOrTier, levelMax, style) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;

  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);

  const ruleSpecificGuidelines = {
    "dnd5e": `- 任务结构：遭遇战、探索、社交三支柱平衡
- 每个阶段应包含符合CR ${tier.level}的战斗遭遇机会`,
    "coc7": `- 任务结构：调查→发现→恐怖→抉择
- 强调理智检定和恐怖氛围`,
    "custom": `- 灵活设计，适应任何规则系统`
  };

  return `${rule.name}任务线设计师。只输出严格JSON。

【任务】
根据提供的地图节点，设计完整的任务线结构。
任务应该自然地利用现有的地图节点作为故事发生的地点。

【规则系统】${rule.name}
- 难度层级：${tier.level}（${tier.desc}）
- 典型敌人：${tier.enemies}
${ruleSpecificGuidelines[ruleSystem] || ruleSpecificGuidelines["custom"]}

【设计原则】
1. **利用现有节点**：每个任务阶段都应该对应一个或多个已有的地图节点
2. **剧情连贯**：任务之间要有逻辑关联
3. **主线清晰**：主线任务串联关键节点
4. **支线丰富**：支线任务利用主线未涉及的节点

【输出格式】
{
  "title": "战役标题",
  "mainQuest": {
    "name": "主线任务名称",
    "description": "主线任务整体描述",
    "stages": [
      {
        "id": "main_1",
        "name": "阶段名称",
        "description": "阶段描述",
        "nodeIds": ["关联的节点ID数组"],
        "objectives": ["目标1", "目标2"],
        "secrets": "GM专属信息"
      }
    ]
  },
  "sideQuests": [
    {
      "name": "支线任务名称",
      "description": "支线任务描述",
      "stages": [
        {
          "id": "side1_1",
          "name": "阶段名称",
          "description": "阶段描述",
          "nodeIds": ["关联的节点ID数组"],
          "objectives": ["目标1"],
          "secrets": "GM专属信息"
        }
      ],
      "subSideQuests": []
    }
  ]
}

【重要】
- nodeIds 必须是提供的节点ID中的有效值
- 确保所有关键节点都被某个任务阶段使用
- 主线阶段按照从start到end的路径顺序设计`;
}

/**
 * 构建系统Prompt（用于图谱生成）
 */
function buildSystemPromptForGraph(sysPrompt) {
  const { DEFAULT_SYS_PROMPT } = window.PromptDefaults;
  const base = (sysPrompt || DEFAULT_SYS_PROMPT).trim();
  const schema = `硬性 schema（必须遵守）：
{
  "title": string,
  "nodes": [ { "id": string, "name": string, "type": "city|town|village|port|camp|forest|mountain|swamp|desert|plains|wilderness|lake|ocean|castle|temple|tower|dungeon|ruins|mine|cemetery|tavern|shop|waystation|portal|faction|poi", "x": number, "y": number, "discovered": boolean, "summary": string, "secrets": string } ],
  "edges": [ { "source": string, "target": string, "label": string, "distance": number, "terrain": "road|trail|wilderness|river|sea|underground|portal" } ]
}
只输出 JSON。

【边的距离信息 - 必须填写】
- distance: 两地间的实际距离（单位：里格），用于生成符合比例的地图
- terrain: 地形类型，影响旅行速度

【距离参考标准】
- 城镇内区域：0.5-2里格
- 相邻村庄：5-15里格
- 到附近荒野：10-30里格
- 跨区域旅行：30-100里格
- 传送门：0里格`;
  return base + "\n\n" + schema;
}

/**
 * 构建BattleMap系统Prompt
 */
function buildSystemPromptForBattleMap(sysPrompt, bmPrompt) {
  const { DEFAULT_SYS_PROMPT, FIXED_BM_PROMPT, DEFAULT_BM_EDITABLE } = window.PromptDefaults;
  const base = (sysPrompt || DEFAULT_SYS_PROMPT).trim();
  const userConstraints = (bmPrompt || DEFAULT_BM_EDITABLE).trim();
  return base + "\n\n" + FIXED_BM_PROMPT + "\n\n" + userConstraints;
}

// 导出模块
window.PromptQuest = {
  buildQuestlineSysPrompt,
  buildMapFromQuestsPrompt,
  buildNodesFirstPrompt,
  buildQuestsFromNodesPrompt,
  buildSystemPromptForGraph,
  buildSystemPromptForBattleMap
};