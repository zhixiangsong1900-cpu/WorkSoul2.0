/**
 * =========================================================
 * 打工魂：阴间电梯 - 玩家实体
 * =========================================================
 */

(function() {
    'use strict';

    /**
     * 玩家控制器
     */
    window.Player = {
        // 位置
        x: 0,
        y: 0,
        
        // 属性
        hp: 100,
        maxHp: 100,
        speed: 320,
        size: 40,
        radius: 20,
        
        // 射击
        fireTimer: 0,
        fireRate: 0.18,
        
        // 状态
        isMoving: false,
        isScavenging: false,
        scavengeRadius: 150,
        scavengeTimer: 0,
        
        // 无敌时间
        invincibleTimer: 0,
        
        // 精灵
        sprite: null,

        /**
         * 初始化玩家
         */
        init: function() {
            this.sprite = Assets.get('player');
            this.reset();
        },

        /**
         * 重置玩家状态
         */
        reset: function() {
            var elevator = CONFIG.ELEVATOR;
            this.x = elevator.X + elevator.WIDTH / 2;
            this.y = elevator.Y + elevator.HEIGHT / 2;
            
            this.hp = CONFIG.PLAYER.HP;
            this.maxHp = CONFIG.PLAYER.HP;
            this.speed = CONFIG.PLAYER.SPEED;
            this.size = CONFIG.PLAYER.SIZE;
            this.radius = this.size / 2;
            this.fireRate = CONFIG.PLAYER.FIRE_RATE;
            this.scavengeRadius = CONFIG.PLAYER.SCAVENGE_RADIUS;
            
            this.fireTimer = 0;
            this.invincibleTimer = 0;
            this.invincibleTime = 0;  // BUFF 无敌时间
            this.scavengeTimer = 0;
            this.isMoving = false;
            this.isScavenging = false;
            this.shield = 0;  // 护盾值
        },
        
        /**
         * 护盾吸收特效
         */
        _showShieldEffect: function() {
            if (window.ParticleSystem) {
                ParticleSystem.emit(this.x, this.y, {
                    COUNT: 10,
                    SPEED: 100,
                    LIFETIME: 0.3,
                    SIZE: 6,
                    color: '#74b9ff'
                });
            }
        },

        /**
         * 更新玩家状态
         */
        update: function(dt) {
            var elevator = CONFIG.ELEVATOR;
            
            // 自动脱困检测：如果玩家在不可行走区域，自动脱困
            if (window.Game && Game.useProceduralLevel && window.GridSystem && GridSystem.width > 0) {
                var gridPos = GridSystem.worldToGrid(this.x, this.y);
                if (GridSystem.isValidCell(gridPos.x, gridPos.y) && !GridSystem.isWalkable(gridPos.x, gridPos.y)) {
                    console.warn('[Player] 检测到卡在墙里，自动脱困');
                    this.unstuck();
                }
            }

            // 读取输入
            this.isMoving = Input.isActive && Input.magnitude > 0.1;
            this.isScavenging = !this.isMoving;
            
            // 调试日志（每秒输出一次）
            if (!this._debugTimer) this._debugTimer = 0;
            this._debugTimer += dt;
            if (this._debugTimer > 2) {
                this._debugTimer = 0;
                console.log('[Player] Input状态 - isActive:', Input.isActive, 'magnitude:', Input.magnitude, 'vector:', Input.vector.x.toFixed(2), Input.vector.y.toFixed(2));
            }

            // 移动
            if (this.isMoving) {
                var moveX = Input.vector.x * this.speed * dt;
                var moveY = Input.vector.y * this.speed * dt;
                
                // 尝试移动并检测碰撞
                var newX = this.x + moveX;
                var newY = this.y + moveY;
                
                // 使用程序化关卡系统时，检查墙壁碰撞
                if (window.Game && Game.useProceduralLevel && window.GridSystem) {
                    // 分开检测X和Y方向，实现滑墙效果
                    var canMoveX = this._canMoveTo(newX, this.y);
                    var canMoveY = this._canMoveTo(this.x, newY);
                    
                    if (canMoveX) {
                        this.x = newX;
                    }
                    if (canMoveY) {
                        this.y = newY;
                    }
                    
                    // 检查门碰撞
                    if (window.DoorManager) {
                        if (DoorManager.isBlockedByDoor(this.x, this.y, this.radius)) {
                            // 回退移动
                            if (!canMoveX) this.x -= moveX * 0.5;
                            if (!canMoveY) this.y -= moveY * 0.5;
                        }
                    }
                } else {
                    // 传统模式：直接移动
                    this.x = newX;
                    this.y = newY;
                }
                
                // 边界限制
                this.x = Utils.clamp(this.x, elevator.X + this.radius, 
                                     elevator.X + elevator.WIDTH - this.radius);
                this.y = Utils.clamp(this.y, elevator.Y + this.radius, 
                                     elevator.Y + elevator.HEIGHT - this.radius);
            }

            // 搜刮计时器 (用于UI显示)
            if (this.isScavenging) {
                this.scavengeTimer += dt;
            } else {
                this.scavengeTimer = 0;
            }

            // 射击冷却
            if (this.fireTimer > 0) {
                this.fireTimer -= dt;
            }

            // 无敌时间
            if (this.invincibleTimer > 0) {
                this.invincibleTimer -= dt;
            }
            
            // BUFF 无敌时间
            if (this.invincibleTime && this.invincibleTime > 0) {
                this.invincibleTime -= dt;
            }
        },

        /**
         * 自动射击最近敌人
         */
        autoFire: function() {
            // 始终自动射击（无论移动或静止）
            if (this.fireTimer > 0) return;

            // 找到最近的敌人
            var target = EnemyManager.getNearest(this.x, this.y);
            if (!target) return;

            // 计算角度
            var dx = target.x - this.x;
            var dy = target.y - this.y;
            var angle = Math.atan2(dy, dx);
            
            // 使用武器系统发射
            if (window.WeaponSystem) {
                var weapon = WeaponSystem.getCurrent();
                var bullets = WeaponSystem.fire(this.x, this.y, angle);
                
                // 添加 BUFF 攻击加成
                var attackBonus = 0;
                if (window.LootSystem) {
                    attackBonus = LootSystem.getBuffBonus('attack');
                }
                
                // 处理不同类型的子弹
                for (var i = 0; i < bullets.length; i++) {
                    var b = bullets[i];
                    var totalDamage = (b.damage || CONFIG.PLAYER.BULLET_DAMAGE) + attackBonus;
                    
                    if (b.type === 'melee') {
                        // 近战攻击 - 立即判定范围内敌人
                        this._meleeAttack(b, totalDamage);
                    } else if (b.type === 'laser') {
                        // 激光 - 持续射线
                        this._laserAttack(b, totalDamage);
                    } else {
                        // 普通/散射/爆炸子弹
                        ProjectileManager.fireAdvanced(
                            b.x, b.y, 
                            b.vx, b.vy,
                            totalDamage,
                            b.size || 5,
                            b.color || '#00ff00',
                            b.type,
                            b.explosionRadius
                        );
                    }
                }
                
                this.fireTimer = weapon.fireRate || this.fireRate;
            } else {
                // 备用：原始射击方式
                ProjectileManager.fire(
                    this.x, 
                    this.y, 
                    target.x, 
                    target.y,
                    CONFIG.PLAYER.BULLET_SPEED,
                    CONFIG.PLAYER.BULLET_DAMAGE
                );
                this.fireTimer = this.fireRate;
            }
        },
        
        /**
         * 近战攻击
         */
        _meleeAttack: function(bullet, damage) {
            if (!window.EnemyManager) return;
            
            var halfAngle = (bullet.attackAngle || Math.PI / 2) / 2;
            var range = bullet.range || 100;
            
            for (var i = 0; i < EnemyManager.enemies.length; i++) {
                var e = EnemyManager.enemies[i];
                if (!e.alive) continue;
                
                var dx = e.x - this.x;
                var dy = e.y - this.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist <= range) {
                    var enemyAngle = Math.atan2(dy, dx);
                    var angleDiff = Math.abs(enemyAngle - bullet.angle);
                    if (angleDiff > Math.PI) angleDiff = 2 * Math.PI - angleDiff;
                    
                    if (angleDiff <= halfAngle) {
                        e.takeDamage(damage);
                        // 击退效果
                        if (bullet.knockback) {
                            var pushX = (dx / dist) * bullet.knockback;
                            var pushY = (dy / dist) * bullet.knockback;
                            e.x += pushX;
                            e.y += pushY;
                        }
                    }
                }
            }
            
            // 显示挥砍特效
            this._showMeleeEffect(bullet);
        },
        
        /**
         * 激光攻击
         */
        _laserAttack: function(bullet, damage) {
            if (!window.EnemyManager) return;
            
            var range = bullet.range || 500;
            var cosA = Math.cos(bullet.angle);
            var sinA = Math.sin(bullet.angle);
            
            for (var i = 0; i < EnemyManager.enemies.length; i++) {
                var e = EnemyManager.enemies[i];
                if (!e.alive) continue;
                
                // 点到线段的距离
                var dx = e.x - this.x;
                var dy = e.y - this.y;
                var proj = dx * cosA + dy * sinA;
                
                if (proj > 0 && proj < range) {
                    var perpDist = Math.abs(dx * sinA - dy * cosA);
                    if (perpDist < (bullet.width || 10) / 2 + e.radius) {
                        e.takeDamage(damage);
                    }
                }
            }
            
            // 显示激光特效
            this._showLaserEffect(bullet);
        },
        
        /**
         * 显示近战特效
         */
        _showMeleeEffect: function(bullet) {
            if (!window.ParticleManager) return;
            var color = bullet.color || '#ff6600';
            for (var i = 0; i < 8; i++) {
                var a = bullet.angle - 0.5 + Math.random();
                var dist = 30 + Math.random() * 50;
                ParticleManager.emit(
                    this.x + Math.cos(a) * dist,
                    this.y + Math.sin(a) * dist,
                    color, 3, 0.3
                );
            }
        },
        
        /**
         * 显示激光特效
         */
        _showLaserEffect: function(bullet) {
            // 激光通过 ProjectileManager 渲染
            if (window.ProjectileManager && ProjectileManager.addLaser) {
                ProjectileManager.addLaser(
                    this.x, this.y,
                    bullet.angle,
                    bullet.range || 500,
                    bullet.width || 6,
                    bullet.color || '#ff0000',
                    0.1
                );
            }
        },

        /**
         * 受到伤害
         */
        takeDamage: function(amount) {
            // 无敌期间不受伤害
            if (this.invincibleTimer > 0) return false;
            if (this.invincibleTime && this.invincibleTime > 0) return false;
            if (CONFIG.DEBUG.INVINCIBLE) return false;

            var damage = amount;
            
            // 护盾吸收伤害
            if (this.shield && this.shield > 0) {
                if (this.shield >= damage) {
                    this.shield -= damage;
                    damage = 0;
                    // 护盾吸收特效
                    this._showShieldEffect();
                } else {
                    damage -= this.shield;
                    this.shield = 0;
                }
            }
            
            if (damage > 0) {
                this.hp -= damage;
            }
            
            this.invincibleTimer = CONFIG.PLAYER.INVINCIBLE_TIME;

            // 屏幕震动
            Utils.screenShake.trigger(8, 0.15);

            if (this.hp <= 0) {
                this.hp = 0;
                return true; // 死亡
            }
            return false;
        },

        /**
         * 恢复生命
         */
        heal: function(amount) {
            this.hp = Math.min(this.hp + amount, this.maxHp);
        },

        /**
         * 是否存活
         */
        isAlive: function() {
            return this.hp > 0;
        },

        /**
         * 渲染玩家
         */
        render: function(ctx) {
            var sprite = this.sprite;
            var size = this.size * 2;

            // 无敌闪烁效果
            if (this.invincibleTimer > 0) {
                ctx.globalAlpha = 0.5 + Math.sin(this.invincibleTimer * 30) * 0.3;
            }

            // 搜刮范围圈
            if (this.isScavenging) {
                this._renderScavengeRadius(ctx);
            }

            // 绘制玩家
            if (sprite) {
                ctx.drawImage(
                    sprite, 
                    this.x - size/2, 
                    this.y - size/2, 
                    size, 
                    size
                );
            } else {
                // 回退绘制
                ctx.fillStyle = CONFIG.COLORS.PLAYER;
                ctx.beginPath();
                ctx.arc(this.x, this.y, this.radius, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.globalAlpha = 1;
        },

        /**
         * 渲染搜刮范围圈 (Matrix 绿色风格)
         */
        _renderScavengeRadius: function(ctx) {
            // 脉冲动画
            var pulse = 0.8 + Math.sin(this.scavengeTimer * 5) * 0.2;
            var radius = this.scavengeRadius * pulse;

            // 外圈 - 霓虹绿
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 3;
            ctx.globalAlpha = 0.7;
            ctx.shadowColor = '#00ff00';
            ctx.shadowBlur = 15;
            ctx.beginPath();
            ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;

            // 填充 - 绿色
            ctx.fillStyle = 'rgba(0, 255, 0, 0.1)';
            ctx.globalAlpha = 0.2;
            ctx.beginPath();
            ctx.arc(this.x, this.y, radius, 0, Math.PI * 2);
            ctx.fill();

            ctx.globalAlpha = 1;

            // 吸取粒子效果 - 绿色
            if (this.scavengeTimer > 0) {
                var particleCount = 4;
                for (var i = 0; i < particleCount; i++) {
                    var angle = (this.scavengeTimer * 2 + i * Math.PI * 2 / particleCount) % (Math.PI * 2);
                    var dist = radius * (0.3 + Math.sin(this.scavengeTimer * 3 + i) * 0.2);
                    var px = this.x + Math.cos(angle) * dist;
                    var py = this.y + Math.sin(angle) * dist;

                    ctx.fillStyle = '#00ff00';
                    ctx.shadowColor = '#00ff00';
                    ctx.shadowBlur = 8;
                    ctx.globalAlpha = 0.8;
                    ctx.beginPath();
                    ctx.arc(px, py, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
                ctx.shadowBlur = 0;
                ctx.globalAlpha = 1;
            }
        },

        /**
         * 更新UI显示
         */
        updateUI: function() {
            // 血条
            var hpPercent = (this.hp / this.maxHp) * 100;
            document.getElementById('hp-bar-fill').style.width = hpPercent + '%';
            document.getElementById('hp-text').textContent = 
                Math.ceil(this.hp) + '/' + this.maxHp;

            // 血条颜色 (绿色主题)
            var hpBar = document.getElementById('hp-bar-fill');
            if (hpPercent > 50) {
                hpBar.style.background = 'linear-gradient(to bottom, #00ff00, #008800)';
            } else if (hpPercent > 25) {
                hpBar.style.background = 'linear-gradient(to bottom, #ffff00, #888800)';
            } else {
                hpBar.style.background = 'linear-gradient(to bottom, #ff0000, #880000)';
            }

            // 搜刮指示器 - 只在范围内有金币时显示
            var scavengeIndicator = document.getElementById('scavenge-indicator');
            var scavengeFill = document.getElementById('scavenge-fill');
            var hasLootNearby = this._hasLootInRange();
            
            if (this.isScavenging && hasLootNearby) {
                scavengeIndicator.classList.remove('hidden');
                var progress = Math.min(this.scavengeTimer / 0.5, 1) * 100;
                scavengeFill.style.width = progress + '%';
            } else {
                scavengeIndicator.classList.add('hidden');
                scavengeFill.style.width = '0%';
            }
        },
        
        /**
         * 检查是否有金币在吸取范围内
         */
        _hasLootInRange: function() {
            if (!window.LootManager) return false;
            var loots = LootManager.loots;
            if (!loots || loots.length === 0) return false;
            
            for (var i = 0; i < loots.length; i++) {
                var loot = loots[i];
                if (!loot.alive) continue;
                
                var dx = loot.x - this.x;
                var dy = loot.y - this.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < this.scavengeRadius) {
                    return true;
                }
            }
            return false;
        },

        /**
         * 检查目标位置是否可以移动（墙壁碰撞检测）
         */
        _canMoveTo: function(newX, newY) {
            if (!window.GridSystem || !GridSystem.width) return true;
            
            // 缩小碰撞半径，让玩家更容易通过狭窄区域
            var collisionRadius = this.radius * 0.5;
            
            // 只检查中心和四个主要方向的碰撞点（简化检测）
            var checkPoints = [
                { x: newX, y: newY },                           // 中心
                { x: newX - collisionRadius, y: newY },         // 左
                { x: newX + collisionRadius, y: newY },         // 右
                { x: newX, y: newY - collisionRadius },         // 上
                { x: newX, y: newY + collisionRadius }          // 下
            ];
            
            for (var i = 0; i < checkPoints.length; i++) {
                var point = checkPoints[i];
                var gridPos = GridSystem.worldToGrid(point.x, point.y);
                
                if (!GridSystem.isValidCell(gridPos.x, gridPos.y)) {
                    return false; // 超出地图范围
                }
                
                if (!GridSystem.isWalkable(gridPos.x, gridPos.y)) {
                    return false; // 遇到墙壁
                }
            }
            
            return true;
        },

        /**
         * 设置玩家位置（用于程序化关卡的出生点）
         */
        setPosition: function(x, y) {
            // 验证出生点是否有效
            if (window.GridSystem && GridSystem.width > 0) {
                var gridPos = GridSystem.worldToGrid(x, y);
                
                // 如果出生点无效，尝试寻找附近的有效位置
                if (!GridSystem.isValidCell(gridPos.x, gridPos.y) || 
                    !GridSystem.isWalkable(gridPos.x, gridPos.y)) {
                    console.warn('[Player] 出生点无效，尝试寻找附近有效位置');
                    
                    // 在周围搜索有效位置
                    var found = false;
                    for (var radius = 1; radius <= 5 && !found; radius++) {
                        for (var dx = -radius; dx <= radius && !found; dx++) {
                            for (var dy = -radius; dy <= radius && !found; dy++) {
                                var checkX = gridPos.x + dx;
                                var checkY = gridPos.y + dy;
                                if (GridSystem.isValidCell(checkX, checkY) && 
                                    GridSystem.isWalkable(checkX, checkY)) {
                                    var newPos = GridSystem.gridToWorld(checkX, checkY);
                                    x = newPos.x;
                                    y = newPos.y;
                                    found = true;
                                    console.log('[Player] 找到有效出生点:', x, y);
                                }
                            }
                        }
                    }
                }
            }
            
            this.x = x;
            this.y = y;
        },

        /**
         * 强制脱离卡住状态
         */
        unstuck: function() {
            if (!window.GridSystem || !GridSystem.width) return;
            
            var gridPos = GridSystem.worldToGrid(this.x, this.y);
            
            // 如果当前位置无效，寻找最近的有效位置
            if (!GridSystem.isWalkable(gridPos.x, gridPos.y)) {
                for (var radius = 1; radius <= 10; radius++) {
                    for (var dx = -radius; dx <= radius; dx++) {
                        for (var dy = -radius; dy <= radius; dy++) {
                            var checkX = gridPos.x + dx;
                            var checkY = gridPos.y + dy;
                            if (GridSystem.isValidCell(checkX, checkY) && 
                                GridSystem.isWalkable(checkX, checkY)) {
                                var newPos = GridSystem.gridToWorld(checkX, checkY);
                                this.x = newPos.x;
                                this.y = newPos.y;
                                console.log('[Player] 脱离卡住，移动到:', this.x, this.y);
                                return;
                            }
                        }
                    }
                }
            }
        }
    };

})();
