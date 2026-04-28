/**
 * DND 图谱地图 - 站位图模块
 * 处理战斗站位图的token管理和渲染
 */

const Encounter = (() => {
  const { $, clampNum, readFileAsDataUrl, showToast } = window.AppUtils;
  
  // 站位图数据
  const encounter = { 
    bgDataUrl: "", 
    tokens: [], 
    selectedTokenId: null 
  };
  
  // Token拖拽状态
  let tokenDragState = null;
  
  // 渲染站位图
  function render() {
    const encBg = $('encBg');
    const encCanvasWrap = $('encCanvasWrap');
    const encOverlay = $('encOverlay');
    const encMeta = $('encMeta');
    
    if (encBg) {
      encBg.src = encounter.bgDataUrl || "";
      // 有背景时显示背景图元素
      encBg.style.display = encounter.bgDataUrl ? "block" : "none";
    }
    
    // 同时设置CSS变量作为备选背景
    if (encCanvasWrap && encounter.bgDataUrl) {
      encCanvasWrap.style.setProperty('--encBgImage', `url(${encounter.bgDataUrl})`);
    } else if (encCanvasWrap) {
      encCanvasWrap.style.setProperty('--encBgImage', 'none');
    }
    
    if (encOverlay) encOverlay.innerHTML = "";
    if (encMeta) encMeta.textContent = `${encounter.tokens.length} tokens`;
    
    if (!encOverlay) return;
    
    for (const t of encounter.tokens) {
      t.x = clampNum(t.x, 10);
      t.y = clampNum(t.y, 10);
      t.size = clampNum(t.size, 42);
      
      const div = document.createElement("div");
      div.className = "token";
      div.style.cssText = `left:${t.x}px;top:${t.y}px;width:${t.size}px;height:${t.size}px;`;
      div.dataset.id = t.id;
      
      const img = document.createElement("img");
      img.src = t.img;
      img.alt = t.name || "token";
      // 禁止图片的默认拖拽行为
      img.draggable = false;
      img.ondragstart = () => false;
      div.appendChild(img);
      
      const cap = document.createElement("div");
      cap.className = "cap";
      cap.textContent = t.name || "token";
      div.appendChild(cap);
      
      encOverlay.appendChild(div);
    }
  }
  
  // 设置Token事件委托
  function setupTokenEventDelegation() {
    const overlay = $('encOverlay');
    if (!overlay) return;
    
    overlay.addEventListener("pointerdown", (ev) => {
      const tokenEl = ev.target.closest('.token');
      if (!tokenEl || ev.button !== 0) return;
      
      // 阻止默认的拖拽行为（如图片拖拽）
      ev.preventDefault();
      
      const tid = tokenEl.dataset.id;
      const t = encounter.tokens.find(x => x.id === tid);
      if (!t) return;
      
      encounter.selectedTokenId = tid;
      ev.stopPropagation();
      tokenDragState = { el: tokenEl, token: t, mx: ev.clientX, my: ev.clientY, x: t.x, y: t.y };
      tokenEl.setPointerCapture(ev.pointerId);
    });
    
    overlay.addEventListener("pointermove", (ev) => {
      if (!tokenDragState) return;
      const { el, token, mx, my, x, y } = tokenDragState;
      token.x = Math.round(x + ev.clientX - mx);
      token.y = Math.round(y + ev.clientY - my);
      el.style.left = token.x + "px";
      el.style.top = token.y + "px";
    });
    
    const stopDrag = () => {
      if (!tokenDragState) return;
      tokenDragState = null;
      if (window.AppState && window.AppState.saveAll) {
        window.AppState.saveAll();
      }
    };
    
    overlay.addEventListener("pointerup", stopDrag);
    overlay.addEventListener("pointercancel", stopDrag);
    
    overlay.addEventListener("dblclick", (ev) => {
      const tokenEl = ev.target.closest('.token');
      if (!tokenEl) return;
      
      const tid = tokenEl.dataset.id;
      encounter.tokens = encounter.tokens.filter(x => x.id !== tid);
      if (encounter.selectedTokenId === tid) encounter.selectedTokenId = null;
      render();
      
      if (window.AppState && window.AppState.saveAll) {
        window.AppState.saveAll();
      }
    });
  }
  
  // 绑定滚轮缩放
  function bindWheelZoom() {
    const encCanvasWrap = $("encCanvasWrap");
    if (!encCanvasWrap) return;
    
    encCanvasWrap.addEventListener("wheel", (ev) => {
      if (!encounter.selectedTokenId) return;
      ev.preventDefault();
      
      const t = encounter.tokens.find(x => x.id === encounter.selectedTokenId);
      if (!t) return;
      
      t.size = Math.max(18, Math.min(120, (t.size || 42) + (-Math.sign(ev.deltaY) * 4)));
      render();
      
      if (window.AppState && window.AppState.saveAll) {
        window.AppState.saveAll();
      }
    }, { passive:false });
  }
  
  // 加载背景图
  async function loadBackground(file) {
    if (!file) return;
    encounter.bgDataUrl = await readFileAsDataUrl(file);
    
    // 确保背景图元素显示
    const encBg = $('encBg');
    if (encBg) {
      encBg.style.display = "block";
    }
    
    render();
    if (window.AppState && window.AppState.saveAll) {
      window.AppState.saveAll();
    }
  }
  
  // 清除背景图
  function clearBackground() {
    encounter.bgDataUrl = "";
    
    const encBg = $('encBg');
    if (encBg) {
      encBg.style.display = "none";
      encBg.src = "";
    }
    
    const encCanvasWrap = $('encCanvasWrap');
    if (encCanvasWrap) {
      encCanvasWrap.style.setProperty('--encBgImage', 'none');
    }
    
    render();
    if (window.AppState && window.AppState.saveAll) {
      window.AppState.saveAll();
    }
    
    showToast("背景已清除", "success");
  }
  
  // 添加Token
  async function addToken(file) {
    if (!file) return;
    
    const img = await readFileAsDataUrl(file);
    const name = prompt("图标名称（可空）：", file.name.replace(/\..+$/,"")) || "token";
    const tid = "t_" + Math.random().toString(16).slice(2,8);
    
    encounter.tokens.push({ 
      id: tid, 
      name, 
      img, 
      x: 12 + encounter.tokens.length * 8, 
      y: 12 + encounter.tokens.length * 8, 
      size: 42 
    });
    
    encounter.selectedTokenId = tid;
    render();
    
    if (window.AppState && window.AppState.saveAll) {
      window.AppState.saveAll();
    }
  }
  
  // 清空所有Token
  function clearTokens() {
    if (!confirm("清空所有图标？")) return;
    encounter.tokens = [];
    encounter.selectedTokenId = null;
    render();
    
    if (window.AppState && window.AppState.saveAll) {
      window.AppState.saveAll();
    }
  }
  
  // 初始化
  function init() {
    setupTokenEventDelegation();
    bindWheelZoom();
  }
  
  // 从保存的数据恢复
  function restore(data) {
    if (data) {
      encounter.bgDataUrl = data.bgDataUrl || "";
      encounter.tokens = data.tokens || [];
      encounter.selectedTokenId = null;
    }
  }
  
  return {
    init,
    render,
    restore,
    loadBackground,
    clearBackground,
    addToken,
    clearTokens,
    get data() { return encounter; }
  };
})();

window.Encounter = Encounter;