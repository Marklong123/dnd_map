/**
 * DND 图谱地图 - NPC生成Prompt
 */

/**
 * 构建NPC生成Prompt
 */
function buildNPCGeneratorPrompt(ruleSystem, levelMinOrTier, levelMax) {
  const RULE_SYSTEM_CONFIG = window.AppConfig.RULE_SYSTEM_CONFIG;
  const { getTierConfig } = window.PromptTier;
  const { getRulePromptConfig } = window.PromptConfig;
  
  const rule = RULE_SYSTEM_CONFIG[ruleSystem] || RULE_SYSTEM_CONFIG["dnd5e"];
  const tier = getTierConfig(levelMinOrTier, levelMax);
  
  // 从可编辑配置获取NPC指南
  const rulePromptConfig = getRulePromptConfig(ruleSystem);
  const npcGuideText = rulePromptConfig.npcGuide || '';
  
  // 根据规则系统定制属性结构（保持硬编码因为涉及JSON格式）
  const statsFormats = {
    "dnd5e": `"stats": {
        "level": 1,
        "hp": 10,
        "ac": 10,
        "abilities": "简要能力描述（如：二环法术位、专长等）"
      }`,
    "coc7": `"stats": {
        "str": 50,
        "con": 55,
        "siz": 60,
        "dex": 50,
        "app": 55,
        "int": 70,
        "pow": 50,
        "edu": 75,
        "san": 45,
        "luck": 50,
        "keySkills": "图书馆使用 60%、侦查 55%、心理学 40%"
      }`,
    "coc6": `"stats": {
        "str": 10,
        "con": 11,
        "siz": 12,
        "dex": 10,
        "app": 11,
        "int": 14,
        "pow": 10,
        "edu": 15,
        "san": 50,
        "keySkills": "图书馆使用 60%、侦查 55%"
      }`,
    "pf2e": `"stats": {
        "level": 1,
        "hp": 15,
        "ac": 15,
        "abilities": "简要能力描述"
      }`,
    "custom": `"stats": {
        "level": 1,
        "power": "能力等级描述",
        "abilities": "简要能力描述"
      }`
  };
  
  const statsFormat = statsFormats[ruleSystem] || statsFormats["custom"];
  
  // COC系统特殊处理：不使用alignment字段
  const alignmentField = (ruleSystem === "coc7" || ruleSystem === "coc6")
    ? `"moralTendency": "道德倾向（如：正直、贪婪、疯狂、理性等）",`
    : `"alignment": "阵营（如LG/NG/CG/LN/N/CN/LE/NE/CE）",`;
  
  // COC系统特殊处理：race字段改为nationality
  const raceField = (ruleSystem === "coc7" || ruleSystem === "coc6")
    ? `"nationality": "国籍/民族",`
    : `"race": "种族",`;
  
  return `${rule.name} NPC角色生成器。只输出严格JSON。

【规则系统】${rule.name}
- 难度层级：${tier.level}（${tier.desc}）
- 规则关键词：${rule.keywords}

${npcGuideText}

【NPC设计原则】
1. **角色立体化**：每个NPC都有动机、秘密和个性特点
2. **与任务关联**：NPC可以是任务发起者、关键信息提供者、敌人或盟友
3. **规则适配**：属性和能力必须完全符合${rule.name}规则，禁止混用其他系统术语

【输出格式】
{
  "npcs": [
    {
      "id": "唯一ID",
      "name": "NPC名字",
      "title": "头衔/职业",
      "location": "所在地点节点ID",
      ${raceField}
      "class": "职业/身份",
      ${alignmentField}
      "appearance": "外貌描述",
      "personality": "性格特点",
      "motivation": "动机目标",
      "secret": "隐藏秘密（GM专用）",
      "attitude": "对玩家的初始态度（friendly/neutral/hostile）",
      "services": ["提供的服务或帮助"],
      "questHooks": ["可以触发的任务线索"],
      ${statsFormat}
    }
  ]
}`;
}

// 导出模块
window.PromptNPC = {
  buildNPCGeneratorPrompt
};