# 世界生成分层方案

## 问题分析

当前系统有两种生成模式：
1. **任务优先模式** (Quest First) - 先生成任务线，再生成地图节点
2. **地图优先模式** (Map First) - 先生成地图节点，再生成任务线

但两种模式都缺少**地形层**的概念，导致：
- 节点只有类型（城市、村庄），没有所处地形环境（峡谷、森林、高地）
- 世界缺乏地理连贯性
- 无法体现地形对旅行和冒险的影响

---

## 建议方案：三层生成架构

### 核心思路
无论哪种模式，都引入**地形层**作为世界的基础骨架：

```
┌─────────────────────────────────────────────────────────┐
│                    第三层：内容层                        │
│         (NPC、情报、战斗地图、详细描述)                   │
├─────────────────────────────────────────────────────────┤
│                    第二层：叙事层                        │
│              (任务线、事件、剧情关联)                     │
├─────────────────────────────────────────────────────────┤
│                    第一层：地理层                        │
│           (地形区域、节点位置、道路网络)                  │
└─────────────────────────────────────────────────────────┘
```

---

## 方案A：地形优先模式（推荐新增）

### 生成流程
```
第1步：生成地形骨架
    ↓
第2步：在地形上放置节点
    ↓
第3步：生成任务线（关联节点）
    ↓
第4步：生成详细内容
```

### 第1步：地形骨架生成

AI 生成世界的地形区域布局：

```json
{
  "regions": [
    {
      "id": "northern_highlands",
      "name": "北境高地",
      "terrain": "highland",
      "climate": "cold",
      "description": "常年积雪的高原地带，矮人王国的领地",
      "bounds": { "x": -500, "y": -400, "width": 600, "height": 400 },
      "features": ["雪山", "冰川", "矮人要塞"]
    },
    {
      "id": "darkwood_forest",
      "name": "暗木森林",
      "terrain": "forest",
      "climate": "temperate",
      "description": "古老的精灵森林，充满神秘与危险",
      "bounds": { "x": 100, "y": 0, "width": 400, "height": 500 },
      "features": ["古树", "精灵遗迹", "妖精环"]
    },
    {
      "id": "serpent_canyon",
      "name": "蛇形峡谷",
      "terrain": "canyon",
      "climate": "arid",
      "description": "蜿蜒的深谷，传说有远古巨龙沉睡",
      "bounds": { "x": -200, "y": 100, "width": 300, "height": 600 },
      "features": ["悬崖", "洞穴", "地下河"]
    }
  ],
  "connections": [
    { "from": "northern_highlands", "to": "darkwood_forest", "type": "mountain_pass" },
    { "from": "darkwood_forest", "to": "serpent_canyon", "type": "forest_trail" }
  ]
}
```

### 第2步：节点放置

在地形区域内放置节点，节点自动继承所在区域的地形：

```json
{
  "nodes": [
    {
      "id": "ironhold",
      "name": "铁堡",
      "type": "city",
      "region": "northern_highlands",
      "terrain": "highland",  // 继承自区域
      "x": -300,
      "y": -200,
      "summary": "矮人王国的首都，建在山腹之中"
    },
    {
      "id": "sylvan_glade",
      "name": "林间空地",
      "type": "village",
      "region": "darkwood_forest",
      "terrain": "forest",  // 继承自区域
      "x": 250,
      "y": 200,
      "summary": "精灵与人类混居的小村落"
    }
  ]
}
```

### 地形类型定义

```javascript
const TERRAIN_TYPES = {
  // 自然地形
  plains: { name: '平原', travelMod: 1.0, icon: '🌾' },
  forest: { name: '森林', travelMod: 1.3, icon: '🌲' },
  mountain: { name: '山地', travelMod: 1.8, icon: '⛰️' },
  highland: { name: '高地', travelMod: 1.4, icon: '🏔️' },
  canyon: { name: '峡谷', travelMod: 1.5, icon: '🏜️' },
  swamp: { name: '沼泽', travelMod: 2.0, icon: '🌿' },
  desert: { name: '沙漠', travelMod: 1.6, icon: '🏜️' },
  tundra: { name: '冻原', travelMod: 1.7, icon: '❄️' },
  
  // 水域
  coastal: { name: '海岸', travelMod: 1.1, icon: '🏖️' },
  lake: { name: '湖区', travelMod: 1.2, icon: '🏞️' },
  river: { name: '河谷', travelMod: 1.1, icon: '🌊' },
  
  // 特殊
  volcanic: { name: '火山', travelMod: 2.5, icon: '🌋' },
  underground: { name: '地下', travelMod: 1.5, icon: '🕳️' },
  magical: { name: '魔法区', travelMod: 0.5, icon: '✨' }
};
```

