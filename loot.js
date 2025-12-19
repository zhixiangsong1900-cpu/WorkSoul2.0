/**
 * =========================================================
 * 打工魂：阴间电梯 - 掉落物实体
 * =========================================================
 */

(function() {
    'use strict';

    /**
     * 掉落物管理器
     */
    window.LootManager = {
        loots: [],
        sprite: null,

        /**
         * 初始化
         */
        init: function() {
            this.sprite = Assets.get('gold');
            this.loots = [];
        },

        /**
         * 生成掉落物
         * @param {number} x - X坐标
         * @param {number} y - Y坐标
         * @param {number} value - 价值
         * @param {string} type - 类型 ('gold', 'file')
         */
        spawn: function(x, y, value, type) {
            // 添加随机偏移和弹跳效果
            var angle = Math.random() * Math.PI * 2;
            var distance = 20 + Math.random() * 30;
            
            this.loots.push({
                x: x,
                y: y,
                targetX: x + Math.cos(angle) * distance,
                targetY: y + Math.sin(angle) * distance,
                value: value || 1,
                type: type || 'gold',
                radius: 12,
                alive: true,
                // 动画状态
                spawnTime: 0.3,
                scale: 0,
                bobPhase: Math.random() * Math.PI * 2,
                // 被吸取状态
                beingSucked: false,
                suckSpeed: 0
            });
        },

        /**
         * 批量生成掉落物
         */
        spawnMultiple: function(x, y, minCount, maxCount, type) {
            var count = Utils.randomInt(minCount, maxCount);
            for (var i = 0; i < count; i++) {
                this.spawn(x, y, 1, type);
            }
        },

        /**
         * 更新所有掉落物
         */
        update: function(dt, playerX, playerY, isScavenging, scavengeRadius) {
            var collected = 0;

            for (var i = this.loots.length - 1; i >= 0; i--) {
                var loot = this.loots[i];
                if (!loot.alive) {
                    this.loots.splice(i, 1);
                    continue;
                }

                // 生成动画
                if (loot.spawnTime > 0) {
                    loot.spawnTime -= dt;
                    loot.scale = Utils.easeOutQuad(1 - loot.spawnTime / 0.3);
                    
                    // 弹跳到目标位置
                    loot.x = Utils.lerp(loot.x, loot.targetX, dt * 10);
                    loot.y = Utils.lerp(loot.y, loot.targetY, dt * 10);
                } else {
                    loot.scale = 1;

                    // 浮动动画
                    loot.bobPhase += dt * 3;
                    var bobOffset = Math.sin(loot.bobPhase) * 3;

                    // 检测是否在拾取范围内
                    var distToPlayer = Utils.distance(loot.x, loot.y, playerX, playerY);

                    // 玩家静止时启动磁吸
                    if (isScavenging && distToPlayer < scavengeRadius) {
                        loot.beingSucked = true;
                        loot.suckSpeed += CONFIG.PLAYER.SCAVENGE_SPEED * dt * 2;
                    } else if (!isScavenging) {
                        // 玩家移动时停止吸取
                        loot.beingSucked = false;
                        loot.suckSpeed = 0;
                    }

                    // 被吸取时移动向玩家
                    if (loot.beingSucked) {
                        var angle = Utils.angle(loot.x, loot.y, playerX, playerY);
                        loot.x += Math.cos(angle) * loot.suckSpeed * dt;
                        loot.y += Math.sin(angle) * loot.suckSpeed * dt;

                        // 检测是否到达玩家
                        if (distToPlayer < 20) {
                            loot.alive = false;
                            collected += loot.value;

                            // 拾取粒子效果
                            ParticleSystem.emit(loot.x, loot.y, {
                                COUNT: CONFIG.PARTICLES.GOLD_PICKUP.COUNT,
                                SPEED: CONFIG.PARTICLES.GOLD_PICKUP.SPEED,
                                LIFETIME: CONFIG.PARTICLES.GOLD_PICKUP.LIFETIME,
                                SIZE: CONFIG.PARTICLES.GOLD_PICKUP.SIZE,
                                color: CONFIG.COLORS.GOLD
                            });
                        }
                    }
                }
            }

            return collected;
        },

        /**
         * 渲染所有掉落物 (现在由 Game.js Y-Sorting 调用)
         * 保留此方法以供兼容，但实际渲染在 game.js 中
         */
        render: function(ctx) {
            // Y-Sorting 模式下，渲染由 game.js 统一处理
            // 此方法保留为空或用于非 Y-Sorting 模式
        },

        /**
         * 在指定区域随机生成掉落物 (用于 KPI 阶段)
         */
        spawnInArea: function(bounds, count) {
            for (var i = 0; i < count; i++) {
                var x = bounds.X + 50 + Math.random() * (bounds.WIDTH - 100);
                var y = bounds.Y + 50 + Math.random() * (bounds.HEIGHT - 100);
                this.spawn(x, y, Utils.randomInt(1, 3), 'gold');
            }
        },

        /**
         * 清空所有掉落物
         */
        clear: function() {
            this.loots = [];
        },

        /**
         * 获取掉落物数量
         */
        count: function() {
            return this.loots.length;
        }
    };

})();
