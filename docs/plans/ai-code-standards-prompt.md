# AI友好的JavaScript代码规范与重构指导Prompt

> 本文档是一个可直接复制给AI的prompt模板，用于指导AI按照统一规范编写和重构JavaScript代码。

---

## 🎯 核心Prompt（直接复制使用）

```markdown
# JavaScript代码规范和架构指南

你正在为一个纯前端JavaScript项目编写/重构代码。请严格遵循以下规范：

## 1. 模块封装规范

### 1.1 基础模块结构（IIFE模式）
每个JS文件都使用IIFE（立即执行函数表达式）封装，通过 window 暴露API：

```javascript
/**
 * 模块名称 - 模块描述
 * 
 * 职责：
 * - 职责1
 * - 职责2
 */

const ModuleName = (() => {
  // 1. 导入依赖（从其他模块解构）
  const { $, showToast, debounce } = window.AppUtils;
  const { STORAGE_KEY, CONFIG } = window.AppConfig;
  
  // 2. 私有状态
  let privateState = null;
  const cache = new Map();
  
  // 3. 私有函数
  function privateHelper() {
    // ...
  }
  
  // 4. 公开API函数
  function publicMethod(arg1, arg2) {
    // ...
  }
  
  // 5. 初始化函数
  function init(options = {}) {
    // ...
  }
  
  // 6. 返回公开API对象
  return {
    init,
    publicMethod,
    // getter用于只读状态访问
    get currentState() { return privateState; }
  };
})();

// 7. 暴露到全局
window.ModuleName = ModuleName;
```

### 1.2 子模块聚合入口（index.js模式）
当模块过大需要拆分时，创建 `module/index.js` 作为聚合入口：

```javascript
/**
 * 模块名 - 主入口，整合所有子模块
 * 
 * 子模块：
 * - subA.js: 功能A描述
 * - subB.js: 功能B描述
 */

const ModuleName = (() => {
  // 引用子模块（子模块必须先加载）
  const subA = window.ModuleSubA;
  const subB = window.ModuleSubB;
  
  // 初始化
  function init(options = {}) {
    subA?.init?.(options);
    subB?.init?.(options);
  }
  
  // 统一导出API（代理到子模块）
  return {
    init,
    
    // 代理方法示例
    methodFromA: (...args) => subA?.methodFromA?.(...args),
    methodFromB: (...args) => subB?.methodFromB?.(...args),
    
    // getter代理
    get stateFromA() { return subA?.someState; }
  };
})();

window.ModuleName = ModuleName;
```

## 2. 代码风格规范

### 2.1 命名约定
- **模块名**：PascalCase（如 `FlowEngine`, `MapData`, `UIHandlers`）
- **函数名**：camelCase，动词开头（如 `renderNodes`, `saveData`, `handleClick`）
- **私有函数**：普通camelCase，可加下划线前缀表示内部使用
- **常量**：UPPER_SNAKE_CASE（如 `MAX_LENGTH`, `DEFAULT_CONFIG`）
- **DOM元素变量**：带El/Btn/Ctr后缀（如 `containerEl`, `submitBtn`）

### 2.2 函数设计原则
```javascript
// ✅ 好的做法：单一职责，小函数
function validateNode(node) {
  if (!node?.id) return false;
  if (!VALID_TYPES.includes(node.type)) return false;
  return true;
}

function sanitizeNode(node) {
  return {
    ...node,
    name: (node.name || '').slice(0, MAX_NAME_LENGTH),
    type: VALID_TYPES.includes(node.type) ? node.type : 'poi'
  };
}

// ❌ 避免：超长函数，多重职责
function processNode(node) {
  // 300行代码...验证、清洗、保存、渲染、日志...
}
```

### 2.3 错误处理模式
```javascript
// 对外API函数使用try-catch
function publicMethod(data) {
  try {
    return doSomething(data);
  } catch (e) {
    console.error('[ModuleName] publicMethod失败:', e);
    return null; // 或抛出更具体的错误
  }
}