---

## 方案B：改进现有两种模式

如果不想大改架构，可以在现有模式中加入地形：

### 任务优先模式改进

```
第1步：生成任务线（不变）
    ↓
第2步：生成地形区域（新增）
    ↓
第3步：在地形上生成节点（改进）
    ↓
第4步：生成详细内容
```

### 地图优先模式改进

```
第1步：生成地形区域（新增）
    ↓
第2步：在地形上生成节点（改进）
    ↓
第3步：生成任务线
    ↓
第4步：生成详细内容
```

---

## 推荐方案：统一三模式

### 用户选择界面

```
生成模式：
○ 地形优先 - 先构建世界地理，再填充内容（推荐用于沙盒探索）
○ 任务优先 - 先设计剧情，再构建世界（推荐用于线性剧情）
○ 地图优先 - 先放置地点，再编织故事（推荐用于自由创作）
```

### 三种模式的生成顺序

| 步骤 | 地形优先 | 任务优先 | 地图优先 |
|------|----------|----------|----------|
| 1 | 地形区域 | 任务线 | 节点草图 |
| 2 | 节点放置 | 地形区域 | 地形推断 |
| 3 | 任务线 | 节点放置 | 任务线 |
| 4 | 详细内容 | 详细内容 | 详细内容 |

### 地形推断逻辑（地图优先模式）

当用户先放置节点时，系统可以根据节点类型推断地形：

```javascript
function inferTerrainFromNodeType(nodeType) {
  const terrainMap = {
    // 聚落类 - 通常在平原或河谷
    city: ['plains', 'river', 'coastal'],
    town: ['plains', 'forest', 'highland'],
    village: ['plains', 'forest', 'highland', 'river'],
    port: ['coastal', 'river'],
    
    // 自然类 - 直接对应地形
    forest: ['forest'],
    mountain: ['mountain'],
    swamp: ['swamp'],
    desert: ['desert'],
    
    // 建筑类 - 根据功能推断
    castle: ['highland', 'mountain', 'plains'],
    temple: ['mountain', 'forest', 'plains'],
    dungeon: ['underground', 'mountain', 'canyon'],
    ruins: ['forest', 'desert', 'canyon'],
    
    // 默认
    poi: ['plains', 'forest', 'highland']
  };
  
  const options = terrainMap[nodeType] || ['plains'];
  return options[Math.floor(Math.random() * options.length)];
}
```

---

## 实现优先级

### Phase 1：基础地形支持
1. 添加 `terrain` 字段到节点数据结构
2. 在节点编辑面板添加地形选择
3. 在地图渲染时显示地形信息

### Phase 2：地形区域系统
1. 添加 `regions` 数据结构
2. 实现区域可视化（背景色块或边界线）
3. 节点自动继承区域地形

### Phase 3：地形优先生成模式
1. 新增地形生成 Prompt
2. 实现地形→节点→任务的生成流程
3. 添加地形对旅行时间的影响

### Phase 4：地形交互
1. 地形区域编辑器
2. 地形对遭遇的影响
3. 天气系统与地形联动

---

## 数据结构变更

### 节点结构（新增 terrain 和 region）

```javascript
{
  id: "village_01",
  name: "林边村",
  type: "village",
  terrain: "forest",      // 新增：所处地形
  region: "darkwood",     // 新增：所属区域ID
  x: 100,
  y: 200,
  discovered: true,
  summary: "...",
  secrets: "..."
}
```

### 地图数据结构（新增 regions）

```javascript
{
  version: 4,  // 版本升级
  title: "暗影大陆",
  style: "dark",
  scope: "region",
  
  // 新增：地形区域
  regions: [
    {
      id: "darkwood",
      name: "暗木森林",
      terrain: "forest",
      bounds: { x: 0, y: 0, width: 500, height: 400 },
      description: "古老的精灵森林"
    }
  ],
  
  nodes: [...],
  edges: [...]
}
```

---

## 下一步行动

请选择：
1. **快速实现**：只添加节点的 terrain 字段，不做区域系统
2. **完整实现**：实现完整的地形区域系统
3. **渐进实现**：按 Phase 1-4 逐步实现