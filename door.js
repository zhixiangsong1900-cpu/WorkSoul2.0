/**
 * =========================================================
 * 打工魂：阴间电梯 - 门禁系统 (Tactical Door System)
 * =========================================================
 * 阶段3: 实现可交互、可破坏的门实体
 */

(function() {
    'use strict';

    /**
     * 门实体
     */
    function DoorEntity(gridX, gridY, isLocked) {
        this.gridX = gridX;
        this.gridY = gridY;
        
        // 世界坐标（格子中心）
        var worldPos = GridSystem.gridToWorld(gridX, gridY);
        this.x = worldPos.x;
        this.y = worldPos.y;
        
        // 门的尺寸
        this.width = GridSystem.CELL_SIZE;
        this.height = GridSystem.CELL_SIZE;
        
        // 门状态
        this.hp = CONFIG.DOOR ? CONFIG.DOOR.HP : 100;
        this.maxHp = this.hp;
        this.isOpen = false;
        this.isLocked = isLocked || false;
        this.isDestroyed = false;
        
        // 关门计时器
        this.closeTimer = 0;
        this.closeDelay = CONFIG.DOOR ? CONFIG.DOOR.CLOSE_DELAY : 2.0;
        
        // 视觉效果
        this.hitFlash = 0;
        this.shakeOffset = 0;
        
        // 关联的房间ID
        this.roomId = GridSystem.getRoomId(gridX, gridY);
    }

    DoorEntity.prototype = {
        /**
         * 更新门状态
         */
        update: function(dt, player, enemies) {
            if (this.isDestroyed) return;
            
            // 更新视觉效果
            if (this.hitFlash > 0) {
                this.hitFlash -= dt;
            }
            if (this.shakeOffset > 0) {
                this.shakeOffset *= 0.9;
            }
            
            // 计算与玩家的距离
            var dx = player.x - this.x;
            var dy = player.y - this.y;
            var distToPlayer = Math.sqrt(dx * dx + dy * dy);
            
            var openDist = CONFIG.DOOR ? CONFIG.DOOR.OPEN_DISTANCE : 50;
            var closeDist = CONFIG.DOOR ? CONFIG.DOOR.CLOSE_DISTANCE : 80;
            
            // 自动开门逻辑
            if (!this.isLocked && !this.isOpen && distToPlayer < openDist) {
                this.open();
            }
            
            // 自动关门逻辑
            if (this.isOpen && distToPlayer > closeDist) {
                this.closeTimer += dt;
                if (this.closeTimer >= this.closeDelay) {
                    // 检查是否有敌人在门口
                    var enemyNearby = false;
                    for (var i = 0; i < enemies.length; i++) {
                        var e = enemies[i];
                        var edx = e.x - this.x;
                        var edy = e.y - this.y;
                        if (Math.sqrt(edx * edx + edy * edy) < closeDist) {
                            enemyNearby = true;
                            break;
                        }
                    }
                    if (!enemyNearby) {
                        this.close();
                    }
                }
            } else {
                this.closeTimer = 0;
            }
            
            // 敌人攻击门
            if (!this.isOpen && !this.isDestroyed) {
                for (var j = 0; j < enemies.length; j++) {
                    var enemy = enemies[j];
                    var ex = enemy.x - this.x;
                    var ey = enemy.y - this.y;
                    var enemyDist = Math.sqrt(ex * ex + ey * ey);
                    
                    // 敌人靠近关闭的门会攻击
                    if (enemyDist < 40 && enemy.attackCooldown <= 0) {
                        this.takeDamage(enemy.damage || 5);
                        enemy.attackCooldown = 1.0; // 攻击冷却
                    }
                }
            }
        },

        /**
         * 开门
         */
        open: function() {
            if (this.isDestroyed || this.isLocked) return;
            
            this.isOpen = true;
            this.closeTimer = 0;
            
            // 更新网格（门打开后可通行）
            // 注意：不改变CellType，门仍然是DOOR类型
            
            // 唤醒房间内的敌人
            if (window.EnemyManager && this.roomId >= 0) {
                EnemyManager.wakeUpRoom(this.roomId);
            }
            
            console.log('[Door] 门已打开，房间 ' + this.roomId);
        },

        /**
         * 关门
         */
        close: function() {
            if (this.isDestroyed) return;
            
            this.isOpen = false;
            console.log('[Door] 门已关闭');
        },

        /**
         * 受到伤害
         */
        takeDamage: function(amount) {
            if (this.isDestroyed || this.isOpen) return;
            
            this.hp -= amount;
            this.hitFlash = 0.2;
            this.shakeOffset = 3;
            
            // 播放受击粒子
            if (window.ParticleSystem) {
                ParticleSystem.emit(this.x, this.y, '#aa6633', 4, 80, 0.3);
            }
            
            if (this.hp <= 0) {
                this.destroy();
            }
        },

        /**
         * 门被摧毁
         */
        destroy: function() {
            this.isDestroyed = true;
            this.isOpen = true; // 摧毁后视为永久打开
            
            // 更新网格为空地
            GridSystem.setCell(this.gridX, this.gridY, CellType.CORRIDOR);
            
            // 触发警报
            if (window.EnemyManager) {
                EnemyManager.triggerAlarm(this.x, this.y);
            }
            
            // 摧毁粒子效果
            if (window.ParticleSystem) {
                ParticleSystem.emit(this.x, this.y, '#8b4513', 12, 120, 0.5);
                ParticleSystem.emit(this.x, this.y, '#daa520', 6, 80, 0.4);
            }
            
            console.log('[Door] 门被摧毁！触发警报');
        },

        /**
         * 检查是否阻挡通行
         */
        blocksMovement: function() {
            return !this.isOpen && !this.isDestroyed;
        },

        /**
         * 渲染门
         */
        render: function(ctx, yScale) {
            if (this.isDestroyed) {
                // 渲染残骸
                this._renderDebris(ctx, yScale);
                return;
            }
            
            var screenY = this.y * yScale;
            var shake = this.shakeOffset * (Math.random() - 0.5);
            
            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(this.x + shake, screenY + 10, 20, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            
            if (this.isOpen) {
                // 开门状态 - 门框
                this._renderOpenDoor(ctx, screenY, shake);
            } else {
                // 关门状态
                this._renderClosedDoor(ctx, screenY, shake);
            }
        },

        _renderClosedDoor: function(ctx, screenY, shake) {
            var doorWidth = 50;  // 加大门的尺寸
            var doorHeight = 70;
            
            // 门框
            ctx.fillStyle = '#5a4a3a';
            ctx.fillRect(this.x - doorWidth/2 - 5 + shake, screenY - doorHeight - 5, doorWidth + 10, doorHeight + 10);
            
            // 门板
            if (this.hitFlash > 0) {
                ctx.fillStyle = '#ff6666';
            } else if (this.isLocked) {
                ctx.fillStyle = '#8b0000'; // 锁定状态红色
            } else {
                ctx.fillStyle = '#8b4513'; // 棕色木门
            }
            ctx.fillRect(this.x - doorWidth/2 + shake, screenY - doorHeight, doorWidth, doorHeight);
            
            // 门把手
            ctx.fillStyle = '#daa520';
            ctx.beginPath();
            ctx.arc(this.x + doorWidth/4 + shake, screenY - doorHeight/2, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // 锁定标志
            if (this.isLocked) {
                ctx.fillStyle = '#ff0000';
                ctx.font = 'bold 12px Arial';
                ctx.textAlign = 'center';
                ctx.fillText('🔒', this.x + shake, screenY - doorHeight - 10);
            }
            
            // 血条
            if (this.hp < this.maxHp) {
                var barWidth = doorWidth;
                var barHeight = 4;
                var barX = this.x - doorWidth/2 + shake;
                var barY = screenY - doorHeight - 20;
                
                ctx.fillStyle = 'rgba(0,0,0,0.6)';
                ctx.fillRect(barX, barY, barWidth, barHeight);
                
                var hpPercent = this.hp / this.maxHp;
                ctx.fillStyle = hpPercent > 0.3 ? '#00ff00' : '#ff0000';
                ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);
            }
            
            // 提示文字
            ctx.fillStyle = '#aaa';
            ctx.font = '10px Courier New';
            ctx.textAlign = 'center';
            ctx.fillText('请勿打扰', this.x + shake, screenY - doorHeight/2);
        },

        _renderOpenDoor: function(ctx, screenY, shake) {
            var doorWidth = 40;
            var doorHeight = 60;
            
            // 门框
            ctx.fillStyle = '#5a4a3a';
            ctx.strokeStyle = '#3a2a1a';
            ctx.lineWidth = 3;
            
            // 左门框
            ctx.fillRect(this.x - doorWidth/2 - 8 + shake, screenY - doorHeight, 8, doorHeight);
            // 右门框
            ctx.fillRect(this.x + doorWidth/2 + shake, screenY - doorHeight, 8, doorHeight);
            // 上门框
            ctx.fillRect(this.x - doorWidth/2 - 8 + shake, screenY - doorHeight - 8, doorWidth + 16, 8);
            
            // 打开的门板（透视效果）
            ctx.fillStyle = 'rgba(139, 69, 19, 0.5)';
            ctx.beginPath();
            ctx.moveTo(this.x - doorWidth/2 + shake, screenY - doorHeight);
            ctx.lineTo(this.x - doorWidth/2 - 15 + shake, screenY - doorHeight + 5);
            ctx.lineTo(this.x - doorWidth/2 - 15 + shake, screenY + 5);
            ctx.lineTo(this.x - doorWidth/2 + shake, screenY);
            ctx.closePath();
            ctx.fill();
        },

        _renderDebris: function(ctx, yScale) {
            var screenY = this.y * yScale;
            
            // 散落的木板碎片
            ctx.fillStyle = '#5a3a2a';
            ctx.fillRect(this.x - 15, screenY - 10, 12, 5);
            ctx.fillRect(this.x + 5, screenY - 5, 10, 4);
            ctx.fillRect(this.x - 8, screenY + 2, 8, 3);
            
            // 门把手
            ctx.fillStyle = '#aa8833';
            ctx.beginPath();
            ctx.arc(this.x + 10, screenY - 3, 3, 0, Math.PI * 2);
            ctx.fill();
        },

        /**
         * 获取排序Y值
         */
        getSortY: function() {
            return this.y + this.height / 2;
        }
    };

    // 导出DoorEntity
    window.DoorEntity = DoorEntity;

    /**
     * 门管理器
     */
    window.DoorManager = {
        doors: [],

        init: function() {
            this.doors = [];
        },

        /**
         * 添加门
         */
        add: function(gridX, gridY, isLocked) {
            var door = new DoorEntity(gridX, gridY, isLocked);
            this.doors.push(door);
            return door;
        },

        /**
         * 获取指定位置的门
         */
        getDoorAt: function(gridX, gridY) {
            for (var i = 0; i < this.doors.length; i++) {
                if (this.doors[i].gridX === gridX && this.doors[i].gridY === gridY) {
                    return this.doors[i];
                }
            }
            return null;
        },

        /**
         * 获取世界坐标处的门
         */
        getDoorAtWorld: function(worldX, worldY) {
            if (!window.GridSystem) return null;
            var grid = GridSystem.worldToGrid(worldX, worldY);
            return this.getDoorAt(grid.x, grid.y);
        },

        /**
         * 更新所有门
         */
        update: function(dt, player, enemies) {
            for (var i = 0; i < this.doors.length; i++) {
                this.doors[i].update(dt, player, enemies);
            }
        },

        /**
         * 检查位置是否被门阻挡
         */
        isBlockedByDoor: function(worldX, worldY) {
            for (var i = 0; i < this.doors.length; i++) {
                var door = this.doors[i];
                if (door.blocksMovement()) {
                    var dx = Math.abs(worldX - door.x);
                    var dy = Math.abs(worldY - door.y);
                    if (dx < door.width/2 && dy < door.height/2) {
                        return door;
                    }
                }
            }
            return null;
        },

        /**
         * 获取所有门
         */
        getAll: function() {
            return this.doors;
        },

        /**
         * 获取未被摧毁的门
         */
        getIntact: function() {
            var result = [];
            for (var i = 0; i < this.doors.length; i++) {
                if (!this.doors[i].isDestroyed) {
                    result.push(this.doors[i]);
                }
            }
            return result;
        },

        /**
         * 渲染所有门
         */
        render: function(ctx, yScale) {
            for (var i = 0; i < this.doors.length; i++) {
                this.doors[i].render(ctx, yScale);
            }
        },

        /**
         * 清空所有门
         */
        clear: function() {
            this.doors = [];
        }
    };

    console.log('[DoorManager] 模块加载完成');
})();