// 可选链 + 空值合并处理可能缺失的模块
const result = window.OtherModule?.someMethod?.() ?? defaultValue;
```

### 2.4 注释规范
```javascript
/**
 * 函数描述（做什么）
 * @param {string} nodeId - 节点ID
 * @param {Object} options - 配置选项
 * @param {boolean} [options.force=false] - 是否强制刷新
 * @returns {Promise<Node|null>} 返回节点对象或null
 */
async function getNode(nodeId, options = {}) {
  // 实现...
}

// 单行注释用于解释「为什么」而非「做什么」
// 因为Firefox不支持某API，需要降级处理
if (!window.showDirectoryPicker) {
  return fallbackMethod();
}
```

## 3. 文件拆分规则

### 3.1 何时拆分
- 单个文件超过 **400-500行** 应考虑拆分
- 文件内有 **3个以上独立功能域** 应拆分
- 存在可复用的 **工具函数集合** 应独立

### 3.2 拆分目录结构
```
js/
├── module-name/          # 复杂模块目录
│   ├── index.js          # 聚合入口
│   ├── state.js          # 状态管理
│   ├── render.js         # 渲染相关
│   ├── events.js         # 事件处理
│   └── utils.js          # 模块内工具函数
├── module-simple.js      # 简单模块单文件
├── core/
│   ├── utils.js          # 全局工具函数
│   └── config.js         # 全局配置常量
└── services/
    └── ai-service.js     # 服务层模块
```

### 3.3 加载顺序管理
在HTML中按依赖顺序加载：
```html
<!-- 1. 基础层（无依赖）-->
<script src="js/core/config.js"></script>
<script src="js/core/utils.js"></script>

<!-- 2. 子模块（依赖基础层）-->
<script src="js/module/state.js"></script>
<script src="js/module/render.js"></script>

<!-- 3. 聚合入口（依赖子模块）-->
<script src="js/module/index.js"></script>

<!-- 4. 主入口（依赖所有）-->
<script src="js/main.js"></script>
```

## 4. 常见模式

### 4.1 状态管理模式
```javascript
// state.js - 共享状态
window.ModuleState = {
  data: null,
  selectedId: null,
  isLoading: false,
  cache: new Map(),
  
  // 回调钩子（由其他模块设置）
  onDataChange: null,
  onSelectionChange: null
};
```

### 4.2 事件代理模式
```javascript
// 使用事件代理而非给每个元素绑定
container.addEventListener('click', (e) => {
  const nodeEl = e.target.closest('.node-item');
  if (nodeEl) {
    handleNodeClick(nodeEl.dataset.id);
    return;
  }
  
  const btnEl = e.target.closest('.action-btn');
  if (btnEl) {
    handleAction(btnEl.dataset.action);
    return;
  }
});
```

### 4.3 防抖/节流包装
```javascript
// 配置型防抖保存
const debouncedSave = debounce(() => saveData(), 500);

// 输入时触发
inputEl.addEventListener('input', () => {
  updatePreview();
  debouncedSave();
});
```

### 4.4 安全访问其他模块
```javascript
// 使用可选链确保模块存在
if (window.FlowEngine?.render) {
  window.FlowEngine.render();
}

// 或使用默认值
const nodes = window.MapData?.mapData?.nodes ?? [];
```

## 5. AI协作最佳实践

### 5.1 保持文件独立可读
- 每个文件开头有清晰的模块说明
- 依赖关系在顶部明确列出
- 公开API在文件末尾return语句中一目了然

### 5.2 使用一致的模式
- 所有模块使用相同的IIFE结构
- 所有公开API使用相同的命名风格
- 错误处理使用统一模式

### 5.3 最小化全局污染
- 只暴露必要的顶层模块到window
- 子模块可以暴露（供调试），但主入口统一导出
- 配置常量统一放在AppConfig

### 5.4 文档即代码
- 重要函数使用JSDoc
- 复杂逻辑添加行内注释解释「为什么」
- 模块顶部列出职责和子模块
```

---

## 📋 重构请求Prompt模板

当你需要AI帮你重构代码时，可以使用这个模板：

