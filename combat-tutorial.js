/**
 * =========================================================
 * 打工魂：阴间电梯 - 战斗内教学系统
 * =========================================================
 * 在首次战斗中引导玩家了解核心玩法
 */

(function() {
    'use strict';

    // 教学步骤定义
    var CombatTutorialStep = {
        NONE: 'none',
        MOVEMENT: 'movement',           // 移动教学
        AUTO_FIRE: 'auto_fire',         // 自动射击
        EXPLORE_DOORS: 'explore_doors', // 探索门
        SCAVENGE: 'scavenge',           // 搜刮金币
        SEARCH_PROP: 'search_prop',     // 搜索道具
        EARLY_EXIT: 'early_exit',       // 提前撤离点
        MAIN_EXIT: 'main_exit',         // 主撤离点
        COMPLETED: 'completed'          // 教学完成
    };

    window.CombatTutorialStep = CombatTutorialStep;

    window.CombatTutorial = {
        // 状态
        isActive: false,
        currentStep: CombatTutorialStep.NONE,
        stepTimer: 0,
        stepData: {},
        
        // 是否已完成（持久化）
        hasCompleted: false,
        
        // UI 元素
        overlay: null,
        messageBox: null,
        arrow: null,
        
        // 步骤配置
        steps: {
            movement: {
                title: '📱 移动操作',
                message: '拖动左下角的【虚拟摇杆】\n控制角色移动躲避敌人',
                condition: function() { 
                    return Player.isMoving; 
                },
                duration: 2,
                highlight: 'joystick'
            },
            auto_fire: {
                title: '🔫 自动攻击',
                message: '移动时会【自动攻击】最近的敌人\n干掉几个试试！',
                condition: function() { 
                    return window.Game && Game.kills >= 2; 
                },
                duration: 0,
                highlight: 'enemies'
            },
            explore_doors: {
                title: '🚪 房间探索',
                message: '走廊连接多个房间\n【靠近门】会自动开启\n🔴红色门需要击破才能进入\n不同房间有不同的敌人和宝物！',
                condition: function() { 
                    // 检查是否有门被打开过
                    if (!window.DoorManager) return true;
                    var doors = DoorManager.getAll();
                    for (var i = 0; i < doors.length; i++) {
                        if (doors[i].isOpen || doors[i].isDestroyed) return true;
                    }
                    return false;
                },
                duration: 5,
                highlight: 'doors'
            },
            scavenge: {
                title: '💰 停步回收',
                message: '【松开摇杆】站立不动\n会自动吸收附近的加班费（金币）',
                condition: function() { 
                    return window.Game && Game.gold >= 30; 
                },
                duration: 0,
                highlight: 'gold'
            },
            search_prop: {
                title: '🔍 搜刮物资',
                message: '靠近【办公用品】并站立不动\n可以搜刮获得装备和物资',
                condition: function() { 
                    // 检查是否有道具被搜刮过
                    if (!window.PropManager) return false;
                    for (var i = 0; i < PropManager.props.length; i++) {
                        if (PropManager.props[i].isLooted) return true;
                    }
                    return false;
                },
                duration: 0,
                highlight: 'props'
            },
            early_exit: {
                title: '🚪 紧急撤离',
                message: '地图上的【消防通道】可以提前撤离\n⚠️ 但会扣除50%加班费作为税款',
                condition: function() { 
                    return true; // 显示后自动完成
                },
                duration: 4,
                highlight: 'early_exit'
            },
            main_exit: {
                title: '🛗 主电梯撤离',
                message: '倒计时结束后【主电梯】开启\n靠近并站立启动撤离程序\n⚠️ 撤离需要30秒，期间会有大量敌人',
                condition: function() { 
                    return true;
                },
                duration: 5,
                highlight: 'main_exit'
            }
        },

        /**
         * 初始化
         */
        init: function() {
            // 检查是否已完成教学
            var saved = localStorage.getItem('worksoul_combat_tutorial');
            this.hasCompleted = saved === 'completed';
            
            this.currentStep = CombatTutorialStep.NONE;
            this.isActive = false;
            this.stepTimer = 0;
            this.stepData = {};
            
            // 移除旧的UI（防止重复创建）
            var oldOverlay = document.getElementById('combat-tutorial-overlay');
            if (oldOverlay) {
                oldOverlay.remove();
            }
            
            this._createUI();
        },

        /**
         * 开始战斗教学
         */
        start: function() {
            if (this.hasCompleted) {
                console.log('[CombatTutorial] 教学已完成，跳过');
                return;
            }
            
            this.isActive = true;
            this.currentStep = CombatTutorialStep.MOVEMENT;
            this.stepTimer = 0;
            this.stepData = {};
            
            this._showStep(this.currentStep);
            console.log('[CombatTutorial] 战斗教学开始');
        },

        /**
         * 更新
         */
        update: function(dt) {
            if (!this.isActive) return;
            if (this.currentStep === CombatTutorialStep.NONE || 
                this.currentStep === CombatTutorialStep.COMPLETED) return;
            
            this.stepTimer += dt;
            
            // 更新箭头动画
            this._updateArrow(dt);
            
            // 检查当前步骤是否完成
            var stepKey = this._getStepKey(this.currentStep);
            var stepConfig = this.steps[stepKey];
            
            if (stepConfig) {
                var conditionMet = stepConfig.condition();
                var timeElapsed = stepConfig.duration > 0 && this.stepTimer >= stepConfig.duration;
                
                if (conditionMet || timeElapsed) {
                    this._nextStep();
                }
            }
        },

        /**
         * 渲染（Canvas层）
         */
        render: function(ctx) {
            if (!this.isActive) return;
            if (this.currentStep === CombatTutorialStep.NONE || 
                this.currentStep === CombatTutorialStep.COMPLETED) return;
            
            var stepKey = this._getStepKey(this.currentStep);
            var stepConfig = this.steps[stepKey];
            
            if (!stepConfig) return;
            
            // 渲染高亮
            this._renderHighlight(ctx, stepConfig.highlight);
        },

        /**
         * 渲染高亮效果
         */
        _renderHighlight: function(ctx, highlightType) {
            var pulse = Math.sin(Date.now() * 0.005) * 0.3 + 0.7;
            
            ctx.save();
            ctx.globalAlpha = pulse * 0.8;
            
            switch (highlightType) {
                case 'gold':
                    // 高亮附近的金币
                    if (window.LootManager && LootManager.loots) {
                        ctx.strokeStyle = '#ffff00';
                        ctx.lineWidth = 3;
                        ctx.shadowColor = '#ffff00';
                        ctx.shadowBlur = 15;
                        
                        for (var i = 0; i < Math.min(LootManager.loots.length, 5); i++) {
                            var loot = LootManager.loots[i];
                            if (!loot.alive) continue;
                            ctx.beginPath();
                            ctx.arc(loot.x, loot.y, 25, 0, Math.PI * 2);
                            ctx.stroke();
                        }
                    }
                    break;
                    
                case 'props':
                    // 高亮最近的未搜刮道具（距离玩家最近且在可见范围内的）
                    if (window.PropManager && window.Player) {
                        ctx.strokeStyle = '#00ffff';
                        ctx.lineWidth = 3;
                        ctx.shadowColor = '#00ffff';
                        ctx.shadowBlur = 15;
                        
                        // 找到距离玩家最近的未搜刮道具
                        var closestProp = null;
                        var closestDist = Infinity;
                        
                        for (var i = 0; i < PropManager.props.length; i++) {
                            var prop = PropManager.props[i];
                            if (prop.isLooted) continue;
                            
                            // 检查道具是否在可行走区域内（避免高亮墙内道具）
                            if (window.GridSystem) {
                                var gridPos = GridSystem.worldToGrid(prop.x, prop.y);
                                if (!GridSystem.isWalkable(gridPos.x, gridPos.y)) continue;
                            }
                            
                            var dx = prop.x - Player.x;
                            var dy = prop.y - Player.y;
                            var dist = Math.sqrt(dx * dx + dy * dy);
                            
                            // 只考虑500像素内的道具
                            if (dist < closestDist && dist < 500) {
                                closestDist = dist;
                                closestProp = prop;
                            }
                        }
                        
                        if (closestProp) {
                            ctx.beginPath();
                            ctx.rect(
                                closestProp.x - closestProp.width/2 - 10, 
                                closestProp.y - closestProp.height/2 - 10,
                                closestProp.width + 20,
                                closestProp.height + 20
                            );
                            ctx.stroke();
                            
                            // 箭头指向
                            this._drawArrowTo(ctx, closestProp.x, closestProp.y - closestProp.height/2 - 40);
                        }
                    }
                    break;
                    
                case 'early_exit':
                    // 高亮提前撤离点
                    if (window.ExtractionManager && ExtractionManager.earlyExit) {
                        var exit = ExtractionManager.earlyExit;
                        ctx.strokeStyle = '#ff8800';
                        ctx.lineWidth = 4;
                        ctx.shadowColor = '#ff8800';
                        ctx.shadowBlur = 20;
                        
                        ctx.beginPath();
                        ctx.arc(exit.x, exit.y, 50, 0, Math.PI * 2);
                        ctx.stroke();
                        
                        this._drawArrowTo(ctx, exit.x, exit.y - 60);
                    }
                    break;
                    
                case 'main_exit':
                    // 高亮主撤离点
                    if (window.ExtractionManager && ExtractionManager.mainExit) {
                        var exit = ExtractionManager.mainExit;
                        ctx.strokeStyle = '#00ff00';
                        ctx.lineWidth = 4;
                        ctx.shadowColor = '#00ff00';
                        ctx.shadowBlur = 20;
                        
                        ctx.beginPath();
                        ctx.arc(exit.x, exit.y, 60, 0, Math.PI * 2);
                        ctx.stroke();
                        
                        this._drawArrowTo(ctx, exit.x, exit.y - 70);
                    }
                    break;
                    
                case 'doors':
                    // 高亮门
                    if (window.DoorManager) {
                        var doors = DoorManager.getAll();
                        for (var i = 0; i < doors.length; i++) {
                            var door = doors[i];
                            if (door.isDestroyed) continue;
                            
                            // 根据门的状态选择颜色
                            if (door.isLocked) {
                                ctx.strokeStyle = '#ff4444';
                                ctx.shadowColor = '#ff4444';
                            } else if (door.isOpen) {
                                ctx.strokeStyle = '#00ff00';
                                ctx.shadowColor = '#00ff00';
                            } else {
                                ctx.strokeStyle = '#ffaa00';
                                ctx.shadowColor = '#ffaa00';
                            }
                            ctx.lineWidth = 3;
                            ctx.shadowBlur = 15;
                            
                            ctx.beginPath();
                            ctx.rect(
                                door.x - door.width/2 - 5,
                                door.y - door.height/2 - 5,
                                door.width + 10,
                                door.height + 10
                            );
                            ctx.stroke();
                        }
                    }
                    break;
                    
                case 'enemies':
                    // 高亮敌人
                    if (window.EnemyManager) {
                        ctx.strokeStyle = '#ff4444';
                        ctx.lineWidth = 2;
                        ctx.shadowColor = '#ff4444';
                        ctx.shadowBlur = 10;
                        
                        var enemies = EnemyManager.enemies;
                        for (var i = 0; i < Math.min(enemies.length, 3); i++) {
                            var e = enemies[i];
                            ctx.beginPath();
                            ctx.arc(e.x, e.y, e.radius + 10, 0, Math.PI * 2);
                            ctx.stroke();
                        }
                    }
                    break;
            }
            
            ctx.restore();
        },

        /**
         * 绘制指向箭头
         */
        _drawArrowTo: function(ctx, x, y) {
            var bounce = Math.sin(Date.now() * 0.008) * 10;
            var arrowY = y - 20 + bounce;
            
            ctx.fillStyle = '#ffffff';
            ctx.beginPath();
            ctx.moveTo(x, arrowY + 20);
            ctx.lineTo(x - 15, arrowY);
            ctx.lineTo(x + 15, arrowY);
            ctx.closePath();
            ctx.fill();
        },

        /**
         * 创建UI元素
         */
        _createUI: function() {
            // 移除旧的UI
            var oldOverlay = document.getElementById('combat-tutorial-overlay');
            if (oldOverlay) oldOverlay.remove();
            
            // 创建覆盖层 - 不阻挡游戏操作
            this.overlay = document.createElement('div');
            this.overlay.id = 'combat-tutorial-overlay';
            this.overlay.style.cssText = [
                'position: fixed',
                'top: 120px',
                'left: 50%',
                'transform: translateX(-50%)',
                'z-index: 500',  // 降低层级，不阻挡摇杆
                'pointer-events: none',  // 不拦截触摸事件
                'display: none'
            ].join(';');
            
            // 消息框
            this.messageBox = document.createElement('div');
            this.messageBox.style.cssText = [
                'background: linear-gradient(135deg, rgba(0,50,0,0.95), rgba(0,30,0,0.98))',
                'border: 3px solid #00ff00',
                'border-radius: 10px',
                'padding: 15px 25px',
                'color: #00ff00',
                'font-family: "Courier New", monospace',
                'text-align: center',
                'box-shadow: 0 0 30px rgba(0,255,0,0.5), inset 0 0 20px rgba(0,255,0,0.1)',
                'min-width: 280px',
                'max-width: 350px',
                'pointer-events: auto'  // 消息框内部可点击
            ].join(';');
            
            // 跳过按钮
            this.skipBtn = document.createElement('button');
            this.skipBtn.textContent = '跳过培训 >';
            this.skipBtn.style.cssText = [
                'display: block',
                'margin: 12px auto 0',
                'padding: 6px 16px',
                'background: transparent',
                'border: 1px solid #666',
                'color: #888',
                'font-family: "Courier New", monospace',
                'font-size: 11px',
                'cursor: pointer',
                'border-radius: 3px',
                'transition: all 0.2s'
            ].join(';');
            
            var self = this;
            this.skipBtn.onclick = function() {
                self.skip();
            };
            this.skipBtn.onmouseover = function() {
                this.style.borderColor = '#00ff00';
                this.style.color = '#00ff00';
            };
            this.skipBtn.onmouseout = function() {
                this.style.borderColor = '#666';
                this.style.color = '#888';
            };
            
            this.messageBox.appendChild(this.skipBtn);
            this.overlay.appendChild(this.messageBox);
            document.body.appendChild(this.overlay);
        },

        /**
         * 显示步骤
         */
        _showStep: function(step) {
            var stepKey = this._getStepKey(step);
            var stepConfig = this.steps[stepKey];
            
            if (!stepConfig) {
                this.overlay.style.display = 'none';
                return;
            }
            
            this.stepTimer = 0;
            
            // 更新消息框内容
            var self = this;
            this.messageBox.innerHTML = [
                '<div style="font-size: 18px; font-weight: bold; margin-bottom: 8px; text-shadow: 0 0 10px #00ff00;">',
                stepConfig.title,
                '</div>',
                '<div style="font-size: 14px; line-height: 1.6; white-space: pre-line;">',
                stepConfig.message,
                '</div>',
                '<div style="font-size: 11px; color: #88ff88; margin-top: 10px; opacity: 0.8;">',
                this._getProgressText(),
                '</div>'
            ].join('');
            
            // 重新添加跳过按钮
            var skipBtn = document.createElement('button');
            skipBtn.textContent = '跳过培训 >';
            skipBtn.style.cssText = [
                'display: block',
                'margin: 12px auto 0',
                'padding: 6px 16px',
                'background: transparent',
                'border: 1px solid #666',
                'color: #888',
                'font-family: "Courier New", monospace',
                'font-size: 11px',
                'cursor: pointer',
                'border-radius: 3px',
                'transition: all 0.2s'
            ].join(';');
            skipBtn.onclick = function() { self.skip(); };
            skipBtn.onmouseover = function() { 
                this.style.borderColor = '#00ff00'; 
                this.style.color = '#00ff00'; 
            };
            skipBtn.onmouseout = function() { 
                this.style.borderColor = '#666'; 
                this.style.color = '#888'; 
            };
            this.messageBox.appendChild(skipBtn);
            
            this.overlay.style.display = 'block';
            
            // 添加出现动画
            this.overlay.style.animation = 'none';
            this.overlay.offsetHeight; // 触发重排
            this.overlay.style.animation = 'tutorialSlideIn 0.3s ease-out';
            
            console.log('[CombatTutorial] 显示步骤:', stepKey);
        },

        /**
         * 获取进度文本
         */
        _getProgressText: function() {
            var stepOrder = ['movement', 'auto_fire', 'explore_doors', 'scavenge', 'search_prop', 'early_exit', 'main_exit'];
            var currentKey = this._getStepKey(this.currentStep);
            var currentIndex = stepOrder.indexOf(currentKey) + 1;
            return '入职培训 (' + currentIndex + '/' + stepOrder.length + ')';
        },

        /**
         * 下一步
         */
        _nextStep: function() {
            var stepOrder = [
                CombatTutorialStep.MOVEMENT,
                CombatTutorialStep.AUTO_FIRE,
                CombatTutorialStep.EXPLORE_DOORS,
                CombatTutorialStep.SCAVENGE,
                CombatTutorialStep.SEARCH_PROP,
                CombatTutorialStep.EARLY_EXIT,
                CombatTutorialStep.MAIN_EXIT,
                CombatTutorialStep.COMPLETED
            ];
            
            var currentIndex = stepOrder.indexOf(this.currentStep);
            if (currentIndex < stepOrder.length - 1) {
                this.currentStep = stepOrder[currentIndex + 1];
                
                if (this.currentStep === CombatTutorialStep.COMPLETED) {
                    this._complete();
                } else {
                    this._showStep(this.currentStep);
                }
            }
        },

        /**
         * 完成教学
         */
        _complete: function() {
            this.isActive = false;
            this.hasCompleted = true;
            this.overlay.style.display = 'none';
            
            // 保存完成状态
            localStorage.setItem('worksoul_combat_tutorial', 'completed');
            
            // 显示完成提示
            this._showCompletionMessage();
            
            console.log('[CombatTutorial] 战斗教学完成！');
        },

        /**
         * 显示完成消息
         */
        _showCompletionMessage: function() {
            this.messageBox.innerHTML = [
                '<div style="font-size: 20px; font-weight: bold; margin-bottom: 10px; color: #ffff00;">',
                '✅ 入职培训完成！',
                '</div>',
                '<div style="font-size: 14px; line-height: 1.6;">',
                '你已掌握基本操作\n',
                '现在开始你的996之旅吧！\n',
                '<span style="color: #888; font-size: 12px;">- HR.Bot</span>',
                '</div>'
            ].join('');
            
            this.overlay.style.display = 'block';
            
            // 3秒后隐藏
            var self = this;
            setTimeout(function() {
                self.overlay.style.display = 'none';
            }, 3000);
        },

        /**
         * 获取步骤键名
         */
        _getStepKey: function(step) {
            switch (step) {
                case CombatTutorialStep.MOVEMENT: return 'movement';
                case CombatTutorialStep.AUTO_FIRE: return 'auto_fire';
                case CombatTutorialStep.EXPLORE_DOORS: return 'explore_doors';
                case CombatTutorialStep.SCAVENGE: return 'scavenge';
                case CombatTutorialStep.SEARCH_PROP: return 'search_prop';
                case CombatTutorialStep.EARLY_EXIT: return 'early_exit';
                case CombatTutorialStep.MAIN_EXIT: return 'main_exit';
                default: return null;
            }
        },

        /**
         * 更新箭头动画
         */
        _updateArrow: function(dt) {
            // 由 render 中处理
        },

        /**
         * 跳过教学
         */
        skip: function() {
            this._complete();
        },

        /**
         * 重置教学（用于测试）
         */
        reset: function() {
            localStorage.removeItem('worksoul_combat_tutorial');
            this.hasCompleted = false;
            this.isActive = false;
            this.currentStep = CombatTutorialStep.NONE;
        }
    };

    // 添加CSS动画
    var style = document.createElement('style');
    style.textContent = [
        '@keyframes tutorialSlideIn {',
        '  from { opacity: 0; transform: translateX(-50%) translateY(-20px); }',
        '  to { opacity: 1; transform: translateX(-50%) translateY(0); }',
        '}',
        '@keyframes tutorialPulse {',
        '  0%, 100% { box-shadow: 0 0 30px rgba(0,255,0,0.5); }',
        '  50% { box-shadow: 0 0 50px rgba(0,255,0,0.8); }',
        '}'
    ].join('\n');
    document.head.appendChild(style);

})();
