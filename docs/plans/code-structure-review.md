# JS代码结构评估与重构建议

> 基于当前项目结构的分析，2026-01-08

---

## 📊 当前结构评估

### ✅ 项目目录组织（优秀！）

当前项目已经有了很好的分层结构：

```
js/
├── core/              # 核心基础层
│   ├── config.js      # 全局配置
│   ├── utils.js       # 工具函数
│   ├── templates.js   # 模板系统
│   └── html-loader.js # HTML加载器
│
├── services/          # 服务层
│   ├── ai-service.js  # AI服务
│   └── window-manager.js
│
├── features/          # 功能模块
│   ├── battle-map.js  # 战斗地图
│   ├── encounter.js   # 遭遇战
│   └── kp-console.js  # KP控制台
│
├── ui/                # UI层
│   ├── ui-handlers.js # UI事件处理
│   ├── ui-node-mini.js
│   ├── ui-node-style.js
│   ├── ui-quest-editor.js
│   ├── ui-role-mode.js
│   ├── ui-dice.js
│   └── ui-backup.js
│
├── flow-engine/       # 流程引擎（已模块化）
├── generators/        # 生成器（已模块化）
├── map-data/          # 地图数据（已模块化）
├── prompts/           # Prompt模板（已模块化）
│
├── main.js            # 应用入口
└── prompts.js         # Prompt聚合
```

### ✅ 已良好模块化的部分

| 模块目录 | 子模块数 | 评价 |
|---------|---------|-----|
| `js/flow-engine/` | 8个 | 优秀，职责清晰 |
| `js/generators/` | 9个 | 优秀，逻辑分离 |
| `js/map-data/` | 10个 | 优秀，数据管理完善 |
| `js/prompts/` | 6个 | 良好，Prompt拆分合理 |

### 📁 分层架构优势

1. **core/** - 无业务依赖的基础设施
2. **services/** - 可复用的服务（AI、窗口管理）
3. **features/** - 独立的功能模块
4. **ui/** - UI相关逻辑集中管理
5. **模块目录/** - 复杂模块已拆分为子文件

---

## ⚠️ 可能需要关注的文件

根据经验，以下类型的文件容易膨胀：

| 文件 | 位置 | 建议 |
|-----|------|-----|
| `ui-handlers.js` | `js/ui/` | 如超过800行考虑拆分 |
| `battle-map.js` | `js/features/` | 如超过600行考虑拆分 |
| `templates.js` | `js/core/` | 如超过500行可拆分数据和逻辑 |

---

## 🎯 如果需要进一步优化

### 选项1：拆分 ui-handlers.js（如果过大）

```
js/ui/handlers/
├── index.js           # 聚合入口，保持 window.UIHandlers 兼容
├── panels.js          # 面板切换逻辑
├── ai-controls.js     # AI配置相关绑定
├── file-controls.js   # 文件导入导出绑定
├── float-windows.js   # 悬浮窗口管理
├── shortcuts.js       # 快捷键处理
└── init.js            # 初始化逻辑
```

### 选项2：拆分 battle-map.js（如果过大）

```
js/features/battle-map/
├── index.js           # 聚合入口
├── state.js           # 状态管理
├── render.js          # 渲染逻辑
├── events.js          # 事件处理
├── entities.js        # 实体管理
└── dialogs.js         # 对话框
```

### 选项3：拆分 templates.js（如果数据过多）

```
js/core/templates/
├── index.js                  # 聚合入口
├── campaign-presets.js       # 预设战役数据
├── npc-presets.js            # NPC模板数据
├── location-presets.js       # 场景模板数据
└── user-templates.js         # 用户自定义逻辑
```

---

## 📝 命名规范检查

当前命名**一致性良好**：

| 类型 | 风格 | 示例 |
|-----|------|------|
| 文件/目录 | kebab-case | `ui-handlers.js`, `flow-engine/` |
| 模块名 | PascalCase | `window.UIHandlers`, `window.FlowEngine` |
| 子模块 | PascalCase | `window.FlowState`, `window.MapDataNodes` |

---

## 🛠️ 重构Prompt模板

当需要拆分某个大文件时，使用这个prompt：

```markdown
# 重构请求：拆分 [文件名]

## 目标
将 `js/[path]/[file].js`（约XXX行）拆分为目录结构。

## 要求
1. 创建 `js/[path]/[name]/index.js` 作为聚合入口
2. 保持 `window.[ModuleName]` 接口完全兼容
3. 按功能拆分为子模块

## 约束
- 使用项目既有的IIFE模式
- 子模块暴露为 window.[ModuleName][SubName]
- index.js 代理所有方法，保持向后兼容
- 不修改任何现有功能

请逐个输出每个拆分后的文件完整代码。
```

---

## ✅ 总结

**当前架构评价：优秀** 🌟

1. **分层清晰**：core → services → features → ui
2. **模块化完善**：4个复杂模块已拆分为目录
3. **命名一致**：文件和模块命名风格统一
4. **职责分离**：各层职责明确

**建议**：
- 定期检查 `ui-handlers.js` 和 `battle-map.js` 的行数
- 新增功能时优先放入对应的分类目录
- 超过400行的文件考虑拆分

---

## 📚 相关文档

- [AI代码规范Prompt](./ai-code-standards-prompt.md) - 代码规范和prompt模板