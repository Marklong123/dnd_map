/**
 * DND 图谱地图 - 生成依赖检查与关联验证模块
 * 检查生成前置条件，验证和同步数据关联
 */

const GenDependency = (() => {
  const { $ } = window.AppUtils;
  
  /**
   * 生成依赖关系定义
   * 每个生成目标需要哪些前置条件
   */
  const GENERATION_DEPENDENCIES = {
    questlines: {
      requires: [],
      label: '任务线框架',
      icon: '📜'
    },
    mapNodes: {
      requires: ['questlines'],
      label: '地图节点',
      icon: '🗺️'
    },
    npcs: {
      requires: ['mapNodes'],
      label: 'NPC角色',
      icon: '👥'
    },
    detailedQuestChains: {
      requires: ['mapNodes'],  // NPC是推荐但非必须
      recommends: ['npcs'],
      label: '详细任务链',
      icon: '📋'
    },
    battleMaps: {
      requires: ['mapNodes'],
      recommends: ['npcs', 'detailedQuestChains'],
      label: '战斗地图',
      icon: '⚔️'
    }
  };
  
  /**
   * 检查生成前置条件
   * @param {string} target - 生成目标
   * @returns {{ canProceed: boolean, missing: Array, warnings: Array }}
   */
  function checkGenerationDependencies(target) {
    const { MapData } = window;
    const dep = GENERATION_DEPENDENCIES[target];
    if (!dep) return { canProceed: true, missing: [], warnings: [] };
    
    const missing = [];
    const warnings = [];
    
    // 检查必须依赖
    for (const req of (dep.requires || [])) {
      switch (req) {
        case 'questlines':
          if (!MapData.currentQuestlines?.mainQuest && !MapData.mapData?.questlines?.mainQuest) {
            missing.push({ key: 'questlines', label: '任务线框架', icon: '📜' });
          }
          break;
        case 'mapNodes':
          if (!MapData.mapData?.nodes?.length) {
            missing.push({ key: 'mapNodes', label: '地图节点', icon: '🗺️' });
          }
          break;
        case 'npcs':
          if (!MapData.mapData?.npcs?.length) {
            missing.push({ key: 'npcs', label: 'NPC角色', icon: '👥' });
          }
          break;
        case 'detailedQuestChains':
          if (!MapData.mapData?.detailedQuestChains?.length) {
            missing.push({ key: 'detailedQuestChains', label: '详细任务链', icon: '📋' });
          }
          break;
      }
    }
    
    // 检查推荐依赖
    for (const rec of (dep.recommends || [])) {
      switch (rec) {
        case 'npcs':
          if (!MapData.mapData?.npcs?.length) {
            warnings.push({
              key: 'npcs',
              label: 'NPC角色',
              icon: '👥',
              message: '建议先生成NPC，以便任务链可以引用有效的NPC作为任务发布者'
            });
          }
          break;
        case 'detailedQuestChains':
          if (!MapData.mapData?.detailedQuestChains?.length) {
            warnings.push({
              key: 'detailedQuestChains',
              label: '详细任务链',
              icon: '📋',
              message: '建议先生成详细任务链，以便战斗地图可以包含任务相关的实体'
            });
          }
          break;
      }
    }
    
    return {
      canProceed: missing.length === 0,
      missing,
      warnings
    };
  }
  
  /**
   * 显示依赖检查结果弹窗
   * @param {string} target - 生成目标
   * @param {{ missing: Array, warnings: Array }} checkResult - 检查结果
   * @returns {Promise<boolean>} - 用户是否选择继续
   */
  async function showDependencyCheckDialog(target, checkResult) {
    const dep = GENERATION_DEPENDENCIES[target];
    
    return new Promise((resolve) => {
      // 创建弹窗
      let dialog = $('dependencyCheckDialog');
      if (!dialog) {
        dialog = document.createElement('div');
        dialog.id = 'dependencyCheckDialog';
        dialog.className = 'dependency-check-dialog';
        document.body.appendChild(dialog);
      }
      
      let html = `
        <div class="dialog-backdrop"></div>
        <div class="dialog-content">
          <div class="dialog-header">
            <span class="dialog-icon">${dep?.icon || '⚠️'}</span>
            <span class="dialog-title">生成 ${dep?.label || target}</span>
          </div>
          <div class="dialog-body">
      `;
      
      // 显示缺失的必须依赖
      if (checkResult.missing.length > 0) {
        html += `
          <div class="dependency-section error">
            <div class="section-title">❌ 缺少必要前置条件</div>
            <div class="section-content">
              ${checkResult.missing.map(m => `
                <div class="dependency-item missing">
                  <span class="dep-icon">${m.icon}</span>
                  <span class="dep-label">${m.label}</span>
                  <span class="dep-status">未生成</span>
                </div>
              `).join('')}
            </div>
            <div class="section-tip">请先生成以上内容，再执行此操作</div>
          </div>
        `;
      }
      
      // 显示推荐依赖警告
      if (checkResult.warnings.length > 0) {
        html += `
          <div class="dependency-section warning">
            <div class="section-title">⚠️ 推荐的前置条件</div>
            <div class="section-content">
              ${checkResult.warnings.map(w => `
                <div class="dependency-item warning">
                  <span class="dep-icon">${w.icon}</span>
                  <span class="dep-label">${w.label}</span>
                  <span class="dep-status">未生成</span>
                </div>
                <div class="dep-message">${w.message}</div>
              `).join('')}
            </div>
          </div>
        `;
      }
      
      html += `
          </div>
          <div class="dialog-footer">
      `;
      
      if (checkResult.missing.length > 0) {
        // 有必须依赖缺失，只能关闭
        html += `<button class="btn-dialog-close">知道了</button>`;
      } else {
        // 只有警告，可以选择继续或返回
        html += `
          <button class="btn-dialog-cancel">返回</button>
          <button class="btn-dialog-continue">继续生成</button>
        `;
      }
      
      html += `
          </div>
        </div>
      `;
      
      dialog.innerHTML = html;
      dialog.classList.add('show');
      
      // 绑定事件
      const backdrop = dialog.querySelector('.dialog-backdrop');
      const closeBtn = dialog.querySelector('.btn-dialog-close');
      const cancelBtn = dialog.querySelector('.btn-dialog-cancel');
      const continueBtn = dialog.querySelector('.btn-dialog-continue');
      
      const close = (result) => {
        dialog.classList.remove('show');
        resolve(result);
      };
      
      backdrop?.addEventListener('click', () => close(false));
      closeBtn?.addEventListener('click', () => close(false));
      cancelBtn?.addEventListener('click', () => close(false));
      continueBtn?.addEventListener('click', () => close(true));
    });
  }
  
  // ========== 关联验证系统 ==========
  
  /**
   * 验证所有数据关联的有效性
   * @returns {{ valid: boolean, errors: Array, warnings: Array, stats: Object }}
   */
  function validateAssociations() {
    const { MapData } = window;
    const nodes = MapData.mapData?.nodes || [];
    const npcs = MapData.mapData?.npcs || [];
    const chains = MapData.mapData?.detailedQuestChains || [];
    const questlines = MapData.currentQuestlines || MapData.mapData?.questlines;
    
    const nodeIdSet = new Set(nodes.map(n => n.id));
    const nodeNameSet = new Map(nodes.map(n => [n.name?.toLowerCase(), n.id]));
    const npcIdSet = new Set(npcs.map(n => n.id));
    const npcNameSet = new Map(npcs.map(n => [n.name?.toLowerCase(), n.id]));
    
    const report = {
      valid: true,
      errors: [],
      warnings: [],
      stats: {
        totalNodes: nodes.length,
        totalNPCs: npcs.length,
        totalQuestChains: chains.length,
        nodesWithNPCs: 0,
        nodesWithQuests: 0,
        orphanNPCs: 0,
        unlinkedNodes: 0,
        invalidNPCRefs: 0,
        invalidNodeRefs: 0
      }
    };
    
    // 1. 检查NPC的location是否有效
    for (const npc of npcs) {
      const locationValid = nodeIdSet.has(npc.location) ||
                           nodeNameSet.has(npc.location?.toLowerCase());
      if (!locationValid) {
        report.errors.push({
          type: 'INVALID_NPC_LOCATION',
          severity: 'error',
          npcId: npc.id,
          npcName: npc.name,
          invalidLocation: npc.location,
          message: `NPC「${npc.name}」的位置「${npc.location}」不是有效的节点`,
          suggestion: '将NPC移动到有效节点'
        });
        report.stats.orphanNPCs++;
        report.stats.invalidNodeRefs++;
        report.valid = false;
      }
    }
    
    // 2. 检查任务链的引用
    for (const chain of chains) {
      // 检查任务发布者
      if (chain.questGiverId) {
        const giverValid = npcIdSet.has(chain.questGiverId) ||
                          npcNameSet.has(chain.questGiverId?.toLowerCase());
        if (!giverValid) {
          report.errors.push({
            type: 'INVALID_QUEST_GIVER',
            severity: 'error',
            chainId: chain.id,
            chainName: chain.name,
            invalidNpcId: chain.questGiverId,
            message: `任务链「${chain.name}」的发布者「${chain.questGiverId}」不是有效的NPC`,
            suggestion: '重新生成任务链或先生成NPC'
          });
          report.stats.invalidNPCRefs++;
          report.valid = false;
        }
      }
      
      // 检查步骤中的引用
      for (const step of (chain.steps || [])) {
        // 检查位置
        if (step.locationId) {
          const locValid = nodeIdSet.has(step.locationId) ||
                          nodeNameSet.has(step.locationId?.toLowerCase());
          if (!locValid) {
            report.warnings.push({
              type: 'INVALID_STEP_LOCATION',
              severity: 'warning',
              chainId: chain.id,
              stepId: step.id,
              stepName: step.name,
              invalidLocation: step.locationId,
              message: `任务步骤「${step.name}」的位置「${step.locationId}」不是有效节点`
            });
            report.stats.invalidNodeRefs++;
          }
        }
        
        // 检查涉及的NPC
        for (const npcRef of (step.npcsInvolved || [])) {
          if (npcRef.npcId) {
            const npcValid = npcIdSet.has(npcRef.npcId) ||
                            npcNameSet.has(npcRef.npcId?.toLowerCase());
            if (!npcValid) {
              report.warnings.push({
                type: 'INVALID_STEP_NPC',
                severity: 'warning',
                chainId: chain.id,
                stepId: step.id,
                invalidNpcId: npcRef.npcId,
                message: `任务步骤中引用的NPC「${npcRef.npcId}」不存在`
              });
              report.stats.invalidNPCRefs++;
            }
          }
        }
      }
    }
    
    // 3. 统计节点关联情况
    const nodesWithNPCsSet = new Set();
    const nodesWithQuestsSet = new Set();
    
    for (const npc of npcs) {
      if (nodeIdSet.has(npc.location)) {
        nodesWithNPCsSet.add(npc.location);
      } else {
        // 尝试通过名称匹配
        const nodeId = nodeNameSet.get(npc.location?.toLowerCase());
        if (nodeId) nodesWithNPCsSet.add(nodeId);
      }
    }
    
    for (const chain of chains) {
      for (const step of (chain.steps || [])) {
        if (nodeIdSet.has(step.locationId)) {
          nodesWithQuestsSet.add(step.locationId);
        }
      }
    }
    
    report.stats.nodesWithNPCs = nodesWithNPCsSet.size;
    report.stats.nodesWithQuests = nodesWithQuestsSet.size;
    
    // 4. 检测未关联的节点
    for (const node of nodes) {
      const hasNPCs = nodesWithNPCsSet.has(node.id);
      const hasQuests = nodesWithQuestsSet.has(node.id);
      
      if (!hasNPCs && !hasQuests && node.id !== 'start' && node.id !== 'end') {
        // 某些类型的节点没有NPC或任务是正常的
        const naturelTypes = ['forest', 'mountain', 'swamp', 'desert', 'plains', 'wilderness', 'lake', 'ocean'];
        if (!naturelTypes.includes(node.type)) {
          report.warnings.push({
            type: 'UNLINKED_NODE',
            severity: 'info',
            nodeId: node.id,
            nodeName: node.name,
            nodeType: node.type,
            message: `节点「${node.name}」没有NPC或任务关联`,
            suggestion: '考虑为此节点添加NPC或任务'
          });
          report.stats.unlinkedNodes++;
        }
      }
    }
    
    return report;
  }
  
  /**
   * 同步双向关联
   * 确保节点、NPC、任务链之间的关联数据一致
   */
  function syncAssociations() {
    const { MapData } = window;
    const nodes = MapData.mapData?.nodes || [];
    const npcs = MapData.mapData?.npcs || [];
    const chains = MapData.mapData?.detailedQuestChains || [];
    
    // 构建快速查找表
    const nodeById = new Map(nodes.map(n => [n.id, n]));
    const nodeByName = new Map(nodes.map(n => [n.name?.toLowerCase(), n]));
    const npcById = new Map(npcs.map(n => [n.id, n]));
    
    // 清空现有的关联数组，准备重建
    for (const node of nodes) {
      node.npcs = [];
      node.questSteps = [];
    }
    
    for (const npc of npcs) {
      npc.questRoles = [];
    }
    
    // 从NPC同步到节点
    for (const npc of npcs) {
      let targetNode = nodeById.get(npc.location);
      if (!targetNode) {
        targetNode = nodeByName.get(npc.location?.toLowerCase());
      }
      
      if (targetNode) {
        // 更新NPC的location为正确的节点ID
        npc.location = targetNode.id;
        
        // 添加到节点的NPC列表
        if (!targetNode.npcs) targetNode.npcs = [];
        const exists = targetNode.npcs.some(n => n.id === npc.id);
        if (!exists) {
          targetNode.npcs.push({
            id: npc.id,
            name: npc.name,
            title: npc.title || npc.class,
            attitude: npc.attitude
          });
        }
      }
    }
    
    // 从任务链同步到节点和NPC
    for (const chain of chains) {
      for (const step of (chain.steps || [])) {
        // 同步到节点
        let targetNode = nodeById.get(step.locationId);
        if (!targetNode && step.location) {
          targetNode = nodeByName.get(step.location?.toLowerCase());
        }
        
        if (targetNode) {
          // 更新步骤的locationId
          step.locationId = targetNode.id;
          
          if (!targetNode.questSteps) targetNode.questSteps = [];
          const exists = targetNode.questSteps.some(
            q => q.chainId === chain.id && q.stepId === step.id
          );
          if (!exists) {
            targetNode.questSteps.push({
              chainId: chain.id,
              chainName: chain.name,
              stepId: step.id,
              stepName: step.name,
              type: chain.type || 'side'
            });
          }
        }
        
        // 同步到NPC的questRoles
        for (const npcRef of (step.npcsInvolved || [])) {
          let targetNpc = npcById.get(npcRef.npcId);
          if (!targetNpc && npcRef.npcName) {
            targetNpc = npcs.find(n => n.name?.toLowerCase() === npcRef.npcName?.toLowerCase());
          }
          
          if (targetNpc) {
            // 更新引用的npcId
            npcRef.npcId = targetNpc.id;
            
            if (!targetNpc.questRoles) targetNpc.questRoles = [];
            const exists = targetNpc.questRoles.some(
              r => r.chainId === chain.id && r.stepId === step.id
            );
            if (!exists) {
              targetNpc.questRoles.push({
                chainId: chain.id,
                chainName: chain.name,
                stepId: step.id,
                stepName: step.name,
                role: npcRef.role || '相关NPC'
              });
            }
          }
        }
      }
      
      // 同步任务发布者
      if (chain.questGiverId) {
        let giver = npcById.get(chain.questGiverId);
        if (!giver && chain.questGiver) {
          giver = npcs.find(n => n.name?.toLowerCase() === chain.questGiver?.toLowerCase());
        }
        
        if (giver) {
          chain.questGiverId = giver.id;
          chain.questGiver = giver.name;
          
          if (!giver.questRoles) giver.questRoles = [];
          const exists = giver.questRoles.some(
            r => r.chainId === chain.id && r.role === 'questGiver'
          );
          if (!exists) {
            giver.questRoles.push({
              chainId: chain.id,
              chainName: chain.name,
              role: 'questGiver'
            });
          }
        }
      }
    }
    
    // 保存更新
    MapData.saveImmediate();
    
    return { success: true, message: '关联同步完成' };
  }
  
  /**
   * 自动修复无效的关联
   * @param {Object} validationReport - 验证报告
   * @returns {{ fixed: number, failed: number, details: Array }}
   */
  function autoFixAssociations(validationReport) {
    const { MapData } = window;
    const nodes = MapData.mapData?.nodes || [];
    const npcs = MapData.mapData?.npcs || [];
    const chains = MapData.mapData?.detailedQuestChains || [];
    
    const result = {
      fixed: 0,
      failed: 0,
      details: []
    };
    
    // 1. 修复NPC的无效location
    for (const error of validationReport.errors.filter(e => e.type === 'INVALID_NPC_LOCATION')) {
      const npc = npcs.find(n => n.id === error.npcId);
      if (!npc) continue;
      
      // 尝试通过名称匹配找到合适的节点
      const matchByName = nodes.find(n =>
        n.name?.toLowerCase().includes(error.invalidLocation?.toLowerCase()) ||
        error.invalidLocation?.toLowerCase().includes(n.name?.toLowerCase())
      );
      
      if (matchByName) {
        npc.location = matchByName.id;
        result.fixed++;
        result.details.push({
          type: 'NPC_LOCATION_FIXED',
          npcId: npc.id,
          npcName: npc.name,
          oldLocation: error.invalidLocation,
          newLocation: matchByName.id,
          newLocationName: matchByName.name
        });
      } else {
        // 分配到第一个适合的节点（城镇、酒馆等）
        const suitableTypes = ['tavern', 'town', 'village', 'city', 'waystation', 'shop', 'temple'];
        const suitableNode = nodes.find(n => suitableTypes.includes(n.type));
        
        if (suitableNode) {
          npc.location = suitableNode.id;
          result.fixed++;
          result.details.push({
            type: 'NPC_LOCATION_ASSIGNED',
            npcId: npc.id,
            npcName: npc.name,
            oldLocation: error.invalidLocation,
            newLocation: suitableNode.id,
            newLocationName: suitableNode.name
          });
        } else {
          result.failed++;
          result.details.push({
            type: 'NPC_LOCATION_FAILED',
            npcId: npc.id,
            npcName: npc.name,
            reason: '没有找到合适的节点'
          });
        }
      }
    }
    
    // 2. 清理无效的任务链NPC引用（只能标记，无法自动修复）
    for (const error of validationReport.errors.filter(e => e.type === 'INVALID_QUEST_GIVER')) {
      const chain = chains.find(c => c.id === error.chainId);
      if (!chain) continue;
      
      // 尝试通过名称匹配
      if (chain.questGiver) {
        const matchingNpc = npcs.find(n =>
          n.name?.toLowerCase() === chain.questGiver?.toLowerCase()
        );
        if (matchingNpc) {
          chain.questGiverId = matchingNpc.id;
          result.fixed++;
          result.details.push({
            type: 'QUEST_GIVER_FIXED',
            chainId: chain.id,
            chainName: chain.name,
            npcId: matchingNpc.id,
            npcName: matchingNpc.name
          });
          continue;
        }
      }
      
      // 无法自动修复，标记为需要手动处理
      result.failed++;
      result.details.push({
        type: 'QUEST_GIVER_NEEDS_MANUAL',
        chainId: chain.id,
        chainName: chain.name,
        invalidRef: error.invalidNpcId,
        reason: '需要重新生成任务链或手动指定NPC'
      });
    }
    
    // 同步关联
    if (result.fixed > 0) {
      syncAssociations();
    }
    
    return result;
  }
  
  /**
   * 获取生成状态摘要
   * @returns {Object}
   */
  function getGenerationStatus() {
    const { MapData } = window;
    
    return {
      questlines: {
        generated: !!(MapData.currentQuestlines?.mainQuest || MapData.mapData?.questlines?.mainQuest),
        count: MapData.currentQuestlines?.mainQuest?.stages?.length ||
               MapData.mapData?.questlines?.mainQuest?.stages?.length || 0,
        label: '任务线框架',
        icon: '📜'
      },
      mapNodes: {
        generated: (MapData.mapData?.nodes?.length || 0) > 0,
        count: MapData.mapData?.nodes?.length || 0,
        label: '地图节点',
        icon: '🗺️'
      },
      npcs: {
        generated: (MapData.mapData?.npcs?.length || 0) > 0,
        count: MapData.mapData?.npcs?.length || 0,
        label: 'NPC角色',
        icon: '👥'
      },
      detailedQuestChains: {
        generated: (MapData.mapData?.detailedQuestChains?.length || 0) > 0,
        count: MapData.mapData?.detailedQuestChains?.length || 0,
        label: '详细任务链',
        icon: '📋'
      }
    };
  }
  
  return {
    GENERATION_DEPENDENCIES,
    checkGenerationDependencies,
    showDependencyCheckDialog,
    validateAssociations,
    syncAssociations,
    autoFixAssociations,
    getGenerationStatus
  };
})();

window.GenDependency = GenDependency;