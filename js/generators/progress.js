/**
 * DND 图谱地图 - 生成进度控制模块
 * 管理生成过程的进度弹窗显示
 */

const GenProgress = (() => {
  const { $ } = window.AppUtils;

  // 生成进度弹窗控制
  const state = {
    modal: null,
    backdrop: null,
    bar: null,
    subBar: null,
    title: null,
    stage: null,
    subStage: null,
    stepIndicator: null,
    percent: null,
    time: null,
    eta: null,
    message: null,
    icon: null,
    closeBtn: null,
    cancelBtn: null,
    detailsSection: null,
    completedEl: null,
    failedEl: null,
    remainingEl: null,
    startTime: 0,
    timer: null,
    cancelled: false,
    onCancel: null,

    // 批次统计
    stats: {
      total: 0,
      completed: 0,
      failed: 0,
      currentItem: ''
    }
  };

  /**
   * 初始化进度弹窗元素引用
   */
  function init() {
    state.modal = $('genProgressModal');
    state.backdrop = $('genProgressBackdrop');
    state.bar = $('genProgressBar');
    state.subBar = $('genProgressSubBar');
    state.title = $('genProgressTitle');
    state.stage = $('genProgressStage');
    state.subStage = $('genProgressSubStage');
    state.percent = $('genProgressPercent');
    state.time = $('genProgressTime');
    state.eta = $('genProgressEta');
    state.message = $('genProgressMessage');
    state.icon = $('genProgressIcon');
    state.stepIndicator = $('genStepIndicator');
    state.closeBtn = $('genProgressClose');
    state.cancelBtn = $('genProgressCancel');
    state.detailsSection = $('genProgressDetails');
    state.completedEl = $('genProgressCompleted');
    state.failedEl = $('genProgressFailed');
    state.remainingEl = $('genProgressRemaining');

    state.closeBtn?.addEventListener('click', () => hide());
    state.cancelBtn?.addEventListener('click', () => cancel());
  }

  /**
   * 显示进度弹窗
   * @param {string} title - 标题
   * @param {Object} options - 配置选项
   * @param {number} options.total - 总任务数
   * @param {boolean} options.cancellable - 是否可取消
   * @param {Function} options.onCancel - 取消回调
   */
  function show(title = '正在生成...', options = {}) {
    if (!state.modal) return;

    state.startTime = Date.now();
    state.cancelled = false;
    state.onCancel = options.onCancel || null;

    // 重置统计
    state.stats = {
      total: options.total || 0,
      completed: 0,
      failed: 0,
      currentItem: ''
    };

    state.modal.classList.add('show');
    state.backdrop.classList.add('show');
    state.title.textContent = title;
    state.stage.textContent = '准备中...';

    if (state.subStage) {
      state.subStage.textContent = '';
      state.subStage.style.display = 'none';
    }

    state.bar.style.width = '0%';
    state.bar.className = 'gen-progress-bar';

    if (state.subBar) {
      state.subBar.style.width = '0%';
      const subBarWrap = $('genProgressSubBarWrap');
      if (subBarWrap) subBarWrap.style.display = 'none';
    }

    state.percent.textContent = '0%';
    state.time.textContent = '已用时: 0s';

    if (state.eta) state.eta.style.display = 'none';

    state.message.style.display = 'none';
    state.message.textContent = '';
    state.icon.className = 'gen-progress-icon';
    state.closeBtn.classList.remove('show');

    // 重置步骤指示器
    if (state.stepIndicator) {
      state.stepIndicator.style.display = 'none';
      const stepItems = state.stepIndicator.querySelectorAll('.step-item');
      stepItems.forEach(item => item.classList.remove('active', 'completed'));
    }

    // 显示取消按钮（如果可取消）
    if (state.cancelBtn) {
      state.cancelBtn.style.display = options.cancellable ? 'inline-block' : 'none';
      state.cancelBtn.disabled = false;
      state.cancelBtn.textContent = '取消生成';
    }

    // 显示详情区域（如果是批量操作）
    if (state.detailsSection) {
      state.detailsSection.style.display = options.total > 0 ? 'block' : 'none';
      updateDetailsDisplay();
    }

    // 启动计时器
    state.timer = setInterval(() => {
      const elapsed = Math.floor((Date.now() - state.startTime) / 1000);
      const minutes = Math.floor(elapsed / 60);
      const seconds = elapsed % 60;
      state.time.textContent = minutes > 0
        ? `已用时: ${minutes}分${seconds}秒`
        : `已用时: ${seconds}秒`;

      // 预估剩余时间
      if (state.stats.completed > 0 && state.stats.total > 0) {
        const avgTime = elapsed / state.stats.completed;
        const remaining = Math.ceil(avgTime * (state.stats.total - state.stats.completed));
        const remMin = Math.floor(remaining / 60);
        const remSec = remaining % 60;
        const remText = remMin > 0 ? `约${remMin}分${remSec}秒` : `约${remSec}秒`;

        if (state.eta) {
          state.eta.textContent = `预计剩余: ${remText}`;
          state.eta.style.display = 'inline';
        }
      }
    }, 1000);
  }

  /**
   * 更新主进度
   * @param {number} progress - 进度百分比 (0-100)
   * @param {string} stage - 阶段描述
   * @param {number} subProgress - 子进度百分比
   */
  function update(progress, stage, subProgress) {
    if (!state.modal) return;

    const p = Math.min(100, Math.max(0, Math.round(progress)));
    state.bar.style.width = p + '%';
    state.percent.textContent = p + '%';

    if (stage) state.stage.textContent = stage;

    // 子进度条
    if (state.subBar && subProgress !== undefined) {
      const subBarWrap = $('genProgressSubBarWrap');
      if (subBarWrap) subBarWrap.style.display = 'block';
      state.subBar.style.width = Math.min(100, Math.max(0, Math.round(subProgress))) + '%';
    }
  }

  /**
   * 更新批次进度（用于批量操作）
   * @param {number} completed - 已完成数量
   * @param {number} failed - 失败数量
   * @param {string} currentItem - 当前处理项名称
   */
  function updateBatch(completed, failed, currentItem) {
    state.stats.completed = completed;
    state.stats.failed = failed;
    state.stats.currentItem = currentItem || '';

    if (state.stats.total > 0) {
      const progress = Math.round((completed / state.stats.total) * 100);
      update(progress, `处理中: ${currentItem || '...'}`);
      updateDetailsDisplay();
    }
  }

  /**
   * 更新详情显示
   */
  function updateDetailsDisplay() {
    if (!state.detailsSection) return;

    const { total, completed, failed } = state.stats;
    if (total === 0) return;

    const remaining = total - completed;

    if (state.completedEl) state.completedEl.textContent = completed - failed;
    if (state.failedEl) state.failedEl.textContent = failed;
    if (state.remainingEl) state.remainingEl.textContent = remaining;
  }

  /**
   * 设置子阶段描述
   * @param {string} text - 描述文本
   */
  function setSubStage(text) {
    if (state.subStage) {
      state.subStage.textContent = text;
      state.subStage.style.display = text ? 'block' : 'none';
    }
  }

  /**
   * 取消操作
   */
  function cancel() {
    if (state.cancelled) return;
    state.cancelled = true;

    if (state.cancelBtn) {
      state.cancelBtn.disabled = true;
      state.cancelBtn.textContent = '正在取消...';
    }

    state.stage.textContent = '正在取消操作...';

    if (state.onCancel) {
      state.onCancel();
    }
  }

  /**
   * 检查是否已取消
   * @returns {boolean}
   */
  function isCancelled() {
    return state.cancelled;
  }

  /**
   * 显示成功状态
   * @param {string} msg - 成功消息
   */
  function success(msg) {
    if (!state.modal) return;

    state.bar.style.width = '100%';
    state.bar.classList.add('complete');
    state.percent.textContent = '100%';
    state.stage.textContent = '生成完成！';
    state.title.textContent = '✓ 生成成功';
    state.icon.className = 'gen-progress-icon success';

    // 构建成功消息
    let finalMsg = msg || '';
    if (state.stats.total > 0) {
      const { completed, failed } = state.stats;
      finalMsg = `处理完成：成功 ${completed - failed} 项` +
        (failed > 0 ? `，失败 ${failed} 项` : '') +
        (msg ? `\n${msg}` : '');
    }

    if (finalMsg) {
      state.message.textContent = finalMsg;
      state.message.style.display = 'block';
    }

    if (state.cancelBtn) state.cancelBtn.style.display = 'none';
    state.closeBtn.classList.add('show');
    clearInterval(state.timer);

    // 弹出 toast 通知
    const toastMsg = state.stats.total > 0
      ? `生成完成：成功 ${state.stats.completed - state.stats.failed} 项`
      : '生成完成！';
    window.AppUtils?.showToast?.(toastMsg, 'success', 4000);

    // 延长显示时间，让用户有足够时间查看结果
    setTimeout(() => hide(), 5000);
  }

  /**
   * 显示错误状态
   * @param {string} msg - 错误消息
   */
  function error(msg) {
    if (!state.modal) return;

    state.bar.classList.add('error');
    state.stage.textContent = state.cancelled ? '操作已取消' : '生成失败';
    state.title.textContent = state.cancelled ? '⚠ 已取消' : '✗ 发生错误';
    state.icon.className = 'gen-progress-icon error';

    // 构建错误消息
    let finalMsg = msg || '';
    if (state.stats.total > 0 && state.stats.completed > 0) {
      const { completed, failed } = state.stats;
      finalMsg = `已完成 ${completed}/${state.stats.total} 项` +
        (failed > 0 ? `（${failed} 项失败）` : '') +
        `\n${msg || ''}`;
    }

    if (finalMsg) {
      state.message.textContent = finalMsg;
      state.message.style.display = 'block';
    }

    if (state.cancelBtn) state.cancelBtn.style.display = 'none';
    state.closeBtn.classList.add('show');
    clearInterval(state.timer);

    // 弹出 toast 通知
    const toastType = state.cancelled ? 'warning' : 'error';
    const toastMsg = state.cancelled ? '操作已取消' : '生成失败，请检查详情';
    window.AppUtils?.showToast?.(toastMsg, toastType, 5000);
  }

  /**
   * 隐藏进度弹窗
   */
  function hide() {
    if (!state.modal) return;

    state.modal.classList.remove('show');
    state.backdrop.classList.remove('show');
    state.cancelled = false;
    state.onCancel = null;
    clearInterval(state.timer);

    // 隐藏步骤指示器
    if (state.stepIndicator) {
      state.stepIndicator.style.display = 'none';
    }
  }

  /**
   * 更新步骤指示器
   * @param {number} currentStep - 当前步骤
   * @param {Array} completedSteps - 已完成步骤数组
   */
  function updateStepIndicator(currentStep, completedSteps = []) {
    const indicator = state.stepIndicator || $('genStepIndicator');
    if (!indicator) return;

    // 显示步骤指示器
    indicator.style.display = 'flex';

    const stepItems = indicator.querySelectorAll('.step-item');
    stepItems.forEach(item => {
      const step = parseInt(item.dataset.step, 10);
      item.classList.remove('active', 'completed');

      if (completedSteps.includes(step)) {
        item.classList.add('completed');
      } else if (step === currentStep) {
        item.classList.add('active');
      }
    });
  }

  return {
    init,
    show,
    update,
    updateBatch,
    setSubStage,
    cancel,
    isCancelled,
    success,
    error,
    hide,
    updateStepIndicator
  };
})();

window.GenProgress = GenProgress;