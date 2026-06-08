/**
 * DND 图谱地图 - 工具函数
 */

// DOM 查询快捷函数
const $ = x => document.getElementById(x);

// 数值夹紧函数
const clampNum = (v, fb) => { 
  const n = Number(v); 
  return Number.isFinite(n) ? n : fb; 
};

// 确保URL指向 OpenAI 兼容接口根路径
const ensureV1 = (baseUrl) => {
  const u = String(baseUrl||"").trim().replace(/\/+$/,"");
  if (!u) return "";
  if (/\/v\d+(?:beta)?\/openai$/i.test(u)) return u;
  return u.endsWith("/v1") ? u : u+"/v1";
};

// 生成slug ID
const slugId = (x) => String(x||"").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g,"").replace(/--+/g,"-");

// 防抖函数
function debounce(fn, delay) { 
  let t = null; 
  return (...args) => { 
    clearTimeout(t); 
    t = setTimeout(() => fn.apply(this, args), delay); 
  }; 
}

// 安全JSON解析（增强版，支持markdown代码块和截断修复）
const safeJsonParseFromText = (text) => {
  const s = String(text || "").trim();
  
  // 1. 尝试直接解析
  try {
    return JSON.parse(s);
  } catch(e) {}
  
  // 2. 尝试提取markdown代码块中的JSON
  // 匹配 ```json ... ``` 或 ``` ... ```
  const codeBlockMatch = s.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch && codeBlockMatch[1]) {
    const codeContent = codeBlockMatch[1].trim();
    try {
      return JSON.parse(codeContent);
    } catch(e) {}
    // 尝试在代码块内容中找JSON对象
    const a2 = codeContent.indexOf("{"), b2 = codeContent.lastIndexOf("}");
    if (a2 >= 0 && b2 > a2) {
      try {
        return JSON.parse(codeContent.slice(a2, b2+1));
      } catch(e) {}
    }
    // 尝试修复代码块中的截断JSON
    const fixedCode = tryFixTruncatedJson(codeContent);
    if (fixedCode) {
      try {
        return JSON.parse(fixedCode);
      } catch(e) {}
    }
  }
  
  // 3. 尝试找到第一个{和最后一个}之间的内容
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a >= 0 && b > a) {
    try {
      return JSON.parse(s.slice(a, b+1));
    } catch(e) {}
  }
  
  // 4. 尝试找到第一个[和最后一个]之间的内容（数组格式）
  const c = s.indexOf("["), d = s.lastIndexOf("]");
  if (c >= 0 && d > c) {
    try {
      return JSON.parse(s.slice(c, d+1));
    } catch(e) {}
  }
  
  // 5. 尝试修复截断的JSON（针对被中断的大型JSON）
  const fixedJson = tryFixTruncatedJson(s);
  if (fixedJson) {
    try {
      return JSON.parse(fixedJson);
    } catch(e) {}
  }
  
  // 6. 记录解析失败的内容（用于调试）
  console.warn('[safeJsonParseFromText] 无法解析JSON，原始内容前500字符:', s.slice(0, 500));
  
  return null;
};

/**
 * 尝试修复被截断的JSON
 * 通过补全缺失的括号和引号来修复不完整的JSON
 * @param {string} text - 可能被截断的JSON文本
 * @returns {string|null} 修复后的JSON文本或null
 */
