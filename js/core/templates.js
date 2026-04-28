/**
 * DND 图谱地图 - 模板系统模块
 * 提供预设模板和用户自定义模板功能
 */

const Templates = (() => {
  const { showToast } = window.AppUtils || { showToast: console.log };
  
  // 预设战役模板
  const CAMPAIGN_TEMPLATES = [
    {
      id: 'classic_dragon',
      name: '🐉 经典屠龙',
      category: '经典冒险',
      description: '边境村庄遭受恶龙袭击，勇敢的冒险者踏上征途',
      campaign: `边境小镇"晨曦镇"近来遭受一头年轻红龙的袭击。龙巢位于北方的烈焰山脉中。
      
玩家需要：
• 从镇上的酒馆接受任务
• 调查龙的行踪和弱点
• 寻找对抗龙焰的护身符
• 招募盟友或寻求法师公会帮助
• 最终攻入龙巢击杀恶龙

途中可能遭遇龙的手下——狗头人部落，以及贪图龙宝藏的竞争者。`,
      style: 'bright',
      scope: 'region',
      ruleSystem: 'dnd5e',
      levelMin: 1,
      levelMax: 10,
      mainQuestCount: 5,
      sideQuestCount: 3,
      mainNodesPerStage: 2,
      sideNodesPerQuest: 2
    },
    {
      id: 'undead_curse',
      name: '💀 亡灵诅咒',
      category: '黑暗恐怖',
      description: '神秘瘟疫席卷王国，死者从坟墓中苏醒',
      campaign: `"银月王国"遭受一场神秘的死灵诅咒。死去的人在三日后复活为亡灵，整个王国陷入恐慌。

玩家需要：
• 调查诅咒的源头
• 寻找失落的净化圣物
• 揭露隐藏在王庭中的死灵法师
• 阻止亡灵大军的进攻
• 最终封印或摧毁诅咒之源

过程中会遇到被感染的村民、绝望的难民、以及试图利用混乱的邪恶势力。`,
      style: 'dark',
      scope: 'region',
      ruleSystem: 'dnd5e',
      levelMin: 1,
      levelMax: 10,
      mainQuestCount: 6,
      sideQuestCount: 4,
      mainNodesPerStage: 2,
      sideNodesPerQuest: 2
    },
    {
      id: 'pirate_treasure',
      name: '🏴‍☠️ 海盗宝藏',
      category: '海洋冒险',
      description: '追寻传说中的海盗王宝藏',
      campaign: `传说中的海盗王"黑胡子"留下了一份藏宝图，据说宝藏埋在"迷雾群岛"的某处。

玩家需要：
• 在港口城市获取线索和船只
• 与各方势力周旋，获取藏宝图碎片
• 航行穿越危险的海域
• 解开古老的谜题找到宝藏位置
• 面对守护宝藏的诅咒或怪物

途中会遇到海盗竞争者、海军追捕、神秘的海妖和诡异的幽灵船。`,
      style: 'nautical',
      scope: 'region',
      ruleSystem: 'dnd5e',
      levelMin: 1,
      levelMax: 10,
      mainQuestCount: 5,
      sideQuestCount: 4,
      mainNodesPerStage: 2,
      sideNodesPerQuest: 2
    },
    {
      id: 'cult_conspiracy',
      name: '🕯️ 邪教阴谋',
      category: '调查悬疑',
      description: '揭露隐藏在城市下的邪教阴谋',
      campaign: `繁华的"王冠城"表面平静，但近来频繁发生失踪案件。受害者都在满月之夜消失。

玩家需要：
• 以调查员身份进入城市
• 追踪失踪者的线索
• 渗透可疑的贵族社交圈
• 发现隐藏在地下的邪教祭坛
• 阻止邪教召唤远古邪神

涉及复杂的政治斗争、双面间谍、以及可怕的血祭仪式。`,
      style: 'dark',
      scope: 'city',
      ruleSystem: 'dnd5e',
      levelMin: 1,
      levelMax: 10,
      mainQuestCount: 5,
      sideQuestCount: 3,
      mainNodesPerStage: 3,
      sideNodesPerQuest: 2
    },
    {
      id: 'goblin_invasion',
      name: '👺 哥布林入侵',
      category: '入门冒险',
      description: '简单明了的入门级冒险，适合新手',
      campaign: `边境村庄"绿野村"遭受哥布林部落骚扰，商队被劫，农田被毁。村长请求冒险者帮助。

玩家需要：
• 保护村庄抵御哥布林袭击
• 追踪哥布林到他们的巢穴
• 击败哥布林首领
• 可选：找出幕后操纵哥布林的黑手

简单直接的战斗冒险，适合熟悉规则和团队配合。`,
      style: 'bright',
      scope: 'region',
      ruleSystem: 'dnd5e',
      levelMin: 1,
      levelMax: 4,
      mainQuestCount: 3,
      sideQuestCount: 2,
      mainNodesPerStage: 2,
      sideNodesPerQuest: 1
    },
    {
      id: 'dungeon_delve',
      name: '🏚️ 地下城探索',
      category: '经典冒险',
      description: '探索古老地下城，获取传说宝藏',
      campaign: `古老的"深渊要塞"曾是矮人王国的首都，千年前被怪物占领后废弃。最近探险家发现了入口。

玩家需要：
• 在入口城镇准备物资和情报
• 逐层探索地下城
• 解开矮人遗留的机关和谜题
• 击败占据各层的怪物头目
• 最终到达宝库获取传说神器

典型的地牢探索冒险，充满陷阱、谜题和战斗。`,
      style: 'dark',
      scope: 'dungeon',
      ruleSystem: 'dnd5e',
      levelMin: 1,
      levelMax: 10,
      mainQuestCount: 5,
      sideQuestCount: 2,
      mainNodesPerStage: 3,
      sideNodesPerQuest: 1
    },
    {
      id: 'political_intrigue',
      name: '👑 王位之争',
      category: '政治阴谋',
      description: '卷入王国继承权的明争暗斗',
      campaign: `老国王驾崩，三位继承人争夺王位。各派势力暗中角力，王国面临内战危机。

玩家需要：
• 选择支持的继承人或保持中立
• 收集各派的阴谋证据
• 阻止暗杀和政变
• 化解外国势力的干预
• 最终决定王国的命运

复杂的多方博弈，玩家的选择将影响故事走向。`,
      style: 'parchment',
      scope: 'region',
      ruleSystem: 'dnd5e',
      levelMin: 11,
      levelMax: 16,
      mainQuestCount: 6,
      sideQuestCount: 5,
      mainNodesPerStage: 2,
      sideNodesPerQuest: 2
    },
    {
      id: 'cosmic_horror',
      name: '🌑 星海之眼',
      category: '克苏鲁风格',
      description: '调查诡异事件，直面宇宙恐惧',
      campaign: `海港城市"暗礁湾"的渔民开始做同样的噩梦：深海中有某物正在苏醒。

玩家需要：
• 调查渔民的精神失常事件
• 探索废弃的灯塔和沉船
• 解读古老的异族文献
• 阻止邪教的唤醒仪式
• 面对超越理解的存在

理智值是关键资源，恐惧才是真正的敌人。`,
      style: 'dark',
      scope: 'region',
      ruleSystem: 'coc7',
      levelMin: 1,
      levelMax: 10,
      mainQuestCount: 5,
      sideQuestCount: 3,
      mainNodesPerStage: 2,
      sideNodesPerQuest: 2
    }
  ];

  // NPC模板
  const NPC_TEMPLATES = {
    questGiver: [
      { name: '村长', race: '人类', class: '平民', attitude: 'friendly', title: '村庄领袖', services: ['任务发布'], personality: '慈祥但忧虑', motivation: '保护村民' },
      { name: '商会会长', race: '矮人', class: '商人', attitude: 'neutral', title: '商会主席', services: ['任务发布', '交易'], personality: '精明务实', motivation: '扩大生意' },
      { name: '神殿祭司', race: '精灵', class: '牧师', attitude: 'friendly', title: '高阶祭司', services: ['任务发布', '治疗', '祝福'], personality: '虔诚严肃', motivation: '传播信仰' },
      { name: '贵族领主', race: '人类', class: '贵族', attitude: 'neutral', title: '伯爵', services: ['任务发布', '政治庇护'], personality: '傲慢但公正', motivation: '维护家族荣誉' },
      { name: '冒险者公会管理员', race: '半兽人', class: '战士', attitude: 'friendly', title: '公会长', services: ['任务发布', '情报', '招募'], personality: '豪爽直率', motivation: '帮助同行' }
    ],
    merchant: [
      { name: '铁匠', race: '人类', class: '工匠', attitude: 'friendly', title: '锻造大师', services: ['武器锻造', '护甲修理'], personality: '沉默寡言', motivation: '追求完美工艺' },
      { name: '炼金师', race: '侏儒', class: '法师', attitude: 'neutral', title: '炼金大师', services: ['药水', '魔法物品鉴定'], personality: '古怪健谈', motivation: '研究新配方' },
      { name: '杂货店老板', race: '半身人', class: '商人', attitude: 'friendly', title: '店主', services: ['日用品', '情报'], personality: '热情八卦', motivation: '了解所有人的故事' },
      { name: '黑市商人', race: '人类', class: '盗贼', attitude: 'neutral', title: '信息掮客', services: ['违禁品', '黑市情报'], personality: '谨慎多疑', motivation: '金钱至上' },
      { name: '魔法商店店主', race: '精灵', class: '法师', attitude: 'neutral', title: '奥术商人', services: ['法术卷轴', '魔法物品'], personality: '傲慢博学', motivation: '收集稀有物品' }
    ],
    ally: [
      { name: '退休冒险者', race: '人类', class: '战士', attitude: 'friendly', title: '老兵', services: ['战斗指导', '情报'], personality: '沧桑但热心', motivation: '帮助新人成长' },
      { name: '流浪学者', race: '精灵', class: '法师', attitude: 'neutral', title: '游方学者', services: ['知识', '翻译'], personality: '好奇求知', motivation: '探索未知' },
      { name: '酒馆老板', race: '矮人', class: '平民', attitude: 'friendly', title: '酒馆主人', services: ['食宿', '情报', '人脉'], personality: '豪爽健谈', motivation: '听有趣的故事' },
      { name: '神秘旅者', race: '提夫林', class: '术士', attitude: 'neutral', title: '旅行者', services: ['神秘知识'], personality: '神秘莫测', motivation: '寻找什么东西' }
    ],
    enemy: [
      { name: '强盗头目', race: '人类', class: '战士', attitude: 'hostile', title: '匪首', services: [], personality: '残忍贪婪', motivation: '劫掠财富' },
      { name: '邪教祭司', race: '人类', class: '邪术师', attitude: 'hostile', title: '黑暗祭司', services: [], personality: '狂热疯狂', motivation: '召唤邪神' },
      { name: '堕落骑士', race: '人类', class: '圣武士', attitude: 'hostile', title: '黑骑士', services: [], personality: '冷酷无情', motivation: '追求力量' },
      { name: '竞争冒险者', race: '人类', class: '游侠', attitude: 'hostile', title: '猎人', services: [], personality: '傲慢自负', motivation: '抢夺功劳' }
    ],
    mysterious: [
      { name: '预言者', race: '人类', class: '先知', attitude: 'neutral', title: '盲眼先知', services: ['预言'], personality: '神秘飘渺', motivation: '引导命运' },
      { name: '变形德鲁伊', race: '未知', class: '德鲁伊', attitude: 'neutral', title: '森林守护者', services: ['自然知识'], personality: '难以捉摸', motivation: '维护自然平衡' },
      { name: '化名贵族', race: '人类', class: '贵族', attitude: 'neutral', title: '神秘来客', services: ['资助'], personality: '彬彬有礼但隐藏身份', motivation: '不明' }
    ]
  };

  // 场景模板
  const LOCATION_TEMPLATES = {
    tavern: {
      type: 'tavern',
      name: '酒馆',
      defaultSummary: '喧嚣热闹的酒馆，冒险者聚集的地方。壁炉的火光映照着木质吧台，空气中弥漫着麦酒和烤肉的香气。',
      defaultSecrets: '酒馆地下室有一条通往城外的密道，老板偶尔会帮助需要逃跑的人。',
      suggestedNPCs: ['酒馆老板', '神秘旅者', '退休冒险者', '流浪吟游诗人'],
      hooks: ['听到有人在讨论失踪事件', '神秘人留下一封信', '醉汉透露了宝藏线索']
    },
    temple: {
      type: 'temple',
      name: '神殿',
      defaultSummary: '庄严肃穆的神殿，阳光透过彩色玻璃洒入大厅。祭坛前的圣火永不熄灭，牧师们低声诵经。',
      defaultSecrets: '神殿地下墓穴中封印着一个远古邪物，祭司们世代守护这个秘密。',
      suggestedNPCs: ['神殿祭司', '虔诚信徒', '寻求庇护者', '神秘朝圣者'],
      hooks: ['圣物被盗', '神谕预言灾难', '有人请求神殿庇护']
    },
    dungeon: {
      type: 'dungeon',
      name: '地下城',
      defaultSummary: '黑暗潮湿的地下迷宫，墙壁上的火把勉强照亮前路。远处传来不明生物的嚎叫声。',
      defaultSecrets: '最深处封印着古老的宝库，但守护它的不死生物从未安息。',
      suggestedNPCs: ['被困冒险者', '地牢看守', '疯狂囚犯'],
      hooks: ['发现古老地图', '营救被俘虏的人', '寻找传说神器']
    },
    market: {
      type: 'shop',
      name: '市场',
      defaultSummary: '繁忙的市场广场，商贩的叫卖声此起彼伏。各种商品琳琅满目，人群熙熙攘攘。',
      defaultSecrets: '市场背后有一个盗贼公会运营的黑市，出售各种违禁品和情报。',
      suggestedNPCs: ['杂货店老板', '铁匠', '小偷', '城市守卫'],
      hooks: ['发现可疑交易', '寻找稀有材料', '追踪扒手']
    },
    castle: {
      type: 'castle',
      name: '城堡',
      defaultSummary: '高耸的城堡巍然屹立，旗帜在塔楼上飘扬。厚重的城墙守护着内部的华丽宫殿。',
      defaultSecrets: '城堡的某个塔楼被封禁，据说里面关押着一个不能杀死的囚犯。',
      suggestedNPCs: ['贵族领主', '城堡护卫队长', '宫廷法师', '间谍'],
      hooks: ['受邀参加宴会', '调查宫廷阴谋', '营救被囚禁的人']
    },
    forest: {
      type: 'forest',
      name: '森林',
      defaultSummary: '茂密的森林遮天蔽日，古老的树木诉说着千年的故事。野兽的踪迹隐现在落叶中。',
      defaultSecrets: '森林深处有一个隐藏的精灵村落，只有被选中的人才能找到入口。',
      suggestedNPCs: ['德鲁伊', '猎人', '精灵巡逻者', '迷路的旅人'],
      hooks: ['追踪危险野兽', '寻找失踪者', '发现精灵遗迹']
    },
    ruins: {
      type: 'ruins',
      name: '废墟',
      defaultSummary: '荒废的建筑残骸散落四处，曾经的辉煌只剩断壁残垣。杂草从石缝中疯长。',
      defaultSecrets: '废墟下方有一个完好的地下室，保存着这里毁灭前的秘密。',
      suggestedNPCs: ['考古学者', '盗墓贼', '游荡亡灵', '怪物巢穴'],
      hooks: ['发掘古代遗物', '调查毁灭原因', '清除怪物']
    },
    port: {
      type: 'port',
      name: '港口',
      defaultSummary: '繁忙的港口码头，桅杆如林。海风带着咸味，海鸥在空中盘旋。水手们忙着装卸货物。',
      defaultSecrets: '港口某个仓库是海盗销赃的据点，港务官被收买睁一只眼闭一只眼。',
      suggestedNPCs: ['船长', '港务官', '走私者', '海上佣兵'],
      hooks: ['寻找出海船只', '调查走私活动', '追踪海盗']
    }
  };

  // 用户自定义模板存储键
  const USER_TEMPLATES_KEY = 'dnd_graphmap_user_templates';

  // 获取用户自定义模板
  function getUserTemplates() {
    try {
      const data = localStorage.getItem(USER_TEMPLATES_KEY);
      return data ? JSON.parse(data) : [];
    } catch (e) {
      console.error('加载用户模板失败:', e);
      return [];
    }
  }

  // 保存用户自定义模板
  function saveUserTemplate(template) {
    try {
      const templates = getUserTemplates();
      template.id = 'user_' + Date.now();
      template.isUserTemplate = true;
      templates.push(template);
      localStorage.setItem(USER_TEMPLATES_KEY, JSON.stringify(templates));
      showToast('模板保存成功', 'success');
      return template;
    } catch (e) {
      console.error('保存模板失败:', e);
      showToast('保存模板失败: ' + e.message, 'error');
      return null;
    }
  }

  // 删除用户自定义模板
  function deleteUserTemplate(templateId) {
    try {
      let templates = getUserTemplates();
      templates = templates.filter(t => t.id !== templateId);
      localStorage.setItem(USER_TEMPLATES_KEY, JSON.stringify(templates));
      showToast('模板已删除', 'success');
      return true;
    } catch (e) {
      console.error('删除模板失败:', e);
      showToast('删除模板失败', 'error');
      return false;
    }
  }

  // 获取所有模板（预设+用户）
  function getAllCampaignTemplates() {
    return [...CAMPAIGN_TEMPLATES, ...getUserTemplates()];
  }

  // 应用战役模板到表单
  function applyCampaignTemplate(templateId) {
    const allTemplates = getAllCampaignTemplates();
    const template = allTemplates.find(t => t.id === templateId);
    if (!template) {
      showToast('未找到该模板', 'error');
      return false;
    }

    const $ = id => document.getElementById(id);
    
    // 填充表单
    if ($('campaign')) $('campaign').value = template.campaign || '';
    if ($('style')) $('style').value = template.style || 'dark';
    if ($('scope')) $('scope').value = template.scope || 'region';
    if ($('ruleSystem')) $('ruleSystem').value = template.ruleSystem || 'dnd5e';
    if ($('levelMin')) $('levelMin').value = template.levelMin || 1;
    if ($('levelMax')) $('levelMax').value = template.levelMax || 10;
    if ($('mainQuestCount')) $('mainQuestCount').value = template.mainQuestCount || 5;
    if ($('sideQuestCount')) $('sideQuestCount').value = template.sideQuestCount || 3;
    if ($('mainNodesPerStage')) $('mainNodesPerStage').value = template.mainNodesPerStage || 2;
    if ($('sideNodesPerQuest')) $('sideNodesPerQuest').value = template.sideNodesPerQuest || 2;

    showToast(`已应用模板: ${template.name}`, 'success');
    return true;
  }

  // 从当前表单创建模板
  function createTemplateFromForm(name, description) {
    const $ = id => document.getElementById(id);
    
    const template = {
      name: name || '我的模板',
      description: description || '',
      category: '用户模板',
      campaign: $('campaign')?.value || '',
      style: $('style')?.value || 'dark',
      scope: $('scope')?.value || 'region',
      ruleSystem: $('ruleSystem')?.value || 'dnd5e',
      levelMin: parseInt($('levelMin')?.value || '1', 10),
      levelMax: parseInt($('levelMax')?.value || '10', 10),
      mainQuestCount: parseInt($('mainQuestCount')?.value || '5', 10),
      sideQuestCount: parseInt($('sideQuestCount')?.value || '3', 10),
      mainNodesPerStage: parseInt($('mainNodesPerStage')?.value || '2', 10),
      sideNodesPerQuest: parseInt($('sideNodesPerQuest')?.value || '2', 10)
    };

    return saveUserTemplate(template);
  }

  // 获取NPC模板
  function getNPCTemplates(category) {
    if (category && NPC_TEMPLATES[category]) {
      return NPC_TEMPLATES[category];
    }
    return NPC_TEMPLATES;
  }

  // 获取场景模板
  function getLocationTemplate(type) {
    return LOCATION_TEMPLATES[type] || null;
  }

  // 随机选择NPC模板
  function getRandomNPC(category) {
    const templates = category ? NPC_TEMPLATES[category] : Object.values(NPC_TEMPLATES).flat();
    if (!templates || templates.length === 0) return null;
    return templates[Math.floor(Math.random() * templates.length)];
  }

  // 渲染模板选择器HTML
  function renderTemplateSelector() {
    const allTemplates = getAllCampaignTemplates();
    const categories = [...new Set(allTemplates.map(t => t.category))];
    
    let html = `
      <div class="template-selector" id="templateSelector">
        <div class="template-header">
          <span class="template-header-icon">📋</span>
          <span class="template-header-title">从模板快速开始</span>
          <button class="template-toggle" id="templateToggle" title="展开/收起">▼</button>
        </div>
        <div class="template-content" id="templateContent">
          <div class="template-categories">
    `;
    
    for (const category of categories) {
      const templatesInCategory = allTemplates.filter(t => t.category === category);
      html += `
        <div class="template-category">
          <div class="category-name">${category}</div>
          <div class="template-grid">
      `;
      
      for (const template of templatesInCategory) {
        const isUser = template.isUserTemplate;
        html += `
          <div class="template-card ${isUser ? 'user-template' : ''}" data-template-id="${template.id}">
            <div class="template-card-header">
              <span class="template-name">${template.name}</span>
              ${isUser ? '<button class="template-delete" data-delete-id="' + template.id + '" title="删除">×</button>' : ''}
            </div>
            <div class="template-desc">${template.description || ''}</div>
            <div class="template-meta">
              <span class="template-tag">${template.scope === 'city' ? '城市' : template.scope === 'dungeon' ? '地下城' : '区域'}</span>
              <span class="template-tag">${template.levelMin || 1}-${template.levelMax || 10}级</span>
            </div>
          </div>
        `;
      }
      
      html += `
          </div>
        </div>
      `;
    }
    
    html += `
          </div>
          <div class="template-actions">
            <button id="btnSaveAsTemplate" class="template-save-btn">💾 保存当前设定为模板</button>
          </div>
        </div>
      </div>
    `;
    
    return html;
  }

  // 绑定模板选择器事件
  function bindTemplateSelectorEvents() {
    const container = document.getElementById('templateSelector');
    if (!container) return;

    // 切换展开/收起
    const toggle = document.getElementById('templateToggle');
    const content = document.getElementById('templateContent');
    if (toggle && content) {
      toggle.addEventListener('click', () => {
        content.classList.toggle('collapsed');
        toggle.textContent = content.classList.contains('collapsed') ? '▶' : '▼';
      });
    }

    // 点击模板卡片
    container.querySelectorAll('.template-card').forEach(card => {
      card.addEventListener('click', (e) => {
        if (e.target.classList.contains('template-delete')) return;
        const templateId = card.dataset.templateId;
        applyCampaignTemplate(templateId);
        // 高亮选中的卡片
        container.querySelectorAll('.template-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
      });
    });

    // 删除用户模板
    container.querySelectorAll('.template-delete').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const templateId = btn.dataset.deleteId;
        if (confirm('确定删除这个模板吗？')) {
          deleteUserTemplate(templateId);
          // 重新渲染
          const parent = container.parentElement;
          container.remove();
          const newHtml = renderTemplateSelector();
          parent.insertAdjacentHTML('afterbegin', newHtml);
          bindTemplateSelectorEvents();
        }
      });
    });

    // 保存为模板
    const saveBtn = document.getElementById('btnSaveAsTemplate');
    if (saveBtn) {
      saveBtn.addEventListener('click', () => {
        const name = prompt('请输入模板名称:', '我的模板');
        if (!name) return;
        const desc = prompt('请输入模板描述 (可选):', '');
        createTemplateFromForm(name, desc);
        // 重新渲染
        const parent = container.parentElement;
        container.remove();
        const newHtml = renderTemplateSelector();
        parent.insertAdjacentHTML('afterbegin', newHtml);
        bindTemplateSelectorEvents();
      });
    }
  }

  // 初始化模板系统
  function init() {
    // 初始化模板选择器
    const templateSection = document.getElementById('templateSection');
    const templateSelector = document.getElementById('templateSelector');
    const toggleBtn = document.getElementById('btnToggleTemplates');
    
    if (templateSection && templateSelector && toggleBtn) {
      // 渲染模板内容
      const allTemplates = getAllCampaignTemplates();
      const categories = [...new Set(allTemplates.map(t => t.category))];
      
      let html = '';
      for (const category of categories) {
        const templatesInCategory = allTemplates.filter(t => t.category === category);
        html += `
          <div class="template-category">
            <div class="category-name">${category}</div>
            <div class="template-grid">
        `;
        
        for (const template of templatesInCategory) {
          const isUser = template.isUserTemplate;
          html += `
            <div class="template-card ${isUser ? 'user-template' : ''}" data-template-id="${template.id}">
              <div class="template-card-header">
                <span class="template-name">${template.name}</span>
                ${isUser ? '<button class="template-delete" data-delete-id="' + template.id + '" title="删除">×</button>' : ''}
              </div>
              <div class="template-desc">${template.description || ''}</div>
              <div class="template-meta">
                <span class="template-tag">${template.scope === 'city' ? '城市' : template.scope === 'dungeon' ? '地下城' : '区域'}</span>
                <span class="template-tag">${template.levelMin || 1}-${template.levelMax || 10}级</span>
              </div>
            </div>
          `;
        }
        
        html += `
            </div>
          </div>
        `;
      }
      
      // 添加保存模板按钮
      html += `
        <div class="template-actions">
          <button id="btnSaveAsTemplate" class="template-save-btn">💾 保存当前设定为模板</button>
        </div>
      `;
      
      templateSelector.innerHTML = html;
      
      // 绑定切换展开/收起
      toggleBtn.addEventListener('click', () => {
        const isVisible = templateSelector.style.display !== 'none';
        templateSelector.style.display = isVisible ? 'none' : 'block';
        toggleBtn.textContent = isVisible ? '▼' : '▲';
      });
      
      // 绑定模板卡片点击事件
      templateSelector.querySelectorAll('.template-card').forEach(card => {
        card.addEventListener('click', (e) => {
          if (e.target.classList.contains('template-delete')) return;
          const templateId = card.dataset.templateId;
          applyCampaignTemplate(templateId);
          // 高亮选中的卡片
          templateSelector.querySelectorAll('.template-card').forEach(c => c.classList.remove('selected'));
          card.classList.add('selected');
          // 收起模板选择器
          templateSelector.style.display = 'none';
          toggleBtn.textContent = '▼';
        });
      });
      
      // 绑定删除用户模板
      templateSelector.querySelectorAll('.template-delete').forEach(btn => {
        btn.addEventListener('click', (e) => {
          e.stopPropagation();
          const templateId = btn.dataset.deleteId;
          if (confirm('确定删除这个模板吗？')) {
            deleteUserTemplate(templateId);
            // 重新初始化
            init();
          }
        });
      });
      
      // 绑定保存为模板
      document.getElementById('btnSaveAsTemplate')?.addEventListener('click', () => {
        const name = prompt('请输入模板名称:', '我的模板');
        if (!name) return;
        const desc = prompt('请输入模板描述 (可选):', '');
        createTemplateFromForm(name, desc);
        // 重新初始化
        init();
      });
    }
    
    console.log('[Templates] 初始化完成');
  }

  return {
    init,
    CAMPAIGN_TEMPLATES,
    NPC_TEMPLATES,
    LOCATION_TEMPLATES,
    getUserTemplates,
    saveUserTemplate,
    deleteUserTemplate,
    getAllCampaignTemplates,
    applyCampaignTemplate,
    createTemplateFromForm,
    getNPCTemplates,
    getLocationTemplate,
    getRandomNPC,
    renderTemplateSelector,
    bindTemplateSelectorEvents
  };
})();

window.Templates = Templates;