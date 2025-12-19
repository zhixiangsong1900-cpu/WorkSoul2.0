/**
 * =========================================================
 * 打工魂：阴间电梯 - 撤离点系统 (Extraction System)
 * =========================================================
 * 阶段6: 增加撤离博弈，提前撤离扣税 vs 最终撤离防守战
 */

(function() {
    'use strict';

    /**
     * 提前撤离点（随机位置，扣税50%）
     */
    window.EarlyExitEntity = {
        x: 0,
        y: 0,
        width: 80,
        height: 60,
        taxRate: 0.5,  // 扣税50%
        isActive: false,
        pulseTimer: 0,
        interactDistance: 60,
        
        /**
         * 初始化提前撤离点（消防通道 - 在地图中部偏侧）
         */
        init: function(areaWidth, areaHeight, offsetX, offsetY) {
            this.taxRate = CONFIG.EXTRACTION ? CONFIG.EXTRACTION.EARLY_EXIT_TAX : 0.5;
            
            // 尝试放置在茶水间（安全区）
            if (window.LevelGenerator && window.GridSystem) {
                var breakRooms = LevelGenerator.getRoomsByType(RoomType.BREAK_ROOM);
                if (breakRooms && breakRooms.length > 0) {
                    var room = breakRooms[0];
                    var worldPos = GridSystem.gridToWorld(room.centerX, room.centerY);
                    this.x = worldPos.x;
                    this.y = worldPos.y;
                    this.isActive = true;
                    this.pulseTimer = 0;
                    console.log('[EarlyExit] 放置在茶水间:', this.x, this.y);
                    return;
                }
            }
            
            // 默认：在地图中部左侧或右侧（方便玩家中途撤离）
            var margin = 80;
            var isLeft = Math.random() < 0.5;
            
            this.x = isLeft ? (offsetX + margin) : (offsetX + areaWidth - margin);
            this.y = offsetY + areaHeight * 0.5; // 中部位置
            
            this.isActive = true;
            this.pulseTimer = 0;
            
            console.log('[EarlyExit] 初始化在侧边:', this.x, this.y);
        },

        // 玩家是否在范围内
        playerInRange: false,
        
        /**
         * 更新
         */
        update: function(dt, player) {
            if (!this.isActive) return null;
            
            this.pulseTimer += dt;
            
            // 检测玩家交互
            var dx = player.x - this.x;
            var dy = player.y - this.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            
            var wasInRange = this.playerInRange;
            this.playerInRange = dist < this.interactDistance;
            
            // 玩家离开范围时，取消确认弹窗
            if (wasInRange && !this.playerInRange) {
                if (window.Game && Game.earlyExitPending) {
                    var overlay = document.getElementById('exit-confirm-overlay');
                    if (overlay) overlay.remove();
                    Game._cancelEarlyExit();
                }
            }
            
            if (this.playerInRange && player.isScavenging) {
                // 玩家站在撤离点且静止
                return {
                    type: 'early_exit',
                    taxRate: this.taxRate
                };
            }
            
            return null;
        },

        /**
         * 渲染
         */
        render: function(ctx, yScale) {
            if (!this.isActive) return;
            
            var screenY = this.y * yScale;
            var pulse = Math.sin(this.pulseTimer * 3) * 0.2 + 0.8;
            
            // 地面标记
            ctx.fillStyle = 'rgba(255, 200, 0, ' + (0.3 * pulse) + ')';
            ctx.beginPath();
            ctx.ellipse(this.x, screenY, 50, 25, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // 箭头向上
            ctx.fillStyle = 'rgba(255, 200, 0, ' + pulse + ')';
            ctx.beginPath();
            ctx.moveTo(this.x, screenY - 60);
            ctx.lineTo(this.x - 20, screenY - 30);
            ctx.lineTo(this.x + 20, screenY - 30);
            ctx.closePath();
            ctx.fill();
            
            // 消防通道标志
            ctx.fillStyle = '#ff6600';
            ctx.font = 'bold 14px Courier New';
            ctx.textAlign = 'center';
            ctx.fillText('🚪 消防通道', this.x, screenY - 75);
            ctx.fillStyle = '#ffcc00';
            ctx.font = '10px Courier New';
            ctx.fillText('(扣税' + Math.round(this.taxRate * 100) + '%)', this.x, screenY - 90);
            
            // 提示
            ctx.fillStyle = '#aaa';
            ctx.font = '12px Courier New';
            ctx.fillText('[静止以撤离]', this.x, screenY + 40);
        },

        /**
         * 获取排序Y值
         */
        getSortY: function() {
            return this.y;
        },

        /**
         * 禁用
         */
        disable: function() {
            this.isActive = false;
        }
    };

    /**
     * 主电梯撤离（固定位置，需要充能）
     */
    window.MainExitEntity = {
        x: 0,
        y: 0,
        width: 100,
        height: 80,
        chargeTime: 30,        // 充能30秒
        chargeProgress: 0,
        isCharging: false,
        isReady: false,
        interactDistance: 80,
        alarmTriggered: false,
        
        /**
         * 初始化主电梯（固定在顶部 - 玩家需要向上推进）
         */
        init: function(areaWidth, areaHeight, offsetX, offsetY) {
            this.chargeTime = CONFIG.EXTRACTION ? CONFIG.EXTRACTION.MAIN_CHARGE_TIME : 30;
            
            // 尝试从关卡生成器获取目标房间位置
            if (window.LevelGenerator && window.GridSystem) {
                var exitRoom = LevelGenerator.getExitRoom();
                if (exitRoom) {
                    var worldPos = GridSystem.gridToWorld(exitRoom.centerX, exitRoom.centerY);
                    this.x = worldPos.x;
                    this.y = worldPos.y;
                    console.log('[MainExit] 放置在目标房间(顶部):', this.x, this.y);
                    this._initState();
                    return;
                }
            }
            
            // 默认：固定在顶部中央（玩家需向上推进）
            this.x = offsetX + areaWidth / 2;
            this.y = offsetY + 120;  // 顶部区域
            
            this._initState();
            console.log('[MainExit] 初始化在顶部:', this.x, this.y);
        },
        
        /**
         * 初始化状态
         */
        _initState: function() {
            this.chargeProgress = 0;
            this.isCharging = false;
            this.isReady = false;
            this.alarmTriggered = false;
        },

        /**
         * 开始充能
         */
        startCharge: function() {
            if (this.isCharging || this.isReady) return;
            
            this.isCharging = true;
            this.chargeProgress = 0;
            this.alarmTriggered = true;
            
            console.log('[MainExit] 开始充能！全图警报触发');
            
            // 触发全图警报
            if (window.EnemyManager) {
                // 唤醒所有休眠敌人
                for (var i = 0; i < EnemyManager.enemies.length; i++) {
                    var e = EnemyManager.enemies[i];
                    if (e.state === EnemyState.DORMANT) {
                        e.state = EnemyState.ACTIVE;
                    }
                }
                
                // 触发持续尸潮
                EnemyManager.triggerHorde(this.chargeTime);
            }
            
            // 屏幕震动
            if (window.Utils && Utils.screenShake) {
                Utils.screenShake.trigger(15, 1.0);
            }
        },

        /**
         * 更新
         */
        update: function(dt, player) {
            // 更新充能
            if (this.isCharging && !this.isReady) {
                this.chargeProgress += dt;
                
                if (this.chargeProgress >= this.chargeTime) {
                    this.isReady = true;
                    this.isCharging = false;
                    console.log('[MainExit] 电梯准备就绪！');
                }
            }
            
            // 检测玩家交互
            var dx = player.x - this.x;
            var dy = player.y - this.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            
            if (this.isReady && dist < this.interactDistance && player.isScavenging) {
                return {
                    type: 'main_exit',
                    taxRate: 0  // 无扣税
                };
            }
            
            return null;
        },

        /**
         * 渲染
         */
        render: function(ctx, yScale) {
            var screenY = this.y * yScale;
            
            // 电梯门框
            ctx.fillStyle = '#444';
            ctx.fillRect(this.x - 50, screenY - 80, 100, 90);
            
            // 电梯门
            if (this.isReady) {
                // 门打开 - 绿色光芒
                ctx.fillStyle = '#004400';
                ctx.fillRect(this.x - 40, screenY - 70, 80, 75);
                
                // 绿色光芒效果
                var gradient = ctx.createRadialGradient(this.x, screenY - 30, 0, this.x, screenY - 30, 60);
                gradient.addColorStop(0, 'rgba(0, 255, 0, 0.3)');
                gradient.addColorStop(1, 'rgba(0, 255, 0, 0)');
                ctx.fillStyle = gradient;
                ctx.fillRect(this.x - 60, screenY - 80, 120, 100);
                
                ctx.fillStyle = '#00ff00';
                ctx.font = 'bold 14px Courier New';
                ctx.textAlign = 'center';
                ctx.fillText('🛗 电梯就绪', this.x, screenY - 90);
                ctx.font = '12px Courier New';
                ctx.fillText('[静止以撤离]', this.x, screenY + 20);
            } else if (this.isCharging) {
                // 充能中 - 红色闪烁
                var flash = Math.sin(this.chargeProgress * 10) > 0;
                ctx.fillStyle = flash ? '#660000' : '#330000';
                ctx.fillRect(this.x - 40, screenY - 70, 80, 75);
                
                // 充能进度条
                var barWidth = 80;
                var barHeight = 10;
                var progress = this.chargeProgress / this.chargeTime;
                
                ctx.fillStyle = '#333';
                ctx.fillRect(this.x - barWidth/2, screenY + 5, barWidth, barHeight);
                
                ctx.fillStyle = flash ? '#ff0000' : '#ff6600';
                ctx.fillRect(this.x - barWidth/2, screenY + 5, barWidth * progress, barHeight);
                
                ctx.strokeStyle = '#666';
                ctx.strokeRect(this.x - barWidth/2, screenY + 5, barWidth, barHeight);
                
                // 倒计时
                var remaining = Math.ceil(this.chargeTime - this.chargeProgress);
                ctx.fillStyle = '#ff4444';
                ctx.font = 'bold 18px Courier New';
                ctx.textAlign = 'center';
                ctx.fillText('充能: ' + remaining + 's', this.x, screenY - 90);
                
                // 警报文字
                if (flash) {
                    ctx.fillStyle = '#ff0000';
                    ctx.font = 'bold 12px Courier New';
                    ctx.fillText('⚠ 全图警报 ⚠', this.x, screenY - 105);
                }
            } else {
                // 未激活 - 灰色
                ctx.fillStyle = '#222';
                ctx.fillRect(this.x - 40, screenY - 70, 80, 75);
                
                ctx.fillStyle = '#666';
                ctx.font = '12px Courier New';
                ctx.textAlign = 'center';
                ctx.fillText('主电梯', this.x, screenY - 90);
                ctx.fillStyle = '#444';
                ctx.fillText('(时间归零后激活)', this.x, screenY - 75);
            }
            
            // 电梯按钮
            ctx.fillStyle = this.isReady ? '#00ff00' : (this.isCharging ? '#ff0000' : '#666');
            ctx.beginPath();
            ctx.arc(this.x + 55, screenY - 40, 8, 0, Math.PI * 2);
            ctx.fill();
        },

        /**
         * 获取排序Y值
         */
        getSortY: function() {
            return this.y;
        },

        /**
         * 重置
         */
        reset: function() {
            this.chargeProgress = 0;
            this.isCharging = false;
            this.isReady = false;
            this.alarmTriggered = false;
        }
    };

    /**
     * 撤离点管理器
     */
    window.ExtractionManager = {
        earlyExit: null,
        mainExit: null,
        isActive: false,

        /**
         * 初始化
         */
        init: function(areaWidth, areaHeight, offsetX, offsetY) {
            EarlyExitEntity.init(areaWidth, areaHeight, offsetX, offsetY);
            MainExitEntity.init(areaWidth, areaHeight, offsetX, offsetY);
            this.isActive = true;
            
            console.log('[ExtractionManager] 撤离点初始化完成');
        },

        /**
         * 更新
         */
        update: function(dt, player, phaseTimer) {
            if (!this.isActive) return null;
            
            // 检查提前撤离
            var earlyResult = EarlyExitEntity.update(dt, player);
            if (earlyResult) {
                return earlyResult;
            }
            
            // 当倒计时归零时，启动主电梯充能
            if (phaseTimer <= 0 && !MainExitEntity.isCharging && !MainExitEntity.isReady) {
                MainExitEntity.startCharge();
            }
            
            // 检查主电梯
            var mainResult = MainExitEntity.update(dt, player);
            if (mainResult) {
                return mainResult;
            }
            
            return null;
        },

        /**
         * 渲染
         */
        render: function(ctx, yScale) {
            if (!this.isActive) return;
            
            EarlyExitEntity.render(ctx, yScale);
            MainExitEntity.render(ctx, yScale);
        },

        /**
         * 获取所有撤离点（用于Y排序）
         */
        getAll: function() {
            var points = [];
            if (EarlyExitEntity.isActive) {
                points.push({ entity: EarlyExitEntity, sortY: EarlyExitEntity.getSortY() });
            }
            points.push({ entity: MainExitEntity, sortY: MainExitEntity.getSortY() });
            return points;
        },

        /**
         * 重置
         */
        reset: function() {
            MainExitEntity.reset();
            this.isActive = false;
        },

        /**
         * 清空
         */
        clear: function() {
            this.reset();
        }
    };

    console.log('[ExtractionManager] 模块加载完成');
})();
