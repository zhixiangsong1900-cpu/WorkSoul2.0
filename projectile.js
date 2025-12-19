/**
 * =========================================================
 * 打工魂：阴间电梯 - 子弹实体
 * =========================================================
 */

(function() {
    'use strict';

    /**
     * 子弹管理器
     */
    window.ProjectileManager = {
        projectiles: [],
        sprite: null,

        /**
         * 初始化
         */
        init: function() {
            this.sprite = Assets.get('bullet');
            this.projectiles = [];
        },

        // 激光特效列表
        lasers: [],
        
        /**
         * 发射子弹
         * @param {number} x - 起始X坐标
         * @param {number} y - 起始Y坐标
         * @param {number} targetX - 目标X坐标
         * @param {number} targetY - 目标Y坐标
         * @param {number} speed - 速度
         * @param {number} damage - 伤害
         */
        fire: function(x, y, targetX, targetY, speed, damage) {
            var angle = Utils.angle(x, y, targetX, targetY);
            
            this.projectiles.push({
                x: x,
                y: y,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                damage: damage || CONFIG.PLAYER.BULLET_DAMAGE,
                radius: 8,
                alive: true,
                type: 'normal',
                color: '#00ff00'
            });
        },
        
        /**
         * 高级发射（支持不同类型子弹）
         */
        fireAdvanced: function(x, y, vx, vy, damage, size, color, type, explosionRadius) {
            this.projectiles.push({
                x: x,
                y: y,
                vx: vx,
                vy: vy,
                damage: damage || CONFIG.PLAYER.BULLET_DAMAGE,
                radius: size || 8,
                alive: true,
                type: type || 'normal',
                color: color || '#00ff00',
                explosionRadius: explosionRadius || 0,
                traveled: 0
            });
        },
        
        /**
         * 添加激光特效
         */
        addLaser: function(x, y, angle, range, width, color, duration) {
            this.lasers.push({
                x: x,
                y: y,
                angle: angle,
                range: range,
                width: width,
                color: color,
                duration: duration,
                time: 0
            });
        },

        /**
         * 更新所有子弹
         */
        update: function(dt) {
            var elevator = CONFIG.ELEVATOR;

            // 更新激光
            for (var l = this.lasers.length - 1; l >= 0; l--) {
                this.lasers[l].time += dt;
                if (this.lasers[l].time >= this.lasers[l].duration) {
                    this.lasers.splice(l, 1);
                }
            }

            // 更新子弹
            for (var i = this.projectiles.length - 1; i >= 0; i--) {
                var p = this.projectiles[i];
                
                // 移动
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                
                // 追踪移动距离
                if (p.traveled !== undefined) {
                    p.traveled += Math.sqrt(p.vx * p.vx + p.vy * p.vy) * dt;
                }

                // 边界检测
                if (p.x < elevator.X || p.x > elevator.X + elevator.WIDTH ||
                    p.y < elevator.Y || p.y > elevator.Y + elevator.HEIGHT) {
                    // 爆炸物在边界触发爆炸
                    if (p.type === 'explosive' && p.explosionRadius > 0) {
                        this._triggerExplosion(p);
                    }
                    p.alive = false;
                }

                // 移除死亡子弹
                if (!p.alive) {
                    this.projectiles.splice(i, 1);
                }
            }
        },
        
        /**
         * 触发爆炸
         */
        _triggerExplosion: function(p) {
            if (!window.EnemyManager) return;
            
            var radius = p.explosionRadius;
            
            // 对范围内敌人造成伤害
            for (var i = 0; i < EnemyManager.enemies.length; i++) {
                var e = EnemyManager.enemies[i];
                if (!e.alive) continue;
                
                var dx = e.x - p.x;
                var dy = e.y - p.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < radius) {
                    // 伤害随距离衰减
                    var damageMultiplier = 1 - (dist / radius) * 0.5;
                    e.takeDamage(Math.floor(p.damage * damageMultiplier));
                }
            }
            
            // 爆炸粒子效果
            if (window.ParticleSystem) {
                ParticleSystem.emit(p.x, p.y, {
                    COUNT: 20,
                    SPEED: 200,
                    LIFETIME: 0.5,
                    SIZE: 8,
                    color: '#ff6600'
                });
            }
        },

        /**
         * 渲染所有子弹
         */
        render: function(ctx) {
            // 渲染激光
            for (var l = this.lasers.length - 1; l >= 0; l--) {
                var laser = this.lasers[l];
                var alpha = 1 - laser.time / laser.duration;
                
                ctx.save();
                ctx.globalAlpha = alpha;
                ctx.strokeStyle = laser.color;
                ctx.lineWidth = laser.width;
                ctx.lineCap = 'round';
                ctx.shadowColor = laser.color;
                ctx.shadowBlur = 10;
                
                ctx.beginPath();
                ctx.moveTo(laser.x, laser.y);
                ctx.lineTo(
                    laser.x + Math.cos(laser.angle) * laser.range,
                    laser.y + Math.sin(laser.angle) * laser.range
                );
                ctx.stroke();
                ctx.restore();
            }
            
            // 渲染子弹
            for (var i = 0; i < this.projectiles.length; i++) {
                var p = this.projectiles[i];
                
                ctx.save();
                
                if (p.type === 'explosive') {
                    // 爆炸物 - 闪烁效果
                    ctx.fillStyle = p.color || '#ff6600';
                    ctx.shadowColor = p.color || '#ff6600';
                    ctx.shadowBlur = 15;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    ctx.fill();
                    
                    // 内圈
                    ctx.fillStyle = '#ffff00';
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius * 0.5, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    // 普通/散射子弹
                    ctx.fillStyle = p.color || CONFIG.COLORS.BULLET;
                    ctx.shadowColor = p.color || '#00ff00';
                    ctx.shadowBlur = 8;
                    ctx.beginPath();
                    ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
                    ctx.fill();
                }
                
                ctx.restore();
            }
        },

        /**
         * 检测与敌人的碰撞
         * @param {Array} enemies - 敌人数组
         * @returns {Array} 命中信息 [{projectile, enemy}]
         */
        checkCollisions: function(enemies) {
            var hits = [];
            var self = this;

            for (var i = this.projectiles.length - 1; i >= 0; i--) {
                var p = this.projectiles[i];
                if (!p.alive) continue;

                for (var j = 0; j < enemies.length; j++) {
                    var e = enemies[j];
                    if (!e.alive) continue;

                    // 圆形碰撞检测
                    if (Utils.circleCollision(p.x, p.y, p.radius, e.x, e.y, e.radius)) {
                        hits.push({ projectile: p, enemy: e });
                        
                        // 爆炸物触发爆炸
                        if (p.type === 'explosive' && p.explosionRadius > 0) {
                            self._triggerExplosion(p);
                        }
                        
                        p.alive = false;

                        // 命中粒子效果
                        var particleColor = p.color || '#00ff00';
                        ParticleSystem.emit(p.x, p.y, {
                            COUNT: CONFIG.PARTICLES.BULLET_HIT.COUNT,
                            SPEED: CONFIG.PARTICLES.BULLET_HIT.SPEED,
                            LIFETIME: CONFIG.PARTICLES.BULLET_HIT.LIFETIME,
                            SIZE: CONFIG.PARTICLES.BULLET_HIT.SIZE,
                            color: particleColor
                        });

                        break; // 一颗子弹只能打中一个敌人
                    }
                }
            }

            return hits;
        },

        /**
         * 清空所有子弹
         */
        clear: function() {
            this.projectiles = [];
        },

        /**
         * 获取子弹数量
         */
        count: function() {
            return this.projectiles.length;
        }
    };

})();