```markdown
# 代码重构请求

## 目标文件
`js/xxx.js`（当前约XXX行）

## 重构目标
1. 将文件拆分为子模块目录结构
2. 保持现有API完全兼容
3. 遵循项目既有的IIFE模块规范

## 当前文件结构概述
- 第1-50行：配置和常量
- 第51-200行：状态管理相关
- 第201-400行：渲染函数
- 第401-600行：事件处理
- 第601-XXX行：工具函数

## 期望的目录结构
```
js/xxx/
├── index.js       # 聚合入口，暴露统一API
├── config.js      # 配置常量
├── state.js       # 状态管理
├── render.js      # 渲染函数
├── events.js      # 事件处理
└── utils.js       # 工具函数
```

## 约束条件
1. 必须使用IIFE + window.ModuleName模式
2. 所有子模块命名为 window.XxxSubName
3. index.js代理所有API，保持 window.Xxx 接口不变
4. 保留所有现有功能，不做功能修改

请逐个输出每个拆分后的文件完整代码。
```

---

## 🔧 代码审查Prompt模板

让AI帮你审查代码质量：

```markdown
# 代码审查请求

请审查以下代码，检查是否符合项目规范：

## 检查项
1. [ ] 模块封装是否使用IIFE + window暴露
2. [ ] 命名是否符合约定（PascalCase模块名、camelCase函数名）
3. [ ] 是否有超过400行的大文件需要拆分
4. [ ] 错误处理是否完善（try-catch、可选链）
5. [ ] 注释是否充分（模块说明、JSDoc、关键逻辑）
6. [ ] 依赖关系是否在顶部明确声明
7. [ ] 是否有重复代码可以抽取

## 待审查代码
[粘贴代码]

请指出问题并提供修改建议。
```

---

## 📦 新模块创建Prompt模板

让AI帮你创建符合规范的新模块：

```markdown
# 新模块创建请求

## 模块信息
- 模块名：XXXModule
- 文件路径：js/xxx-module.js
- 职责：描述这个模块做什么

## 依赖
- AppUtils（$, showToast）
- AppConfig（配置常量）
- MapData（数据访问）

## 需要的公开API
1. `init(options)` - 初始化模块
2. `doSomething(param)` - 功能描述
3. `get currentState` - 获取当前状态

## 需要的内部功能
- 私有状态管理
- 事件监听
- 数据验证

请按照项目的IIFE模块规范创建完整代码。
```

---

## 💡 常见问题FAQ

### Q: 为什么不用ES6 Module？
A: 这是一个无构建工具的纯前端项目，直接在浏览器中运行。IIFE模式在这种场景下更简单直接，避免了模块打包的复杂性。

### Q: 子模块之间如何通信？
A: 通过共享的状态对象（如 `window.ModuleState`）或通过主入口模块协调。避免子模块之间直接互相引用。

### Q: 如何处理异步初始化？
A: 使用事件机制：
```javascript
// 等待HTML加载完成
window.addEventListener('html-loaded', boot, { once: true });

// 或使用超时兜底
setTimeout(() => {
  if (!window._appBooted) boot();
}, 1000);
```

### Q: 文件太多了怎么管理加载顺序？
A: 在HTML中使用注释分组，按层级组织：
```html
<!-- === 基础层 === -->
<script src="js/core/config.js"></script>
<script src="js/core/utils.js"></script>

<!-- === 业务层 - 子模块 === -->
<script src="js/module/state.js"></script>

<!-- === 业务层 - 主入口 === -->
<script src="js/module/index.js"></script>
```

---

## ✅ 完整示例：一个中等复杂度模块

