/**
 * =========================================================
 * 打工魂：阴间电梯 - 新手引导系统 (完整版)
 * =========================================================
 * 三阶段KPI晋升路线：试用期 -> 市场调研 -> 团队建设
 * 
 * 流程规则：
 * 1. 在战斗中完成的任务：只推进步骤，不执行（进入大厅后执行）
 * 2. 在大厅中完成的任务：直接推进并执行
 */

(function() {
    'use strict';

    // KPI等级枚举
    window.KPILevel = {
        PROBATION: 1,      // 试用期
        MARKET_RESEARCH: 2, // 市场调研
        TEAM_BUILDING: 3    // 团队建设
    };

    // 教程步骤枚举
    var TutorialStep = {
        NOT_STARTED: -1,
        
        // === 阶段一：试用期 ===
        FORCED_ONBOARDING: 0,    // 强制入职测试
        FIRST_LOBBY: 1,          // 首次抵达工位
        EQUIP_BADGE: 2,          // 装备工牌
        FIRST_REAL_RUN: 3,       // 第一天正式上班
        GACHA_UNLOCK: 4,         // 茶水间福利（获得员工）
        STAFF_MANAGEMENT: 5,     // 员工管理（编队）
        
        // === 阶段二：市场调研 ===
        MARKET_UNLOCK: 6,        // 战斗 + 黑市解锁
        FIRST_INVESTMENT: 7,     // 首次投资
        
        // === 阶段三：团队建设 ===
        TEAM_CHALLENGE: 8,       // B3高强度挑战
        COOP_UNLOCK: 9,          // 多人模式解锁
        
        COMPLETED: 99            // 教程完成
    };

    window.TutorialStep = TutorialStep;

    window.TutorialManager = {
        currentStep: TutorialStep.NOT_STARTED,
        kpiLevel: KPILevel.PROBATION,
        
        playerData: {
            tutorialProgress: -1,
            kpiLevel: 1,
            unlockedFeatures: [],
            hasEquippedBadge: false,
            hasCompletedFirstRun: false,
            hasRecruited: false,
            hasSetupSquad: false,
            hasCompletedB2: false,
            hasInvested: false,
            hasCompletedB3: false,
            coopUnlocked: false
        },

        stepConfigs: {},
        dialogueQueue: [],

        /**
         * 初始化
         */
        init: function() {
            this._loadProgress();
            this._initStepConfigs();
            console.log('[Tutorial] 初始化完成，当前步骤:', this.currentStep);
        },

        /**
         * 步骤配置
         */
        _initStepConfigs: function() {
            this.stepConfigs = {
                [TutorialStep.FORCED_ONBOARDING]: {
                    name: '入职测试',
                    kpiText: '完成入职测试关卡',
                    dialogues: ['检测到新入职碳基生物。', '先完成入职测试吧。']
                },
                [TutorialStep.FIRST_LOBBY]: {
                    name: '领取工牌',
                    kpiText: '前往【人事】领取工牌',
                    targetButton: 'btn-character',
                    dialogues: ['恭喜你活过了第一天。', '新人，先去【人事】领你的工牌。']
                },
                [TutorialStep.EQUIP_BADGE]: {
                    name: '装备工牌',
                    kpiText: '装备你的实习生键盘',
                    dialogues: ['这是你的初始装备。']
                },
                [TutorialStep.FIRST_REAL_RUN]: {
                    name: '第一天上班',
                    kpiText: '完成B1层，带回30加班费',
                    targetButton: 'btn-start-work',
                    targetGold: 30,
                    targetFloor: 1,
                    dialogues: ['工牌已激活。', '去【开始工作】，带回至少30加班费。']
                },
                [TutorialStep.GACHA_UNLOCK]: {
                    name: '茶水间福利',
                    kpiText: '前往【后勤】领取新人福利',
                    targetButton: 'btn-shop',
                    dialogues: ['绩效达标！去【后勤】领取新人福利。']
                },
                [TutorialStep.STAFF_MANAGEMENT]: {
                    name: '员工管理',
                    kpiText: '将新队友编入小队',
                    targetButton: 'btn-character',
                    dialogues: ['获得队友！去【人事】把他编入小队。']
                },
                [TutorialStep.MARKET_UNLOCK]: {
                    name: '市场调研',
                    kpiText: '带着队友完成一次战斗',
                    targetButton: 'btn-start-work',
                    targetFloor: 1,
                    dialogues: ['🎉 试用期通过！带着队友完成一次战斗。']
                },
                [TutorialStep.FIRST_INVESTMENT]: {
                    name: '首次投资',
                    kpiText: '在黑市购买理财产品',
                    targetButton: 'btn-market',
                    dialogues: ['【黑市】已解锁。去购买一个理财产品。']
                },
                [TutorialStep.TEAM_CHALLENGE]: {
                    name: 'B3挑战',
                    kpiText: '完成更高难度的挑战',
                    targetButton: 'btn-start-work',
                    targetFloor: 1,  // 简化要求
                    dialogues: ['投资成功！继续挑战更高难度。']
                },
                [TutorialStep.COOP_UNLOCK]: {
                    name: '转正成功',
                    kpiText: '🎉 恭喜转正！',
                    dialogues: ['你已通过转正考核！', '【多人模式】已解锁。', '公司是你家...公司不是你家。']
                }
            };
        },

        _loadProgress: function() {
            try {
                var saved = localStorage.getItem('worksoul_tutorial_v2');
                if (saved) {
                    var data = JSON.parse(saved);
                    this.playerData = Object.assign(this.playerData, data);
                    this.currentStep = this.playerData.tutorialProgress;
                    this.kpiLevel = this.playerData.kpiLevel || KPILevel.PROBATION;
                } else {
                    this.currentStep = TutorialStep.NOT_STARTED;
                }
            } catch (e) {
                this.currentStep = TutorialStep.NOT_STARTED;
            }
        },

        _saveProgress: function() {
            try {
                this.playerData.tutorialProgress = this.currentStep;
                this.playerData.kpiLevel = this.kpiLevel;
                localStorage.setItem('worksoul_tutorial_v2', JSON.stringify(this.playerData));
            } catch (e) {}
        },

        /**
         * 开始教程
         */
        start: function() {
            console.log('[Tutorial] 开始教程，当前步骤:', this.currentStep);
            if (this.currentStep === TutorialStep.NOT_STARTED) {
                this.currentStep = TutorialStep.FIRST_LOBBY;
                this._saveProgress();
            }
            if (this.currentStep < TutorialStep.COMPLETED) {
                this._executeStep(this.currentStep);
            }
        },

        /**
         * 执行步骤
         */
        _executeStep: function(step) {
            var config = this.stepConfigs[step];
            if (!config) {
                console.warn('[Tutorial] 未知步骤:', step);
                return;
            }

            console.log('[Tutorial] 执行步骤:', step, config.name);

            // 更新任务板
            if (window.TaskBoard) {
                TaskBoard.setTask(config.kpiText);
            }

            // 更新按钮状态
            this._updateButtonLocks();

            var self = this;
            var targetBtn = config.targetButton;

            // COOP_UNLOCK 特殊处理
            if (step === TutorialStep.COOP_UNLOCK) {
                if (window.ModeSelect) ModeSelect.unlock();
                this._unlockAllButtons();
                this._showDialoguesThen(config.dialogues, function() {
                    self.complete();
                });
                return;
            }

            // 常规步骤：显示对话，然后显示引导
            this._showDialoguesThen(config.dialogues, function() {
                if (targetBtn) {
                    setTimeout(function() {
                        GuideOverlay.show(targetBtn);
                    }, 200);
                }
            });
        },

        _showDialoguesThen: function(dialogues, callback) {
            if (!dialogues || dialogues.length === 0) {
                if (callback) callback();
                return;
            }

            var index = 0;
            function showNext() {
                if (index >= dialogues.length) {
                    HRBot.hide();
                    if (callback) setTimeout(callback, 300);
                    return;
                }
                HRBot.speak(dialogues[index], function() {
                    index++;
                    setTimeout(showNext, 200);
                });
            }
            showNext();
        },

        _updateButtonLocks: function() {
            // 如果教程已完成，解锁所有按钮
            if (this.currentStep >= TutorialStep.COMPLETED) {
                this._unlockAllButtons();
                return;
            }
            
            ButtonLock.lock('btn-character');
            ButtonLock.lock('btn-shop');
            ButtonLock.lock('btn-start-work');
            ButtonLock.lock('btn-guild');
            ButtonLock.lock('btn-market');

            if (this.currentStep >= TutorialStep.FIRST_LOBBY) ButtonLock.unlock('btn-character');
            if (this.currentStep >= TutorialStep.FIRST_REAL_RUN) ButtonLock.unlock('btn-start-work');
            if (this.currentStep >= TutorialStep.GACHA_UNLOCK) ButtonLock.unlock('btn-shop');
            if (this.currentStep >= TutorialStep.STAFF_MANAGEMENT) {
                ButtonLock.unlock('btn-character');
                ButtonLock.unlock('btn-guild');
            }
            if (this.currentStep >= TutorialStep.FIRST_INVESTMENT) ButtonLock.unlock('btn-market');
            if (this.currentStep >= TutorialStep.COOP_UNLOCK) this._unlockAllButtons();
        },

        _unlockAllButtons: function() {
            ButtonLock.unlock('btn-character');
            ButtonLock.unlock('btn-shop');
            ButtonLock.unlock('btn-start-work');
            ButtonLock.unlock('btn-guild');
            ButtonLock.unlock('btn-market');
        },

        /**
         * 推进到下一步（立即执行）
         */
        advance: function() {
            if (this.currentStep >= TutorialStep.COMPLETED) return;
            GuideOverlay.hide();
            HRBot.hide();
            
            // 完成任务给予经验值
            if (window.ProfileSystem) {
                var expReward = 30 + this.currentStep * 10; // 阶梯式奖励
                ProfileSystem.addExp(expReward);
                console.log('[Tutorial] 任务完成，获得经验:', expReward);
            }
            
            this.currentStep++;
            this._saveProgress();
            console.log('[Tutorial] advance -> 步骤:', this.currentStep);
            if (this.currentStep < TutorialStep.COMPLETED) {
                this._executeStep(this.currentStep);
            } else {
                this.complete();
            }
        },

        /**
         * 推进到下一步（不执行，等进入大厅后执行）
         */
        advanceWithoutExecute: function() {
            if (this.currentStep >= TutorialStep.COMPLETED) return;
            this.currentStep++;
            this._saveProgress();
            console.log('[Tutorial] advanceWithoutExecute -> 步骤:', this.currentStep);
        },

        /**
         * 完成动作
         */
        completeAction: function(action) {
            console.log('[Tutorial] 完成动作:', action, '当前步骤:', this.currentStep);

            switch (action) {
                // === 大厅内完成的动作（可以直接advance） ===
                case 'character_opened':
                    if (this.currentStep === TutorialStep.FIRST_LOBBY) {
                        TaskBoard.complete();
                        this.advance();
                    }
                    break;

                case 'badge_equipped':
                    if (this.currentStep === TutorialStep.EQUIP_BADGE) {
                        this.playerData.hasEquippedBadge = true;
                        TaskBoard.complete();
                        this.advance();
                    }
                    break;

                case 'gacha_complete':
                    if (this.currentStep === TutorialStep.GACHA_UNLOCK) {
                        this.playerData.hasRecruited = true;
                        if (window.StaffSystem) StaffSystem.addStaff('intern_xiaowang');
                        TaskBoard.complete();
                        this.advance();
                    }
                    break;

                case 'staff_deployed':
                    if (this.currentStep === TutorialStep.STAFF_MANAGEMENT) {
                        this.playerData.hasSetupSquad = true;
                        this.kpiLevel = KPILevel.MARKET_RESEARCH;
                        TaskBoard.complete();
                        this.advance();
                    }
                    break;

                case 'market_purchase':
                    if (this.currentStep === TutorialStep.FIRST_INVESTMENT) {
                        console.log('[Tutorial] 投资完成！推进到下一步');
                        this.playerData.hasInvested = true;
                        this.kpiLevel = KPILevel.TEAM_BUILDING;
                        TaskBoard.complete();
                        // 关闭黑市面板
                        if (window.MarketPanel) MarketPanel.hide();
                        // 直接推进
                        this.advance();
                    }
                    break;

                // === 战斗中完成的动作（只推进，不执行） ===
                case 'first_run_complete':
                    if (this.currentStep === TutorialStep.FIRST_REAL_RUN) {
                        console.log('[Tutorial] 首次战斗完成！');
                        this.playerData.hasCompletedFirstRun = true;
                        this.advanceWithoutExecute();
                    }
                    break;

                case 'b2_complete':
                    if (this.currentStep === TutorialStep.MARKET_UNLOCK) {
                        console.log('[Tutorial] 战斗完成！');
                        this.playerData.hasCompletedB2 = true;
                        this.advanceWithoutExecute();
                    }
                    break;

                case 'b3_complete':
                    if (this.currentStep === TutorialStep.TEAM_CHALLENGE) {
                        console.log('[Tutorial] B3完成！');
                        this.playerData.hasCompletedB3 = true;
                        this.advanceWithoutExecute();
                    }
                    break;
            }

            this._saveProgress();
        },

        /**
         * 战斗完成检查
         */
        checkBattleComplete: function(floor, gold) {
            console.log('[Tutorial] 检查战斗 - 楼层:', floor, '金币:', gold, '步骤:', this.currentStep);
            
            var config = this.stepConfigs[this.currentStep];
            if (!config) return;

            var floorOk = !config.targetFloor || floor >= config.targetFloor;
            var goldOk = !config.targetGold || gold >= config.targetGold;

            if (floorOk && goldOk) {
                switch (this.currentStep) {
                    case TutorialStep.FIRST_REAL_RUN:
                        this.completeAction('first_run_complete');
                        break;
                    case TutorialStep.MARKET_UNLOCK:
                        this.completeAction('b2_complete');
                        break;
                    case TutorialStep.TEAM_CHALLENGE:
                        this.completeAction('b3_complete');
                        break;
                }
            }
        },

        complete: function() {
            this.currentStep = TutorialStep.COMPLETED;
            this._saveProgress();
            this._unlockAllButtons();
            if (window.TaskBoard) TaskBoard.hide();
            console.log('[Tutorial] 教程完成！');
        },

        isCompleted: function() {
            return this.currentStep >= TutorialStep.COMPLETED;
        },

        reset: function() {
            localStorage.removeItem('worksoul_tutorial_v2');
            this.currentStep = TutorialStep.NOT_STARTED;
            this.kpiLevel = KPILevel.PROBATION;
            this.playerData = {
                tutorialProgress: -1,
                kpiLevel: 1,
                unlockedFeatures: [],
                hasEquippedBadge: false,
                hasCompletedFirstRun: false,
                hasRecruited: false,
                hasSetupSquad: false,
                hasCompletedB2: false,
                hasInvested: false,
                hasCompletedB3: false,
                coopUnlocked: false
            };
            if (window.StaffSystem) StaffSystem.reset();
            console.log('[Tutorial] 教程已重置');
        }
    };

})();