function tryFixTruncatedJson(text) {
  if (!text || typeof text !== 'string') return null;
  
  let s = text.trim();
  
  // 找到JSON开始位置
  const jsonStart = s.indexOf('{');
  if (jsonStart < 0) {
    const arrayStart = s.indexOf('[');
    if (arrayStart < 0) return null;
    s = s.slice(arrayStart);
  } else {
    s = s.slice(jsonStart);
  }
  
  // 如果已经是有效JSON，直接返回
  try {
    JSON.parse(s);
    return s;
  } catch(e) {}
  
  // 统计括号和引号
  let braceCount = 0;    // {}
  let bracketCount = 0;  // []
  let inString = false;
  let escaped = false;
  let lastValidPos = 0;
  
  for (let i = 0; i < s.length; i++) {
    const char = s[i];
    
    if (escaped) {
      escaped = false;
      continue;
    }
    
    if (char === '\\' && inString) {
      escaped = true;
      continue;
    }
    
    if (char === '"') {
      inString = !inString;
      continue;
    }
    
    if (inString) continue;
    
    if (char === '{') {
      braceCount++;
      lastValidPos = i;
    } else if (char === '}') {
      braceCount--;
      if (braceCount >= 0) lastValidPos = i;
    } else if (char === '[') {
      bracketCount++;
      lastValidPos = i;
    } else if (char === ']') {
      bracketCount--;
      if (bracketCount >= 0) lastValidPos = i;
    }
  }
  
  // 如果在字符串中间被截断，需要先关闭字符串
  let fixed = s;
  if (inString) {
    // 尝试在最后一个有效位置截断
    // 找到最后一个完整的属性值
    const lastQuote = s.lastIndexOf('"');
    const lastColon = s.lastIndexOf(':');
    const lastComma = s.lastIndexOf(',');
    
    // 如果最后是在写一个字符串值的中间
    if (lastQuote > lastColon && lastQuote > lastComma) {
      // 找到这个属性的开始
      const valueStart = s.lastIndexOf('"', lastQuote - 1);
      if (valueStart > lastColon) {
        // 截断到属性值开始之前
        fixed = s.slice(0, lastColon + 1) + '""';
      } else {
        // 补全引号
        fixed = s + '"';
      }
    } else {
      fixed = s + '"';
    }
  }
  
  // 移除末尾不完整的部分
  // 找到最后一个完整的结构
  fixed = fixed.replace(/,\s*$/, '');  // 移除末尾的逗号
  fixed = fixed.replace(/:\s*$/, ': null');  // 补全没有值的属性
  fixed = fixed.replace(/"[^"]*$/, '""');  // 修复不完整的字符串
  
  // 重新统计需要补全的括号
  braceCount = 0;
  bracketCount = 0;
  inString = false;
  escaped = false;
  
  for (let i = 0; i < fixed.length; i++) {
    const char = fixed[i];
    
    if (escaped) {
      escaped = false;
      continue;
    }
    
    if (char === '\\' && inString) {
      escaped = true;
      continue;
    }
    
    if (char === '"') {
      inString = !inString;
      continue;
    }
    
    if (inString) continue;
    
    if (char === '{') braceCount++;
    else if (char === '}') braceCount--;
    else if (char === '[') bracketCount++;
    else if (char === ']') bracketCount--;
  }
  
  // 补全缺失的括号
  while (bracketCount > 0) {
    fixed += ']';
    bracketCount--;
  }
  while (braceCount > 0) {
    fixed += '}';
    braceCount--;
  }
  
  // 验证修复后的JSON是否有效
  try {
    JSON.parse(fixed);
    console.log('[tryFixTruncatedJson] 成功修复截断的JSON');
    return fixed;
  } catch(e) {
    // 尝试更激进的修复：只保留完整的部分
    return tryAggressiveFix(s);
  }
}

/**
 * 激进修复：只保留能解析的部分
 * 适用于被严重截断的JSON
 */
function tryAggressiveFix(text) {
  if (!text) return null;
  
  let s = text.trim();
  const jsonStart = s.indexOf('{');
  if (jsonStart < 0) return null;
  s = s.slice(jsonStart);
  
  // 找到所有可能的截断点（完整的 } 或 ] 后面）
  const positions = [];
  let braceCount = 0;
  let bracketCount = 0;
  let inString = false;
  let escaped = false;
  
  for (let i = 0; i < s.length; i++) {
    const char = s[i];
    
    if (escaped) {
      escaped = false;
      continue;
    }
    
    if (char === '\\' && inString) {
      escaped = true;
      continue;
    }
    
    if (char === '"') {
      inString = !inString;
      continue;
    }
    
    if (inString) continue;
    
    if (char === '{') braceCount++;
    else if (char === '}') {
      braceCount--;
      if (braceCount === 0 && bracketCount === 0) {
        positions.push(i + 1);
      }
    } else if (char === '[') bracketCount++;
    else if (char === ']') {
      bracketCount--;
      if (braceCount === 0 && bracketCount === 0) {
        positions.push(i + 1);
      }
    }
  }
  
  // 从最长的有效部分开始尝试
  for (let i = positions.length - 1; i >= 0; i--) {
    const candidate = s.slice(0, positions[i]);
    try {
      JSON.parse(candidate);
      console.log('[tryAggressiveFix] 找到有效的JSON片段，长度:', candidate.length);
      return candidate;
    } catch(e) {}
  }
  
  return null;
}

