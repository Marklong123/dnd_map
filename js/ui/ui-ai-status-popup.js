/**
 * DND 图谱地图 - AI状态弹窗模块
 * 处理顶栏AI状态徽章的点击弹窗功能
 */

const UIAIStatusPopup = (() => {
    const { $ } = window.AppUtils;

    let isOpen = false;

    // 打开弹窗
    function open() {
        const popup = $('aiStatusPopup');
        const badge = $('aiStatusBadge');
        if (!popup || !badge) {
            console.warn('[UIAIStatusPopup] 弹窗或徽章元素不存在');
            return;
        }

        // 定位弹窗
        const rect = badge.getBoundingClientRect();
        popup.style.top = (rect.bottom + 8) + 'px';
        popup.style.right = (window.innerWidth - rect.right) + 'px';
        popup.style.left = 'auto';

        // 同步状态并显示
        syncStatus();
        popup.classList.add('show');
        isOpen = true;
    }

    // 关闭弹窗
    function close() {
        const popup = $('aiStatusPopup');
        if (popup) popup.classList.remove('show');
        isOpen = false;
    }

    // 切换弹窗
    function toggle() {
        if (isOpen) {
            close();
        } else {
            open();
        }
    }

    // 同步状态到弹窗
    function syncStatus() {
        // 同步状态指示器
        const aiStateText = $('aiStateText');
        const aiDot = $('aiDot');
        const popupStateText = $('aiPopupStateText');
        const popupIndicator = $('aiPopupIndicator');
        const popup = $('aiStatusPopup');

        if (popupStateText && aiStateText) {
            popupStateText.textContent = aiStateText.textContent;
        }

        // 同步状态样式
        if (popupIndicator && aiDot) {
            popupIndicator.className = 'ai-status-popup-indicator';
            if (aiDot.classList.contains('good')) {
                popupIndicator.classList.add('online');
                popup?.classList.remove('busy', 'error');
            } else if (aiDot.classList.contains('warn')) {
                popupIndicator.classList.add('busy');
                popup?.classList.remove('error');
                popup?.classList.add('busy');
            } else if (aiDot.classList.contains('bad')) {
                popupIndicator.classList.add('error');
                popup?.classList.remove('busy');
                popup?.classList.add('error');
            } else {
                popup?.classList.remove('busy', 'error');
            }
        }

        // 同步连接信息
        const aiEndpoint = $('aiEndpoint');
        const aiModelView = $('aiModelView');
        const aiRtt = $('aiRtt');
        const popupEndpoint = $('aiPopupEndpoint');
        const popupModel = $('aiPopupModel');
        const popupRtt = $('aiPopupRtt');

        if (popupEndpoint && aiEndpoint) {
            popupEndpoint.textContent = aiEndpoint.textContent || '—';
        }
        if (popupModel && aiModelView) {
            popupModel.textContent = aiModelView.textContent || '—';
        }
        if (popupRtt && aiRtt) {
            popupRtt.textContent = aiRtt.textContent || '—';
        }

        // 同步进度条
        const aiProgressBar = $('aiProgressBar');
        const aiProgressText = $('aiProgressText');
        const popupProgressBar = $('aiPopupProgressBar');
        const popupProgressText = $('aiPopupProgressText');

        if (popupProgressBar && aiProgressBar) {
            popupProgressBar.style.width = aiProgressBar.style.width || '0%';
        }
        if (popupProgressText && aiProgressText) {
            popupProgressText.textContent = aiProgressText.textContent || '0%';
        }

        // 同步Token统计
        const aiPromptTokens = $('aiPromptTokens');
        const aiCompletionTokens = $('aiCompletionTokens');
        const aiTotalTokens = $('aiTotalTokens');
        const popupInputTokens = $('aiPopupInputTokens');
        const popupOutputTokens = $('aiPopupOutputTokens');
        const popupTotalTokens = $('aiPopupTotalTokens');

        if (popupInputTokens && aiPromptTokens) {
            popupInputTokens.textContent = aiPromptTokens.textContent || '—';
        }
        if (popupOutputTokens && aiCompletionTokens) {
            popupOutputTokens.textContent = aiCompletionTokens.textContent || '—';
        }
        if (popupTotalTokens && aiTotalTokens) {
            popupTotalTokens.textContent = aiTotalTokens.textContent || '—';
        }

        // 同步请求次数
        const aiRequestCount = $('aiRequestCount');
        const popupRequestCount = $('aiPopupRequestCount');
        if (popupRequestCount && aiRequestCount) {
            popupRequestCount.textContent = aiRequestCount.textContent || '0次';
        }
    }

    // 打开AI配置面板
    function openAIConfigPanel() {
        close();
        const panelAI = $('panelAI');
        const tabAI = $('tabAI');

        if (!panelAI || !tabAI) {
            console.warn('[UIAIStatusPopup] AI面板元素不存在');
            return;
        }

        // 使用UIHandlers的方法关闭其他面板并打开AI面板
        if (window.UIHandlers) {
            window.UIHandlers.closeAllPanels();
            window.UIHandlers.togglePanel('panelAI', tabAI);
        } else {
            // 备用方案：手动操作
            document.querySelectorAll('.dropPanel').forEach(p => {
                if (p.id === 'nodeMini') return;
                if (!p.style.position || p.style.position !== 'fixed') p.classList.remove('show');
            });
            document.querySelectorAll('.tabBtn').forEach(t => t.classList.remove('active'));

            panelAI.classList.add('show');
            tabAI.classList.add('active');
            const tabRect = tabAI.getBoundingClientRect();
            panelAI.style.left = tabRect.left + 'px';
        }
    }

    // 绑定弹窗内的按钮事件（在弹窗元素存在后调用）
    function bindPopupButtons() {
        const { AIService } = window;

        // 关闭按钮
        const closeBtn = $('btnAiPopupClose');
        if (closeBtn) {
            closeBtn.onclick = (e) => {
                e.stopPropagation();
                close();
            };
        }

        // 测试连接按钮
        const testBtn = $('btnAiPopupTest');
        if (testBtn) {
            testBtn.onclick = (e) => {
                e.stopPropagation();
                if (AIService?.testConnection) {
                    AIService.testConnection();
                } else {
                    console.warn('[UIAIStatusPopup] AIService.testConnection 不可用');
                }
            };
        }

        // 配置按钮
        const configBtn = $('btnAiPopupConfig');
        if (configBtn) {
            configBtn.onclick = (e) => {
                e.stopPropagation();
                openAIConfigPanel();
            };
        }

        // 弹窗本身阻止事件冒泡
        const popup = $('aiStatusPopup');
        if (popup) {
            popup.addEventListener('mousedown', (e) => e.stopPropagation());
            popup.addEventListener('click', (e) => e.stopPropagation());
        }
    }

    // 初始化
    function init() {
        // 点击徽章切换弹窗
        const badge = $('aiStatusBadge');
        if (badge) {
            badge.addEventListener('click', (e) => {
                e.stopPropagation();
                e.preventDefault();
                toggle();
            });
        } else {
            console.warn('[UIAIStatusPopup] 未找到 aiStatusBadge 元素');
        }

        // 延迟绑定弹窗按钮（等待HTML加载完成）
        setTimeout(() => {
            bindPopupButtons();
        }, 100);

        // 点击顶栏以外的区域关闭弹窗（只监听顶栏外的点击）
        document.addEventListener('mousedown', (e) => {
            if (!isOpen) return;

            const popup = $('aiStatusPopup');
            const badge = $('aiStatusBadge');
            const topBar = $('topBar');

            // 如果点击在弹窗内或徽章上，不关闭
            if (popup && popup.contains(e.target)) return;
            if (badge && badge.contains(e.target)) return;

            // 如果点击在顶栏区域（非弹窗），关闭弹窗
            if (topBar && topBar.contains(e.target)) {
                close();
                return;
            }

            // 点击在画布区域时也关闭
            const mapWrap = $('mapWrap');
            if (mapWrap && mapWrap.contains(e.target)) {
                close();
            }
        });

        // 监听AI状态变化，自动同步弹窗
        const observer = new MutationObserver(() => {
            if (isOpen) syncStatus();
        });

        const aiDot = $('aiDot');
        if (aiDot) {
            observer.observe(aiDot, { attributes: true, attributeFilter: ['class'] });
        }

        // 监听更多状态变化
        const aiProgressBar = $('aiProgressBar');
        if (aiProgressBar) {
            observer.observe(aiProgressBar, { attributes: true, attributeFilter: ['style'] });
        }

        console.log('[UIAIStatusPopup] Initialized');
    }

    return {
        init,
        open,
        close,
        toggle,
        syncStatus,
        bindPopupButtons
    };
})();

window.UIAIStatusPopup = UIAIStatusPopup;
