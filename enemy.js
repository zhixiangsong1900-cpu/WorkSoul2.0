/**
 * =========================================================
 * 打工魂：阴间电梯 - 敌人实体
 * =========================================================
 * Visual Upgrade: 饼图Boss旋转动画 + KPI弹幕攻击
 */

(function() {
    'use strict';

    // 敌人状态
    window.EnemyState = {
        DORMANT: 'dormant',   // 休眠（未被发现，在未探索房间中）
        ACTIVE: 'active',     // 激活（追击玩家）
        ALERTED: 'alerted'    // 警戒（听到动静）
    };

    /**
     * 敌人管理器
     */
    window.EnemyManager = {
        enemies: [],
        sprites: {},
        
        // Boss 弹幕文字
        kpiTexts: ['KPI', 'DDL', 'Q4', 'OKR', '996', 'PUA'],
        
        // 尸潮状态
        hordeActive: false,
        hordeTimer: 0,
        hordeMultiplier: 1,

        /**
         * 初始化
         */
        init: function() {
            this.sprites = {
                ZOMBIE: Assets.get('zombie'),
                PIE_CHART: Assets.get('pieChart'),
                FILE_MONSTER: Assets.get('fileMonster')
            };
            this.enemies = [];
            this.hordeActive = false;
            this.hordeTimer = 0;
            this.hordeMultiplier = 1;
        },

        /**
         * 生成敌人
         * @param {string} type - 敌人类型
         * @param {number} floorMultiplier - 楼层倍率
         * @param {Object} options - 可选参数 { x, y, state, roomId }
         */
        spawn: function(type, floorMultiplier, options) {
            floorMultiplier = floorMultiplier || 1;
            options = options || {};
            
            var config = CONFIG.ENEMY[type];
            if (!config) {
                console.warn('[EnemyManager] 未知敌人类型:', type);
                return;
            }

            var elevator = CONFIG.ELEVATOR;
            var spawnPos = options.x !== undefined ? { x: options.x, y: options.y } : this._getSpawnPosition(elevator);

            var enemy = {
                type: type,
                x: spawnPos.x,
                y: spawnPos.y,
                hp: config.HP * Math.pow(CONFIG.FLOOR_SCALING.HP_MULTIPLIER, floorMultiplier - 1),
                maxHp: config.HP * Math.pow(CONFIG.FLOOR_SCALING.HP_MULTIPLIER, floorMultiplier - 1),
                speed: config.SPEED * Math.pow(CONFIG.FLOOR_SCALING.SPEED_MULTIPLIER, floorMultiplier - 1),
                damage: config.DAMAGE * Math.pow(CONFIG.FLOOR_SCALING.DAMAGE_MULTIPLIER || 1, floorMultiplier - 1),
                size: config.SIZE,
                radius: config.SIZE / 2,
                score: config.SCORE,
                dropRate: config.DROP_RATE,
                dropAmount: config.DROP_AMOUNT,
                alive: true,
                // 动画状态
                hitFlash: 0,
                angle: 0,
                // ============== 区域触发系统 ==============
                state: options.state || EnemyState.ACTIVE,
                roomId: options.roomId !== undefined ? options.roomId : -1,
                attackCooldown: 0,  // 攻击冷却（用于攻击门）
                // ============== 饼图Boss专属 ==============
                spinAngle: 0,           // 持续旋转角度
                attackTimer: 0,         // 攻击计时器
                attackInterval: 2.5     // 攻击间隔
            };

            this.enemies.push(enemy);
            return enemy;
        },
        
        /**
         * 在房间内预生成休眠敌人
         * @param {Object} room - 房间对象 { x, y, w, h, id, type }
         * @param {number} count - 敌人数量
         */
        preSpawnInRoom: function(room, count) {
            if (!window.GridSystem) return;
            
            var spawnedCount = 0;
            var attempts = 0;
            var maxAttempts = count * 10;
            
            while (spawnedCount < count && attempts < maxAttempts) {
                attempts++;
                
                // 在房间内随机位置
                var gx = room.x + 1 + Math.floor(Math.random() * (room.w - 2));
                var gy = room.y + 1 + Math.floor(Math.random() * (room.h - 2));
                
                // 检查是否可行走
                if (!GridSystem.isWalkable(gx, gy)) continue;
                
                var worldPos = GridSystem.gridToWorld(gx, gy);
                
                // 随机类型
                var types = ['ZOMBIE', 'FILE_MONSTER'];
                var type = types[Math.floor(Math.random() * types.length)];
                
                // 会议室有概率生成Boss
                if (room.type === 'meeting' && Math.random() < 0.2) {
                    type = 'PIE_CHART';
                }
                
                this.spawn(type, 1, {
                    x: worldPos.x,
                    y: worldPos.y,
                    state: EnemyState.DORMANT,
                    roomId: room.id
                });
                
                spawnedCount++;
            }
            
            console.log('[EnemyManager] 在房间 ' + room.id + ' 预生成 ' + spawnedCount + ' 个休眠敌人');
        },
        
        /**
         * 唤醒房间内所有敌人
         * @param {number} roomId - 房间ID
         */
        wakeUpRoom: function(roomId) {
            var wokenCount = 0;
            
            for (var i = 0; i < this.enemies.length; i++) {
                var e = this.enemies[i];
                if (e.roomId === roomId && e.state === EnemyState.DORMANT) {
                    e.state = EnemyState.ACTIVE;
                    wokenCount++;
                }
            }
            
            if (wokenCount > 0) {
                console.log('[EnemyManager] 唤醒房间 ' + roomId + ' 的 ' + wokenCount + ' 个敌人！');
                
                // 播放警报音效/屏幕震动
                if (window.Utils && Utils.screenShake) {
                    Utils.screenShake.trigger(8, 0.3);
                }
            }
        },
        
        /**
         * 触发尸潮（搜刮高价值物品时）
         * @param {number} duration - 持续时间（秒）
         */
        triggerHorde: function(duration) {
            var hordeDuration = duration || (CONFIG.SPAWNING ? CONFIG.SPAWNING.HORDE_DURATION : 10);
            var multiplier = CONFIG.SPAWNING ? CONFIG.SPAWNING.HORDE_MULTIPLIER : 3;
            
            this.hordeActive = true;
            this.hordeTimer = hordeDuration;
            this.hordeMultiplier = multiplier;
            
            console.log('[EnemyManager] 尸潮触发！刷怪倍率 x' + multiplier + '，持续 ' + hordeDuration + ' 秒');
            
            // 视觉效果
            if (window.Utils && Utils.screenShake) {
                Utils.screenShake.trigger(10, 0.5);
            }
        },
        
        /**
         * 触发警报（门被摧毁时）
         * @param {number} x - 警报位置X
         * @param {number} y - 警报位置Y
         */
        triggerAlarm: function(x, y) {
            var boostCount = CONFIG.SPAWNING ? CONFIG.SPAWNING.ALARM_SPAWN_BOOST : 5;
            
            console.log('[EnemyManager] 警报触发！额外生成 ' + boostCount + ' 个敌人');
            
            // 立即在警报位置附近生成敌人
            for (var i = 0; i < boostCount; i++) {
                var angle = (i / boostCount) * Math.PI * 2;
                var dist = 100 + Math.random() * 100;
                var spawnX = x + Math.cos(angle) * dist;
                var spawnY = y + Math.sin(angle) * dist;
                
                this.spawn('ZOMBIE', 1, {
                    x: spawnX,
                    y: spawnY,
                    state: EnemyState.ACTIVE
                });
            }
            
            // 触发短暂尸潮
            this.triggerHorde(5);
        },
        
        /**
         * 获取当前刷怪倍率
         */
        getSpawnMultiplier: function() {
            return this.hordeActive ? this.hordeMultiplier : 1;
        },

        /**
         * 获取边缘生成位置（更多从顶部生成，阻挡玩家向上推进）
         */
        _getSpawnPosition: function(bounds) {
            // 权重：顶部50%、左侧20%、右侧20%、底部10%
            var roll = Math.random();
            var side;
            if (roll < 0.5) {
                side = 0; // 顶部 50%
            } else if (roll < 0.7) {
                side = 2; // 左侧 20%
            } else if (roll < 0.9) {
                side = 3; // 右侧 20%
            } else {
                side = 1; // 底部 10%
            }
            
            var x, y;
            var margin = 50;

            switch (side) {
                case 0: // 顶部（主要生成方向）
                    x = bounds.X + margin + Math.random() * (bounds.WIDTH - margin * 2);
                    y = bounds.Y - 30;
                    break;
                case 1: // 底部（稀少）
                    x = bounds.X + margin + Math.random() * (bounds.WIDTH - margin * 2);
                    y = bounds.Y + bounds.HEIGHT + 30;
                    break;
                case 2: // 左侧
                    x = bounds.X - 30;
                    y = bounds.Y + margin + Math.random() * (bounds.HEIGHT - margin * 2);
                    break;
                case 3: // 右侧
                    x = bounds.X + bounds.WIDTH + 30;
                    y = bounds.Y + margin + Math.random() * (bounds.HEIGHT - margin * 2);
                    break;
            }

            return { x: x, y: y };
        },

        /**
         * 更新所有敌人
         */
        update: function(dt, playerX, playerY) {
            var elevator = CONFIG.ELEVATOR;
            
            // 更新尸潮计时器
            if (this.hordeActive) {
                this.hordeTimer -= dt;
                if (this.hordeTimer <= 0) {
                    this.hordeActive = false;
                    this.hordeMultiplier = 1;
                    console.log('[EnemyManager] 尸潮结束');
                }
            }

            for (var i = this.enemies.length - 1; i >= 0; i--) {
                var e = this.enemies[i];
                if (!e.alive) continue;
                
                // 更新攻击冷却
                if (e.attackCooldown > 0) {
                    e.attackCooldown -= dt;
                }
                
                // 休眠状态的敌人不移动
                if (e.state === EnemyState.DORMANT) {
                    continue;
                }

                // 朝玩家移动
                var angle = Utils.angle(e.x, e.y, playerX, playerY);
                e.angle = angle;
                
                var moveX = Math.cos(angle) * e.speed * dt;
                var moveY = Math.sin(angle) * e.speed * dt;
                
                // 检查门阻挡
                var newX = e.x + moveX;
                var newY = e.y + moveY;
                var blocked = false;
                
                if (window.DoorManager) {
                    var blockingDoor = DoorManager.isBlockedByDoor(newX, newY);
                    if (blockingDoor) {
                        blocked = true;
                        // 敌人停下来攻击门（攻击逻辑在 DoorEntity.update 中处理）
                    }
                }
                
                // 检查墙壁碰撞（程序化关卡模式）
                if (!blocked && window.GridSystem && GridSystem.width > 0) {
                    // 分别检测X和Y方向
                    var canMoveX = this._canEnemyMoveTo(newX, e.y, e.radius);
                    var canMoveY = this._canEnemyMoveTo(e.x, newY, e.radius);
                    
                    if (canMoveX) {
                        e.x = newX;
                    }
                    if (canMoveY) {
                        e.y = newY;
                    }
                } else if (!blocked) {
                    e.x = newX;
                    e.y = newY;
                }

                // 边界限制
                e.x = Utils.clamp(e.x, elevator.X + e.radius, elevator.X + elevator.WIDTH - e.radius);
                e.y = Utils.clamp(e.y, elevator.Y + e.radius, elevator.Y + elevator.HEIGHT - e.radius);

                // 受伤闪烁恢复
                if (e.hitFlash > 0) {
                    e.hitFlash -= dt;
                }

                // ============== 饼图Boss特殊行为 ==============
                if (e.type === 'PIE_CHART') {
                    // 持续旋转
                    e.spinAngle += dt * 2; // 每秒旋转 2 弧度
                    
                    // Boss 弹幕攻击
                    e.attackTimer += dt;
                    if (e.attackTimer >= e.attackInterval) {
                        e.attackTimer = 0;
                        this._bossAttack(e, playerX, playerY);
                    }
                }
            }
        },

        /**
         * 检查敌人是否可以移动到目标位置（墙壁碰撞检测）
         */
        _canEnemyMoveTo: function(newX, newY, radius) {
            if (!window.GridSystem || !GridSystem.width) return true;
            
            var collisionRadius = radius * 0.6; // 敌人碰撞体积较小，可以挤过狭窄区域
            
            // 检查四个方向的碰撞点
            var checkPoints = [
                { x: newX, y: newY },
                { x: newX - collisionRadius, y: newY },
                { x: newX + collisionRadius, y: newY },
                { x: newX, y: newY - collisionRadius },
                { x: newX, y: newY + collisionRadius }
            ];
            
            for (var i = 0; i < checkPoints.length; i++) {
                var point = checkPoints[i];
                var gridPos = GridSystem.worldToGrid(point.x, point.y);
                
                if (!GridSystem.isValidCell(gridPos.x, gridPos.y)) {
                    return false;
                }
                
                if (!GridSystem.isWalkable(gridPos.x, gridPos.y)) {
                    return false;
                }
            }
            
            return true;
        },

        /**
         * Boss 弹幕攻击 - 发射 KPI 文字弹幕
         */
        _bossAttack: function(boss, playerX, playerY) {
            // 向玩家方向发射 3 发弹幕
            var baseAngle = Utils.angle(boss.x, boss.y, playerX, playerY);
            var spread = Math.PI / 6; // 30度扇形

            for (var i = -1; i <= 1; i++) {
                var angle = baseAngle + i * spread;
                var text = Utils.randomChoice(this.kpiTexts);
                
                // 使用 KPI 弹幕系统
                if (window.KPIProjectileManager) {
                    KPIProjectileManager.fire(
                        boss.x,
                        boss.y,
                        angle,
                        200, // 速度
                        text
                    );
                }
            }

            // 屏幕震动
            Utils.screenShake.trigger(5, 0.1);
        },

        /**
         * 对敌人造成伤害
         */
        damage: function(enemy, amount) {
            if (!enemy.alive) return false;

            enemy.hp -= amount;
            enemy.hitFlash = 0.1;

            if (enemy.hp <= 0) {
                enemy.alive = false;
                return true;
            }
            return false;
        },

        /**
         * 检测与玩家的碰撞
         */
        checkPlayerCollision: function(playerX, playerY, playerRadius) {
            for (var i = 0; i < this.enemies.length; i++) {
                var e = this.enemies[i];
                if (!e.alive) continue;

                if (Utils.circleCollision(e.x, e.y, e.radius, playerX, playerY, playerRadius)) {
                    return e;
                }
            }
            return null;
        },

        /**
         * 获取最近的敌人
         */
        getNearest: function(x, y) {
            var nearest = null;
            var nearestDist = Infinity;

            for (var i = 0; i < this.enemies.length; i++) {
                var e = this.enemies[i];
                if (!e.alive) continue;

                var dist = Utils.distance(x, y, e.x, e.y);
                if (dist < nearestDist) {
                    nearestDist = dist;
                    nearest = e;
                }
            }

            return nearest;
        },

        /**
         * 移除死亡敌人并返回掉落信息
         */
        removeDeadAndGetDrops: function() {
            var drops = [];

            for (var i = this.enemies.length - 1; i >= 0; i--) {
                var e = this.enemies[i];
                if (!e.alive) {
                    if (Math.random() < e.dropRate) {
                        drops.push({
                            x: e.x,
                            y: e.y,
                            minAmount: e.dropAmount[0],
                            maxAmount: e.dropAmount[1],
                            score: e.score
                        });
                    }

                    var color = CONFIG.COLORS.ENEMY_ZOMBIE;
                    if (e.type === 'PIE_CHART') color = CONFIG.COLORS.ENEMY_PIE;
                    if (e.type === 'FILE_MONSTER') color = CONFIG.COLORS.ENEMY_FILE;

                    ParticleSystem.emit(e.x, e.y, {
                        COUNT: CONFIG.PARTICLES.ENEMY_DEATH.COUNT,
                        SPEED: CONFIG.PARTICLES.ENEMY_DEATH.SPEED,
                        LIFETIME: CONFIG.PARTICLES.ENEMY_DEATH.LIFETIME,
                        SIZE: CONFIG.PARTICLES.ENEMY_DEATH.SIZE,
                        color: color
                    });

                    this.enemies.splice(i, 1);
                }
            }

            return drops;
        },

        /**
         * 渲染所有敌人 (现在由 Game.js Y-Sorting 调用)
         * 保留此方法以供兼容
         */
        render: function(ctx) {
            // Y-Sorting 模式下，渲染由 game.js 统一处理
        },

        /**
         * 渲染血条
         */
        _renderHealthBar: function(ctx, enemy) {
            var barWidth = enemy.size * 1.5;
            var barHeight = 6;
            var x = enemy.x - barWidth / 2;
            var y = enemy.y - enemy.radius - 15;

            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.fillRect(x, y, barWidth, barHeight);

            var hpPercent = enemy.hp / enemy.maxHp;
            ctx.fillStyle = hpPercent > 0.3 ? '#00ff00' : '#ff0000';
            ctx.fillRect(x, y, barWidth * hpPercent, barHeight);

            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, y, barWidth, barHeight);
        },

        /**
         * 清空所有敌人
         */
        clear: function() {
            this.enemies = [];
        },

        /**
         * 获取活着的敌人数量
         */
        count: function() {
            var count = 0;
            for (var i = 0; i < this.enemies.length; i++) {
                if (this.enemies[i].alive) count++;
            }
            return count;
        },

        /**
         * 获取所有活着的敌人
         */
        getAlive: function() {
            return this.enemies.filter(function(e) { return e.alive; });
        }
    };

    /**
     * ============== KPI 弹幕管理器 ==============
     * Boss 发射的文字弹幕
     */
    window.KPIProjectileManager = {
        projectiles: [],

        /**
         * 发射 KPI 弹幕
         */
        fire: function(x, y, angle, speed, text) {
            this.projectiles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                text: text,
                angle: angle,
                lifetime: 5,
                alive: true
            });
        },

        /**
         * 更新弹幕
         */
        update: function(dt) {
            var elevator = CONFIG.ELEVATOR;

            for (var i = this.projectiles.length - 1; i >= 0; i--) {
                var p = this.projectiles[i];
                
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.lifetime -= dt;

                // 边界检测
                if (p.x < elevator.X - 50 || p.x > elevator.X + elevator.WIDTH + 50 ||
                    p.y < elevator.Y - 50 || p.y > elevator.Y + elevator.HEIGHT + 50 ||
                    p.lifetime <= 0) {
                    p.alive = false;
                }

                if (!p.alive) {
                    this.projectiles.splice(i, 1);
                }
            }
        },

        /**
         * 检测与玩家碰撞
         */
        checkPlayerCollision: function(playerX, playerY, playerRadius) {
            for (var i = this.projectiles.length - 1; i >= 0; i--) {
                var p = this.projectiles[i];
                if (!p.alive) continue;

                if (Utils.circleCollision(p.x, p.y, 20, playerX, playerY, playerRadius)) {
                    p.alive = false;
                    return true;
                }
            }
            return false;
        },

        /**
         * 渲染弹幕
         */
        render: function(ctx) {
            ctx.save();
            ctx.font = 'bold 16px "Courier New", monospace';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';

            for (var i = 0; i < this.projectiles.length; i++) {
                var p = this.projectiles[i];
                
                // 矩形弹幕背景
                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.angle);
                
                // 弹幕背景 (矩形)
                ctx.fillStyle = '#ff4444';
                ctx.fillRect(-30, -12, 60, 24);
                
                // 边框
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 2;
                ctx.strokeRect(-30, -12, 60, 24);
                
                // 文字
                ctx.fillStyle = '#fff';
                ctx.rotate(-p.angle); // 文字保持正向
                ctx.fillText(p.text, 0, 0);
                
                ctx.restore();
            }
            
            ctx.restore();
        },

        /**
         * 清空弹幕
         */
        clear: function() {
            this.projectiles = [];
        }
    };

})();
