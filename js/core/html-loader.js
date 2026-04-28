/**
 * HTML片段加载器
 * 用于动态加载HTML片段到页面中
 * 
 * 使用方式：
 * 1. 在 index.html 中添加占位符: <div data-html-include="html/panel-settings.html"></div>
 * 2. 调用 HtmlLoader.loadAll() 加载所有片段
 */

const HtmlLoader = {
  // 缓存已加载的HTML
  cache: new Map(),
  
  /**
   * 加载单个HTML片段
   * @param {string} url - HTML文件路径
   * @returns {Promise<string>} HTML内容
   */
  async load(url) {
    if (this.cache.has(url)) {
      return this.cache.get(url);
    }
    
    try {
      const response = await fetch(url);
      if (!response.ok) {
        throw new Error(`Failed to load ${url}: ${response.status}`);
      }
      const html = await response.text();
      this.cache.set(url, html);
      return html;
    } catch (error) {
      console.error(`[HtmlLoader] Error loading ${url}:`, error);
      return `<!-- Error loading ${url} -->`;
    }
  },
  
  /**
   * 加载所有带 data-html-include 属性的元素
   * @returns {Promise<void>}
   */
  async loadAll() {
    const includes = document.querySelectorAll('[data-html-include]');
    const promises = Array.from(includes).map(async (element) => {
      const url = element.getAttribute('data-html-include');
      const html = await this.load(url);
      element.outerHTML = html;
    });
    
    await Promise.all(promises);
    console.log(`[HtmlLoader] Loaded ${includes.length} HTML fragments`);
  },
  
  /**
   * 加载HTML到指定容器
   * @param {string} url - HTML文件路径
   * @param {string|HTMLElement} container - 容器选择器或元素
   * @returns {Promise<void>}
   */
  async loadInto(url, container) {
    const element = typeof container === 'string' 
      ? document.querySelector(container) 
      : container;
      
    if (!element) {
      console.error(`[HtmlLoader] Container not found: ${container}`);
      return;
    }
    
    const html = await this.load(url);
    element.innerHTML = html;
  },
  
  /**
   * 预加载HTML片段（不插入DOM）
   * @param {string[]} urls - URL数组
   * @returns {Promise<void>}
   */
  async preload(urls) {
    await Promise.all(urls.map(url => this.load(url)));
  }
};

// 页面加载时自动处理 data-html-include
document.addEventListener('DOMContentLoaded', () => {
  // 如果需要自动加载，取消下面的注释
  // HtmlLoader.loadAll();
});

// 导出供其他模块使用
window.HtmlLoader = HtmlLoader;