```javascript
/**
 * NodeManager - 节点管理模块
 * 
 * 职责：
 * - 节点的CRUD操作
 * - 节点选择状态管理
 * - 节点验证和规范化
 * 
 * 依赖：
 * - AppUtils: $, showToast, debounce
 * - AppConfig: VALID_NODE_TYPES, MAX_STRING_LENGTH
 * - MapData: mapData（数据源）
 */

const NodeManager = (() => {
  // ========== 依赖导入 ==========
  const { $, showToast, debounce } = window.AppUtils;
  const { VALID_NODE_TYPES, MAX_STRING_LENGTH } = window.AppConfig;
  
  // ========== 私有状态 ==========
  let selectedNodeId = null;
  let onSelectionChange = null;
  
  // ========== 私有函数 ==========
  
  /**
   * 验证节点数据是否有效
   * @param {Object} node - 节点对象
   * @returns {boolean}
   */
  function validateNode(node) {
    if (!node?.id || typeof node.id !== 'string') return false;
    if (!VALID_NODE_TYPES.includes(node.type)) return false;
    return true;
  }
  
  /**
   * 规范化节点数据
   * @param {Object} node - 原始节点
   * @returns {Object} 规范化后的节点
   */
  function sanitizeNode(node) {
    return {
      id: String(node.id || '').trim(),
      name: String(node.name || '').slice(0, MAX_STRING_LENGTH.name),
      type: VALID_NODE_TYPES.includes(node.type) ? node.type : 'poi',
      x: Number.isFinite(node.x) ? node.x : 0,
      y: Number.isFinite(node.y) ? node.y : 0,
      discovered: Boolean(node.discovered),
      summary: String(node.summary || ''),
      secrets: String(node.secrets || '')
    };
  }
  
  // ========== 公开API ==========
  
  /**
   * 初始化模块
   * @param {Object} options - 配置选项
   * @param {Function} [options.onSelectionChange] - 选择变化回调
   */
  function init(options = {}) {
    if (options.onSelectionChange) {
      onSelectionChange = options.onSelectionChange;
    }
    console.log('[NodeManager] 初始化完成');
  }
  
  /**
   * 获取节点
   * @param {string} nodeId - 节点ID
   * @returns {Object|null}
   */
  function getNode(nodeId) {
    const nodes = window.MapData?.mapData?.nodes ?? [];
    return nodes.find(n => n.id === nodeId) || null;
  }
  
  /**
   * 添加节点
   * @param {Object} nodeData - 节点数据
   * @returns {Object|null} 添加的节点或null
   */
  function addNode(nodeData) {
    try {
      if (!validateNode(nodeData)) {
        showToast('节点数据无效', 'error');
        return null;
      }
      
      const node = sanitizeNode(nodeData);
      const nodes = window.MapData?.mapData?.nodes;
      
      if (!nodes) {
        console.error('[NodeManager] MapData未初始化');
        return null;
      }
      
      // 检查ID重复
      if (nodes.some(n => n.id === node.id)) {
        showToast('节点ID已存在', 'warning');
        return null;
      }
      
      nodes.push(node);
      window.MapData?.saveAll?.();
      showToast('节点已添加', 'success');
      
      return node;
    } catch (e) {
      console.error('[NodeManager] addNode失败:', e);
      return null;
    }
  }
  
  /**
   * 选择节点
   * @param {string|null} nodeId - 节点ID或null取消选择
   */
  function selectNode(nodeId) {
    const prevId = selectedNodeId;
    selectedNodeId = nodeId;
    
    if (prevId !== nodeId && onSelectionChange) {
      onSelectionChange(nodeId, prevId);
    }
  }
  
  /**
   * 删除节点
   * @param {string} nodeId - 节点ID
   * @returns {boolean} 是否成功
   */
  function deleteNode(nodeId) {
    try {
      const nodes = window.MapData?.mapData?.nodes;
      const edges = window.MapData?.mapData?.edges;
      
      if (!nodes) return false;
      
      const index = nodes.findIndex(n => n.id === nodeId);
      if (index === -1) return false;
      
      // 删除节点
      nodes.splice(index, 1);
      
      // 删除相关边
      if (edges) {
        for (let i = edges.length - 1; i >= 0; i--) {
          if (edges[i].source === nodeId || edges[i].target === nodeId) {
            edges.splice(i, 1);
          }
        }
      }
      
      // 清除选择
      if (selectedNodeId === nodeId) {
        selectNode(null);
      }
      
      window.MapData?.saveAll?.();
      return true;
    } catch (e) {
      console.error('[NodeManager] deleteNode失败:', e);
      return false;
    }
  }
  
  // ========== 返回公开API ==========
  return {
    init,
    getNode,
    addNode,
    selectNode,
    deleteNode,
    
    // getter访问私有状态
    get selectedNodeId() { return selectedNodeId; }
  };
})();

// 暴露到全局
window.NodeManager = NodeManager;
```

---

*最后更新：2026-01-08*
*适用于：无构建工具的纯前端JavaScript项目*