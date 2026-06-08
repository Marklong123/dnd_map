/**
 * DND 图谱地图 - AI服务模块
 * 处理AI API调用、速率限制等功能
 */

const AIService = (() => {
  const { $, clampNum, ensureV1, showToast } = window.AppUtils;
  
  // 人性化错误信息映射表
  const ERROR_MESSAGES = {
    '429': {
      title: '请求太频繁',
      desc: 'AI服务暂时繁忙，请稍候30秒后重试。',
      action: '等待后重试',
      actionType: 'wait',
      waitTime: 30000
    },
    '401': {
      title: 'API密钥无效',
      desc: '请检查AI配置中的API密钥是否正确填写。',
      action: '前往AI配置',
      actionType: 'goto',
      target: 'panelAI'
    },
    '403': {
      title: '访问被拒绝',
      desc: 'API密钥可能已过期或没有访问权限。',
      action: '检查API账户',
      actionType: 'link'
    },
    '404': {
      title: '接口地址错误',
      desc: 'API地址可能不正确，请确认接口地址以/v1结尾。',
      action: '检查配置',
      actionType: 'goto',
      target: 'panelAI'
    },
    '500': {
      title: 'AI服务器错误',
      desc: 'AI服务器内部出现问题，请稍后重试。',
      action: '稍后重试',
      actionType: 'retry'
    },
    '502': {
      title: 'AI服务器网关错误',
      desc: 'AI服务可能正在维护，请稍后再试。',
      action: '稍后重试',
      actionType: 'retry'
    },
    '503': {
      title: 'AI服务暂时不可用',
      desc: '服务器过载或正在维护，请稍后重试。',
      action: '稍后重试',
      actionType: 'retry'
    },
    'timeout': {
      title: '响应超时',
      desc: 'AI处理时间过长。可能是内容太复杂，或网络不稳定。',
      action: '简化设定或增加超时时间',
      actionType: 'config'
    },
    'AbortError': {
      title: '请求被中止',
      desc: '请求超时或被手动取消。',
      action: '重新尝试',
      actionType: 'retry'
    },
    'Failed to fetch': {
      title: '网络连接失败',
      desc: '无法连接到AI服务器。请检查：\n• 网络是否正常\n• API地址是否正确\n• 是否需要VPN',
      action: '检查网络',
      actionType: 'check'
    },
    'NetworkError': {
      title: '网络错误',
      desc: '网络连接出现问题，请检查网络设置。',
      action: '检查网络',
      actionType: 'check'
    },
    'CORS': {
      title: '跨域请求被阻止',
      desc: 'API服务器不允许从此页面访问。可能需要使用本地代理。',
      action: '了解更多',
      actionType: 'info'
    },
    'JSON': {
      title: 'AI返回格式错误',
      desc: 'AI返回的数据格式不正确，可能需要更换模型。',
      action: '重新尝试',
      actionType: 'retry'
    },
    'default': {
      title: '发生未知错误',
      desc: '请求过程中出现问题。',
      action: '重新尝试',
      actionType: 'retry'
    }
  };

  // 解析错误并返回人性化信息
  function parseError(error) {
    const errorStr = String(error.message || error);
    
    // 检查HTTP状态码
    const httpMatch = errorStr.match(/HTTP\s*(\d{3})/i);
    if (httpMatch) {
      const code = httpMatch[1];
      if (ERROR_MESSAGES[code]) {
        return { ...ERROR_MESSAGES[code], original: errorStr };
      }
    }
    
    // 检查特定错误类型
    for (const [key, value] of Object.entries(ERROR_MESSAGES)) {
      if (key === 'default') continue;
      if (errorStr.toLowerCase().includes(key.toLowerCase())) {
        return { ...value, original: errorStr };
      }
    }
    
    // 检查abort/timeout
    if (error.name === 'AbortError' || errorStr.includes('abort')) {
      return { ...ERROR_MESSAGES['AbortError'], original: errorStr };
    }
    
    // 默认错误
    return { ...ERROR_MESSAGES['default'], original: errorStr };
  }
  
  // AI请求追踪状态
  const aiRequestStats = {
    count: 0,
    history: [],
    current: null
  };
  
  // RPM速率限制器
  const RateLimiter = (() => {
    const requestTimestamps = { main: [], node: [] };
    
    function getRpmLimit(cfgName = 'main') {
      if (cfgName === 'node') {
        return parseInt($('rpmNode')?.value || '30', 10) || 30;
      }
      return parseInt($('rpmMain')?.value || '60', 10) || 60;
    }
    
    async function waitForSlot(cfgName = 'main') {
      const rpm = getRpmLimit(cfgName);
      const timestamps = requestTimestamps[cfgName] || (requestTimestamps[cfgName] = []);
      const now = Date.now();
      const oneMinuteAgo = now - 60000;
      
      while (timestamps.length > 0 && timestamps[0] < oneMinuteAgo) {
        timestamps.shift();
      }
      
      if (timestamps.length >= rpm) {
        const waitTime = timestamps[0] + 60000 - now + 100;
        if (waitTime > 0) {
          console.log(`[RateLimiter] RPM限制(${rpm})已达到，等待 ${Math.ceil(waitTime/1000)}秒...`);
          await new Promise(resolve => setTimeout(resolve, waitTime));
          return waitForSlot(cfgName);
        }
      }
      
      timestamps.push(Date.now());
    }
    
    function getStatus(cfgName = 'main') {
      const rpm = getRpmLimit(cfgName);
      const timestamps = requestTimestamps[cfgName] || [];
      const now = Date.now();
      const oneMinuteAgo = now - 60000;
      const currentCount = timestamps.filter(t => t >= oneMinuteAgo).length;
      
      return {
        limit: rpm,
        current: currentCount,
        remaining: Math.max(0, rpm - currentCount)
      };
    }
    
    function reset(cfgName = 'main') {
      if (requestTimestamps[cfgName]) {
        requestTimestamps[cfgName] = [];
      }
    }
    
    return { waitForSlot, getStatus, reset };
  })();
  
  // 状态文本映射
  const statusTextMap = {
    "idle": "空闲",
    "busy": "正在请求AI...",
    "online": "连接成功",
    "ok": "连接正常",
    "fail": "连接失败",
    "unconfigured": "未配置"
  };
  
  const statusBadgeTextMap = {
    "idle": "AI: 空闲",
    "busy": "AI: 请求中…",
    "online": "AI: ✓ 在线",
    "ok": "AI: ✓ 正常",
    "fail": "AI: ✗ 失败",
    "unconfigured": "AI: 未配置"
  };
  
  // 设置AI状态
  function setAIStatus(text, level="neutral", extra={}) {
    const aiStateText = $('aiStateText');
    const aiDot = $('aiDot');
    const aiRtt = $('aiRtt');
    const aiErr = $('aiErr');
    const aiStatusBadge = $('aiStatusBadge');
    const aiStatusLabel = $('aiStatusLabel');
    
    if (aiStateText) aiStateText.textContent = statusTextMap[text] || text;
    if (aiDot) aiDot.className = "dot" + (level==="good" ? " good" : level==="warn" ? " warn" : level==="bad" ? " bad" : "");
    if (extra.rtt !== undefined && aiRtt) aiRtt.textContent = extra.rtt || "—";
    if (extra.err !== undefined && aiErr) aiErr.textContent = String(extra.err || "").slice(0, 260) || "—";
    
    if(aiStatusBadge){
      aiStatusBadge.className = "ai-status-badge";
      if(level === "good") aiStatusBadge.classList.add("online");
      else if(level === "warn") aiStatusBadge.classList.add("busy");
      else if(level === "bad") aiStatusBadge.classList.add("error");
      else if(text === "unconfigured") aiStatusBadge.classList.add("unconfigured");
      else aiStatusBadge.classList.add("idle");
    }
    if(aiStatusLabel){
      aiStatusLabel.textContent = statusBadgeTextMap[text] || ("AI: " + (statusTextMap[text] || text));
    }
  }
  
  // 检查AI是否已配置
  function checkAIConfigured() {
    const hasUrl = $('baseUrl')?.value?.trim();
    if(!hasUrl){
      setAIStatus("unconfigured", "neutral", { rtt: "—", err: "请先配置API地址" });
      return false;
    }
    return true;
  }
  
  // 更新AI进度
  function updateAIProgress(progress, text) {
    const aiProgressBar = $('aiProgressBar');
    const aiProgressText = $('aiProgressText');
    if (aiProgressBar) aiProgressBar.style.width = progress + '%';
    if (aiProgressText) aiProgressText.textContent = text || (progress + '%');
  }
  
  // 更新Token统计
  function updateAITokens(usage) {
    if (!usage) return;
    const aiPromptTokens = $('aiPromptTokens');
    const aiCompletionTokens = $('aiCompletionTokens');
    const aiTotalTokens = $('aiTotalTokens');
    if (aiPromptTokens) aiPromptTokens.textContent = (usage.prompt_tokens || 0).toLocaleString();
    if (aiCompletionTokens) aiCompletionTokens.textContent = (usage.completion_tokens || 0).toLocaleString();
    if (aiTotalTokens) aiTotalTokens.textContent = (usage.total_tokens || 0).toLocaleString();
  }
  
  // 记录请求历史
  function addAIRequestHistory(record) {
    aiRequestStats.count++;
    aiRequestStats.history.unshift(record);
    if (aiRequestStats.history.length > 20) aiRequestStats.history.pop();
    
    const aiRequestCount = $('aiRequestCount');
    const aiRequestHistory = $('aiRequestHistory');
    
    if (aiRequestCount) aiRequestCount.textContent = aiRequestStats.count + '次';
    
    if (aiRequestHistory) {
      const lines = aiRequestStats.history.slice(0, 10).map(r => {
        const status = r.success ? '✓' : '✗';
        const tokens = r.usage ? ` [${r.usage.total_tokens}tk]` : '';
        return `${r.time} ${status} ${r.model}${tokens} ${r.rtt}`;
      });
      aiRequestHistory.innerHTML = lines.map(l => `<div style="color:${l.includes('✗') ? '#dc3545' : '#3d2914'};margin:2px 0;">${l}</div>`).join('');
    }
  }
  
  // 显示AI错误（支持人性化错误）
  function showAiError(error) {
    const aiErrorFloat = $('aiErrorFloat');
    const aiErrorBody = $('aiErrorBody');
    const aiErrorTime = $('aiErrorTime');
    if(!aiErrorFloat) return;
    
    // 解析错误获取人性化信息
    const parsed = typeof error === 'object' && error.title
      ? error
      : parseError(error);
    
    aiErrorFloat.classList.add('show');
    
    // 构建友好的错误显示
    if(aiErrorBody) {
      aiErrorBody.innerHTML = `
        <div class="error-title">${parsed.title}</div>
        <div class="error-desc">${parsed.desc.replace(/\n/g, '<br>')}</div>
        ${parsed.original ? `<details class="error-details"><summary>技术详情</summary><code>${parsed.original}</code></details>` : ''}
        <div class="error-action">
          <button class="error-action-btn" data-action="${parsed.actionType}" data-target="${parsed.target || ''}" data-wait="${parsed.waitTime || 0}">
            ${parsed.action}
          </button>
        </div>
      `;
      
      // 绑定操作按钮事件
      const actionBtn = aiErrorBody.querySelector('.error-action-btn');
      if (actionBtn) {
        actionBtn.onclick = () => handleErrorAction(parsed);
      }
    }
    if(aiErrorTime) aiErrorTime.textContent = '时间: ' + new Date().toLocaleString();
  }
  
  // 处理错误操作按钮
  function handleErrorAction(parsed) {
    switch(parsed.actionType) {
      case 'goto':
        // 跳转到指定面板
        if (parsed.target) {
          const panel = $(parsed.target);
          if (panel) {
            panel.classList.add('show');
            hideAiError();
          }
        }
        break;
      case 'wait':
        // 显示等待倒计时
        const waitTime = parsed.waitTime || 30000;
        showToast(`请等待 ${Math.ceil(waitTime/1000)} 秒后重试`, 'info');
        hideAiError();
        break;
      case 'retry':
        // 隐藏错误，用户可以重试
        hideAiError();
        showToast('请重新尝试操作', 'info');
        break;
      case 'config':
        // 打开AI配置面板
        const panelAI = $('panelAI');
        if (panelAI) {
          panelAI.classList.add('show');
          hideAiError();
        }
        break;
      default:
        hideAiError();
    }
  }
  
  // 隐藏AI错误
  function hideAiError() {
    const aiErrorFloat = $('aiErrorFloat');
    if(aiErrorFloat) aiErrorFloat.classList.remove('show');
  }
  
  // 获取聊天API URL
  function chatUrlFor(cfgName) {
    const baseUrlNode = $('baseUrlNode');
    const baseUrl = $('baseUrl');
    const baseStr = (cfgName === "node") ? (baseUrlNode?.value?.trim() || baseUrl?.value?.trim()) : baseUrl?.value?.trim();
    const base = ensureV1(baseStr);
    return base ? base + "/chat/completions" : "";
  }
  
  // 调用Chat Completions API
  async function callChatCompletions(messages, cfgName="main") {
    await RateLimiter.waitForSlot(cfgName);
    
    const url = chatUrlFor(cfgName); 
    if (!url) throw new Error("Base URL 为空");
    
    const controller = new AbortController();
    const timeoutSecNode = $('timeoutSecNode');
    const timeoutSec = $('timeoutSec');
    const timeoutInput = (cfgName==="node") ? (timeoutSecNode?.value?.trim() || timeoutSec?.value?.trim()) : timeoutSec?.value?.trim();
    const timeout = clampNum(timeoutInput, 60) * 1000;
    const timer = setTimeout(() => controller.abort(), timeout);
    
    const modelNode = $('modelNode');
    const model = $('model');
    const modelName = ((cfgName==="node") ? (modelNode?.value?.trim() || model?.value?.trim()) : model?.value?.trim()) || "gpt-4o-mini";
    
    const tempNode = $('tempNode');
    const temp = $('temp');
    const maxTokens = $('maxTokens');
    
    const body = { 
      model: modelName, 
      messages, 
      temperature: clampNum((cfgName==="node") ? (tempNode?.value?.trim() || temp?.value?.trim()) : temp?.value?.trim(), 0.7), 
      max_tokens: clampNum(maxTokens?.value, 1200) 
    };
    
    const headers = { "Content-Type":"application/json" };
    const apiKeyNode = $('apiKeyNode');
    const apiKey = $('apiKey');
    const key = ((cfgName==="node") ? (apiKeyNode?.value || apiKey?.value) : apiKey?.value || "").trim();
    if (key) headers["Authorization"] = "Bearer " + key;
    
    const requestTime = new Date().toLocaleTimeString();
    const aiRequestTime = $('aiRequestTime');
    const aiCompleteTime = $('aiCompleteTime');
    if (aiRequestTime) aiRequestTime.textContent = requestTime;
    if (aiCompleteTime) aiCompleteTime.textContent = '处理中...';
    updateAIProgress(10, '发送请求...');
    
    const t0 = performance.now(); 
    setAIStatus("busy", "warn", { rtt:"—", err:"" }); 
    hideAiError();
    
    let progressInterval = setInterval(() => {
      const elapsed = performance.now() - t0;
      const estimatedTotal = timeout * 0.8;
      const progress = Math.min(90, 10 + (elapsed / estimatedTotal) * 80);
      updateAIProgress(Math.round(progress), '等待响应...');
    }, 500);
    
    try {
      const res = await fetch(url, { method:"POST", headers, body: JSON.stringify(body), signal: controller.signal });
      clearInterval(progressInterval);
      updateAIProgress(95, '解析响应...');
      
      const rtt = Math.round(performance.now() - t0) + "ms";
      if (!res.ok) {
        const tx = await res.text().catch(()=> "");
        throw new Error(`HTTP ${res.status} ${tx.slice(0, 400)}`);
      }
      
      const json = await res.json();
      const completeTime = new Date().toLocaleTimeString();
      if (aiCompleteTime) aiCompleteTime.textContent = completeTime;
      updateAIProgress(100, '完成');
      
      if (json.usage) {
        updateAITokens(json.usage);
      }
      
      addAIRequestHistory({
        time: requestTime,
        model: modelName,
        rtt: rtt,
        usage: json.usage || null,
        success: true
      });
      
      setAIStatus("online", "good", { rtt, err:"" });
      return json;
    } catch(e) {
      clearInterval(progressInterval);
      const rtt = Math.round(performance.now() - t0) + "ms";
      const completeTime = new Date().toLocaleTimeString();
      if (aiCompleteTime) aiCompleteTime.textContent = completeTime + ' (失败)';
      updateAIProgress(0, '失败');
      
      // 使用人性化错误解析
      const parsed = parseError(e);
      
      addAIRequestHistory({
        time: requestTime,
        model: modelName,
        rtt: rtt,
        usage: null,
        success: false,
        error: parsed.title
      });
      
      setAIStatus("fail", "bad", { rtt, err: parsed.title });
      showAiError(parsed);
      throw e;
    } finally {
      clearTimeout(timer);
    }
  }
  
  // 测试连接
  async function testConnection() { 
    try { 
      const resp = await callChatCompletions([
        { role:"system", content:"You are a helpful assistant." }, 
        { role:"user", content:"Reply with OK." }
      ]); 
      setAIStatus(resp?.choices?.[0]?.message?.content ? "ok" : "ok", "good", {}); 
      showToast("主API连接成功", "success"); 
    } catch(e) { 
      showToast("连接失败：" + String(e.message || e), "error"); 
    } 
  }
  
  // 测试子API连接
  async function testNodeConnection() { 
    try { 
      const resp = await callChatCompletions([
        { role:"system", content:"You are a helpful assistant." }, 
        { role:"user", content:"Reply with OK." }
      ], "node"); 
      showToast("子节点API连接成功", "success"); 
    } catch(e) { 
      showToast("子节点API连接失败：" + String(e.message || e), "error"); 
    } 
  }
  
  // 获取模型列表
  async function fetchModels(isNode = false) {
    const baseUrlNode = $('baseUrlNode');
    const baseUrl = $('baseUrl');
    const baseUrlStr = isNode ? (baseUrlNode?.value?.trim() || baseUrl?.value?.trim()) : baseUrl?.value?.trim();
    const base = ensureV1(baseUrlStr);
    
    if (!base) { 
      showToast("请先填写API地址", "warning"); 
      return []; 
    }
    
    try {
      const headers = { "Content-Type": "application/json" };
      const apiKeyNode = $('apiKeyNode');
      const apiKey = $('apiKey');
      const key = (isNode ? (apiKeyNode?.value || apiKey?.value) : apiKey?.value || "").trim();
      if (key) headers["Authorization"] = "Bearer " + key;
      
      const res = await fetch(base + "/models", { headers });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const models = data.data || data.models || [];
      
      if (!models.length) { 
        showToast("未获取到模型列表", "warning"); 
        return []; 
      }
      
      showToast(`获取到 ${models.length} 个模型`, "success");
      return models;
    } catch(e) {
      showToast("获取模型列表失败: " + e.message, "error");
      return [];
    }
  }
  
  return {
    RateLimiter,
    setAIStatus,
    checkAIConfigured,
    updateAIProgress,
    updateAITokens,
    showAiError,
    hideAiError,
    parseError,
    callChatCompletions,
    testConnection,
    testNodeConnection,
    fetchModels,
    get requestStats() { return aiRequestStats; }
  };
})();

window.AIService = AIService;