// 读取文件为DataURL
function readFileAsDataUrl(file){
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ""));
    fr.onerror = reject;
    fr.readAsDataURL(file);
  });
}

// 投骰子
function rollDice(count, sides){
  count = Math.max(1, Math.min(200, parseInt(count||1,10) || 1));
  sides = Math.max(2, Math.min(100000, parseInt(sides||20,10) || 20));
  const rolls = []; let sum = 0;
  for (let i=0;i<count;i++){ 
    const r = Math.floor(Math.random()*sides)+1; 
    rolls.push(r); 
    sum += r; 
  }
  return { rolls, sum, count, sides };
}

// HTML转义
function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

// Toast通知
function showToast(message, type = 'info', duration = 3000) {
  const container = $('toastContainer');
  if (!container) return;
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  const icons = { success: '✓', error: '✗', warning: '⚠', info: 'ℹ' };
  toast.innerHTML = `<span>${icons[type] || 'ℹ'}</span><span>${message}</span>`;
  container.appendChild(toast);
  setTimeout(() => toast.remove(), duration);
}

// 使元素可拖拽
function makeDraggable(winEl, headerEl, onStop, isFixed=false){
  let dragging = false, start = null;
  headerEl.addEventListener("pointerdown", (ev) => {
    if (ev.button !== 0 || ev.target?.closest('button,[data-nodrag],input,textarea,select,a,label')) return;
    dragging = true; 
    headerEl.setPointerCapture(ev.pointerId);
    const rect = winEl.getBoundingClientRect();
    if (isFixed){
      winEl.style.transform = "none";
      winEl.style.right = "auto";
      winEl.style.bottom = "auto";
      winEl.style.left = rect.left + "px";
      winEl.style.top = rect.top + "px";
      start = { x: ev.clientX, y: ev.clientY, left: rect.left, top: rect.top };
    } else {
      const parent = winEl.offsetParent?.getBoundingClientRect() || { left:0, top:0 };
      if (winEl.classList.contains('dockRight')) {
        winEl.style.left = (rect.left - parent.left) + "px";
        winEl.style.top = (rect.top - parent.top) + "px";
        winEl.classList.remove('dockRight');
        winEl.style.right = 'auto';
        winEl.style.bottom = 'auto';
      }
      start = { x: ev.clientX, y: ev.clientY, left: rect.left - parent.left, top: rect.top - parent.top };
    }
  });
  headerEl.addEventListener("pointermove", (ev) => {
    if (!dragging || !start) return;
    const nx = start.left + (ev.clientX - start.x), ny = start.top + (ev.clientY - start.y);
    if (isFixed){
      winEl.style.left = Math.max(8, nx) + "px";
      winEl.style.top = Math.max(8, ny) + "px";
    } else {
      const maxL = winEl.offsetParent.clientWidth - winEl.offsetWidth - 8;
      const maxT = winEl.offsetParent.clientHeight - winEl.offsetHeight - 8;
      winEl.style.left = Math.max(8, Math.min(maxL, nx)) + "px";
      winEl.style.top = Math.max(8, Math.min(maxT, ny)) + "px";
    }
  });
  const stop = () => { if (!dragging) return; dragging = false; start = null; onStop && onStop(); };
  headerEl.addEventListener("pointerup", stop); 
  headerEl.addEventListener("pointercancel", stop);
}

// 显示/隐藏弹窗
function showPopup(el){ if(el) el.style.display = 'block'; }
function hidePopup(el){ if(el) el.style.display = 'none'; }

// 导出工具函数
window.AppUtils = {
  $,
  clampNum,
  ensureV1,
  slugId,
  debounce,
  safeJsonParseFromText,
  tryFixTruncatedJson,
  readFileAsDataUrl,
  rollDice,
  escapeHtml,
  showToast,
  makeDraggable,
  showPopup,
  hidePopup
};
