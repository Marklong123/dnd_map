/**
 * 开发者元素定位器
 * 用于在页面上精确定位元素的代码位置
 * 
 * 使用方式：
 * 1. 在开发者选项中开启"元素定位器"
 * 2. 悬停在任意元素上查看高亮
 * 3. 点击元素获取详细定位信息
 * 4. 复制定位信息粘贴给AI进行修改
 */

const DevLocator = {
  enabled: false,
  highlightEl: null,
  infoPanel: null,
  currentTarget: null,
  
  // HTML片段来源映射（由HtmlLoader加载时记录）
  htmlSourceMap: new Map(),
  
  /**
   * 初始化定位器
   */
  init() {
    this.createHighlightOverlay();
    this.createInfoPanel();
    this.bindEvents();
    console.log('[DevLocator] 元素定位器已初始化');
  },
  
  /**
   * 创建高亮覆盖层
   */
  createHighlightOverlay() {
    this.highlightEl = document.createElement('div');
    this.highlightEl.id = 'devLocatorHighlight';
    this.highlightEl.style.cssText = `
      position: fixed;
      pointer-events: none;
      border: 2px dashed #e94560;
      background: rgba(233, 69, 96, 0.1);
      z-index: 99999;
      display: none;
      transition: all 0.1s ease;
      box-shadow: 0 0 0 4px rgba(233, 69, 96, 0.2);
    `;
    
    // 标签显示元素信息
    const label = document.createElement('div');
    label.id = 'devLocatorLabel';
    label.style.cssText = `
      position: absolute;
      top: -24px;
      left: 0;
      background: #e94560;
      color: white;
      font-size: 11px;
      font-family: 'Fira Code', monospace;
      padding: 2px 8px;
      border-radius: 3px;
      white-space: nowrap;
      max-width: 400px;
      overflow: hidden;
      text-overflow: ellipsis;
    `;
    this.highlightEl.appendChild(label);
    
    document.body.appendChild(this.highlightEl);
  },
  
  /**
   * 创建信息面板
   */
  createInfoPanel() {
    this.infoPanel = document.createElement('div');
    this.infoPanel.id = 'devLocatorPanel';
    this.infoPanel.innerHTML = `
      <div class="dev-locator-header">
        <span class="dev-locator-title">🎯 元素定位信息</span>
        <button class="dev-locator-close" onclick="DevLocator.hidePanel()">✕</button>
      </div>
      <div class="dev-locator-body">
        <div class="dev-locator-section">
          <label>📌 选择器</label>
          <div class="dev-locator-value" id="devLocSelector"></div>
          <button class="dev-locator-copy" data-target="devLocSelector">复制</button>
        </div>
        <div class="dev-locator-section">
          <label>🆔 ID</label>
          <div class="dev-locator-value" id="devLocId"></div>
        </div>
        <div class="dev-locator-section">
          <label>🏷️ Class</label>
          <div class="dev-locator-value" id="devLocClass"></div>
        </div>
        <div class="dev-locator-section">
          <label>📄 HTML来源</label>
          <div class="dev-locator-value" id="devLocHtml"></div>
          <button class="dev-locator-copy" data-target="devLocHtml">复制</button>
        </div>
        <div class="dev-locator-section">
          <label>📐 位置尺寸</label>
          <div class="dev-locator-value" id="devLocRect"></div>
        </div>
        <div class="dev-locator-section">
          <label>🏗️ 完整路径</label>
          <div class="dev-locator-value dev-locator-path" id="devLocPath"></div>
          <button class="dev-locator-copy" data-target="devLocPath">复制</button>
        </div>
        <div class="dev-locator-section">
          <label>📋 快捷定位码</label>
          <div class="dev-locator-value dev-locator-code" id="devLocCode"></div>
          <button class="dev-locator-copy" data-target="devLocCode">复制</button>
        </div>
      </div>
      <div class="dev-locator-footer">
        <button class="dev-locator-btn" onclick="DevLocator.inspectInDevTools()">🔧 在DevTools中查看</button>
        <button class="dev-locator-btn primary" onclick="DevLocator.copyAllInfo()">📋 复制全部信息</button>
      </div>
    `;
    
    document.body.appendChild(this.infoPanel);
    
    // 绑定复制按钮事件
    this.infoPanel.querySelectorAll('.dev-locator-copy').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const targetId = e.target.dataset.target;
        const text = document.getElementById(targetId).textContent;
        this.copyToClipboard(text);
        e.target.textContent = '✓ 已复制';
        setTimeout(() => e.target.textContent = '复制', 1500);
      });
    });
  },
  
  /**
   * 绑定事件
   */
  bindEvents() {
    // 使用捕获阶段确保优先处理
    document.addEventListener('mousemove', (e) => {
      if (!this.enabled) return;
      this.onMouseMove(e);
    }, true);
    
    document.addEventListener('click', (e) => {
      if (!this.enabled) return;
      
      // 忽略定位器自身的元素
      if (e.target.closest('#devLocatorPanel') || 
          e.target.closest('#devLocatorHighlight')) {
        return;
      }
      
      e.preventDefault();
      e.stopPropagation();
      this.onElementClick(e);
    }, true);
    
    // ESC关闭面板或退出定位器模式
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (this.infoPanel.classList.contains('show')) {
          this.hidePanel();
        } else if (this.enabled) {
          // ESC退出定位器模式
          this.disable();
          // 同步更新开关状态
          const toggle = document.getElementById('devLocatorToggle');
          const indicator = document.getElementById('devLocatorIndicator');
          if (toggle) toggle.checked = false;
          if (indicator) indicator.style.display = 'none';
          if (window.AppUtils?.showToast) {
            window.AppUtils.showToast('元素定位器已关闭', 'info');
          }
        }
      }
    });
  },
  
  /**
   * 鼠标移动处理
   */
  onMouseMove(e) {
    const target = e.target;
    
    // 忽略定位器自身的元素
    if (target.closest('#devLocatorPanel') || 
        target.closest('#devLocatorHighlight')) {
      this.highlightEl.style.display = 'none';
      return;
    }
    
    this.currentTarget = target;
    this.updateHighlight(target);
  },
  
  /**
   * 更新高亮位置
   */
  updateHighlight(el) {
    const rect = el.getBoundingClientRect();
    const label = this.highlightEl.querySelector('#devLocatorLabel');
    
    this.highlightEl.style.display = 'block';
    this.highlightEl.style.top = rect.top + 'px';
    this.highlightEl.style.left = rect.left + 'px';
    this.highlightEl.style.width = rect.width + 'px';
    this.highlightEl.style.height = rect.height + 'px';
    
    // 更新标签文本
    const tagName = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const cls = el.className && typeof el.className === 'string' 
      ? '.' + el.className.split(' ').filter(c => c).slice(0, 2).join('.')
      : '';
    label.textContent = `<${tagName}${id}${cls}>`;
    
    // 调整标签位置（避免超出视口）
    if (rect.top < 24) {
      label.style.top = 'auto';
      label.style.bottom = '-24px';
    } else {
      label.style.top = '-24px';
      label.style.bottom = 'auto';
    }
  },
  
  /**
   * 元素点击处理
   */
  onElementClick(e) {
    const target = e.target;
    this.showPanel(target);
  },
  
  /**
   * 显示信息面板
   */
  showPanel(el) {
    // 获取各种定位信息
    const selector = this.getSelector(el);
    const id = el.id || '(无)';
    const className = el.className && typeof el.className === 'string' 
      ? el.className : '(无)';
    const htmlSource = this.findHtmlSource(el);
    const rect = el.getBoundingClientRect();
    const path = this.getElementPath(el);
    const code = this.generateLocatorCode(el, htmlSource);
    
    // 填充信息
    document.getElementById('devLocSelector').textContent = selector;
    document.getElementById('devLocId').textContent = id;
    document.getElementById('devLocClass').textContent = className;
    document.getElementById('devLocHtml').textContent = htmlSource;
    document.getElementById('devLocRect').textContent = 
      `${Math.round(rect.width)}×${Math.round(rect.height)} @ (${Math.round(rect.left)}, ${Math.round(rect.top)})`;
    document.getElementById('devLocPath').textContent = path;
    document.getElementById('devLocCode').textContent = code;
    
    // 定位面板到元素附近
    const panelRect = this.infoPanel.getBoundingClientRect();
    let top = rect.bottom + 10;
    let left = rect.left;
    
    // 确保不超出视口
    if (top + 400 > window.innerHeight) {
      top = Math.max(10, rect.top - 400 - 10);
    }
    if (left + 380 > window.innerWidth) {
      left = Math.max(10, window.innerWidth - 390);
    }
    
    this.infoPanel.style.top = top + 'px';
    this.infoPanel.style.left = left + 'px';
    this.infoPanel.classList.add('show');
  },
  
  /**
   * 隐藏信息面板
   */
  hidePanel() {
    this.infoPanel.classList.remove('show');
  },
  
  /**
   * 获取元素的CSS选择器
   */
  getSelector(el) {
    if (el.id) {
      return `#${el.id}`;
    }
    
    const tag = el.tagName.toLowerCase();
    const classes = el.className && typeof el.className === 'string'
      ? el.className.split(' ').filter(c => c).map(c => `.${c}`).join('')
      : '';
    
    // 计算同类型兄弟元素中的索引
    let nth = '';
    if (el.parentElement) {
      const siblings = Array.from(el.parentElement.children)
        .filter(child => child.tagName === el.tagName);
      if (siblings.length > 1) {
        const index = siblings.indexOf(el) + 1;
        nth = `:nth-of-type(${index})`;
      }
    }
    
    return `${tag}${classes}${nth}`;
  },
  
  /**
   * 获取元素的完整DOM路径
   */
  getElementPath(el) {
    const path = [];
    let current = el;
    
    while (current && current !== document.body) {
      const tag = current.tagName.toLowerCase();
      const id = current.id ? `#${current.id}` : '';
      const cls = current.className && typeof current.className === 'string'
        ? '.' + current.className.split(' ').filter(c => c).slice(0, 1).join('.')
        : '';
      
      path.unshift(`${tag}${id}${cls}`);
      current = current.parentElement;
    }
    
    return path.join(' > ');
  },
  
  /**
   * 查找元素所在的HTML片段来源
   */
  findHtmlSource(el) {
    // 向上遍历查找data-html-include标记的父元素
    let current = el;
    while (current && current !== document.body) {
      // 检查是否有记录的HTML来源
      if (this.htmlSourceMap.has(current)) {
        return this.htmlSourceMap.get(current);
      }
      
      // 检查特定的面板ID来推断来源
      if (current.id) {
        const sourceMapping = {
          'panelTools': 'html/panel-settings.html',
          'panelGenerate': 'html/panel-generate.html',
          'panelAI': 'html/panel-ai.html',
          'panelQuest': 'html/panel-quest.html',
          'panelFile': 'html/panel-file.html',
          'diceFloat': 'html/dialogs/dialog-dice.html',
          'bmFloat': 'html/dialogs/dialog-battlemap.html',
          'promptWin': 'html/dialogs/dialog-prompts.html',
          'nodeMini': 'html/components/node-mini.html',
          'genProgressModal': 'html/components/progress-modal.html',
        };
        
        if (sourceMapping[current.id]) {
          return sourceMapping[current.id];
        }
      }
      
      current = current.parentElement;
    }
    
    return 'index.html (主文件)';
  },
  
  /**
   * 生成快捷定位码（供AI使用）
   */
  generateLocatorCode(el, htmlSource) {
    const tag = el.tagName.toLowerCase();
    const id = el.id ? `#${el.id}` : '';
    const mainClass = el.className && typeof el.className === 'string'
      ? el.className.split(' ')[0]
      : '';
    
    const selector = id || (mainClass ? `.${mainClass}` : tag);
    const file = htmlSource.replace('html/', '').replace('.html', '');
    
    // 生成格式化的定位码
    return `[${file}] ${selector}`;
  },
  
  /**
   * 复制到剪贴板
   */
  async copyToClipboard(text) {
    try {
      await navigator.clipboard.writeText(text);
      if (window.AppUtils?.showToast) {
        window.AppUtils.showToast('已复制到剪贴板', 'success');
      }
    } catch (err) {
      console.error('[DevLocator] 复制失败:', err);
      // 降级方案
      const textarea = document.createElement('textarea');
      textarea.value = text;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
  },
  
  /**
   * 复制全部信息（简化格式，只保留关键定位信息）
   */
  copyAllInfo() {
    const htmlSource = document.getElementById('devLocHtml').textContent;
    const path = document.getElementById('devLocPath').textContent;
    const selector = document.getElementById('devLocSelector').textContent;
    
    // 简化格式，只保留最关键的3行定位信息
    const info = `文件: ${htmlSource}
路径: ${path}
选择器: ${selector}`;
    
    this.copyToClipboard(info);
    
    const btn = this.infoPanel.querySelector('.dev-locator-btn.primary');
    btn.textContent = '✓ 已复制';
    setTimeout(() => btn.textContent = '📋 复制全部信息', 1500);
  },
  
  /**
   * 在DevTools中查看元素
   */
  inspectInDevTools() {
    if (this.currentTarget) {
      console.log('[DevLocator] 检查元素:', this.currentTarget);
      console.dir(this.currentTarget);
      // 触发inspect（在某些浏览器中有效）
      if (typeof inspect === 'function') {
        inspect(this.currentTarget);
      }
    }
  },
  
  /**
   * 启用定位器
   */
  enable() {
    this.enabled = true;
    document.body.classList.add('dev-locator-active');
    console.log('[DevLocator] 元素定位器已启用 - 点击任意元素查看定位信息');
    if (window.AppUtils?.showToast) {
      window.AppUtils.showToast('🎯 元素定位器已启用 - 点击查看元素信息', 'info');
    }
  },
  
  /**
   * 禁用定位器
   */
  disable() {
    this.enabled = false;
    this.highlightEl.style.display = 'none';
    this.hidePanel();
    document.body.classList.remove('dev-locator-active');
    console.log('[DevLocator] 元素定位器已禁用');
  },
  
  /**
   * 切换定位器状态
   */
  toggle() {
    if (this.enabled) {
      this.disable();
    } else {
      this.enable();
    }
    return this.enabled;
  }
};

// 初始化（在DOM加载后）
if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => DevLocator.init());
} else {
  DevLocator.init();
}

// 暴露给全局
window.DevLocator = DevLocator;