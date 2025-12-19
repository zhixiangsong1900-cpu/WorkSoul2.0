/**
 * =========================================================
 * 打工魂：阴间电梯 - 工具函数库
 * =========================================================
 */

(function() {
    'use strict';

    window.Utils = {
        /**
         * 计算两点间距离
         */
        distance: function(x1, y1, x2, y2) {
            var dx = x2 - x1;
            var dy = y2 - y1;
            return Math.sqrt(dx * dx + dy * dy);
        },

        /**
         * 计算两点间角度 (弧度)
         */
        angle: function(x1, y1, x2, y2) {
            return Math.atan2(y2 - y1, x2 - x1);
        },

        /**
         * 归一化向量
         */
        normalize: function(x, y) {
            var len = Math.sqrt(x * x + y * y);
            if (len === 0) return { x: 0, y: 0 };
            return { x: x / len, y: y / len };
        },

        /**
         * 限制值在范围内
         */
        clamp: function(value, min, max) {
            return Math.max(min, Math.min(max, value));
        },

        /**
         * 随机范围整数
         */
        randomInt: function(min, max) {
            return Math.floor(Math.random() * (max - min + 1)) + min;
        },

        /**
         * 随机范围浮点数
         */
        randomFloat: function(min, max) {
            return Math.random() * (max - min) + min;
        },

        /**
         * 随机选择数组元素
         */
        randomChoice: function(array) {
            return array[Math.floor(Math.random() * array.length)];
        },

        /**
         * 线性插值
         */
        lerp: function(a, b, t) {
            return a + (b - a) * t;
        },

        /**
         * 缓动函数 - easeOutQuad
         */
        easeOutQuad: function(t) {
            return t * (2 - t);
        },

        /**
         * 缓动函数 - easeInOutQuad
         */
        easeInOutQuad: function(t) {
            return t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;
        },

        /**
         * 检测圆形碰撞
         */
        circleCollision: function(x1, y1, r1, x2, y2, r2) {
            var dist = this.distance(x1, y1, x2, y2);
            return dist < (r1 + r2);
        },

        /**
         * 检测点是否在矩形内
         */
        pointInRect: function(px, py, rx, ry, rw, rh) {
            return px >= rx && px <= rx + rw && py >= ry && py <= ry + rh;
        },

        /**
         * 格式化时间 (秒 -> MM:SS)
         */
        formatTime: function(seconds) {
            var mins = Math.floor(seconds / 60);
            var secs = Math.floor(seconds % 60);
            return (mins < 10 ? '0' : '') + mins + ':' + (secs < 10 ? '0' : '') + secs;
        },

        /**
         * 创建对象池
         */
        createPool: function(createFn, initialSize) {
            var pool = [];
            var active = [];

            // 预创建对象
            for (var i = 0; i < (initialSize || 10); i++) {
                pool.push(createFn());
            }

            return {
                get: function() {
                    var obj = pool.length > 0 ? pool.pop() : createFn();
                    active.push(obj);
                    return obj;
                },
                release: function(obj) {
                    var idx = active.indexOf(obj);
                    if (idx !== -1) {
                        active.splice(idx, 1);
                        pool.push(obj);
                    }
                },
                getActive: function() {
                    return active;
                },
                clear: function() {
                    while (active.length > 0) {
                        pool.push(active.pop());
                    }
                }
            };
        },

        /**
         * 震动画布效果
         */
        screenShake: {
            offsetX: 0,
            offsetY: 0,
            duration: 0,
            intensity: 0,

            trigger: function(intensity, duration) {
                this.intensity = intensity || 5;
                this.duration = duration || 0.1;
            },

            update: function(dt) {
                if (this.duration > 0) {
                    this.duration -= dt;
                    this.offsetX = (Math.random() - 0.5) * 2 * this.intensity;
                    this.offsetY = (Math.random() - 0.5) * 2 * this.intensity;
                } else {
                    this.offsetX = 0;
                    this.offsetY = 0;
                }
            }
        }
    };

    // =========================================================
    // 粒子系统
    // =========================================================
    window.ParticleSystem = {
        particles: [],

        /**
         * 发射粒子
         */
        emit: function(x, y, config) {
            var count = config.COUNT || 5;
            var speed = config.SPEED || 100;
            var lifetime = config.LIFETIME || 0.5;
            var size = config.SIZE || 5;
            var color = config.color || '#fff';

            for (var i = 0; i < count; i++) {
                var angle = Math.random() * Math.PI * 2;
                var spd = speed * (0.5 + Math.random() * 0.5);
                
                this.particles.push({
                    x: x,
                    y: y,
                    vx: Math.cos(angle) * spd,
                    vy: Math.sin(angle) * spd,
                    life: lifetime,
                    maxLife: lifetime,
                    size: size * (0.5 + Math.random() * 0.5),
                    color: color
                });
            }
        },

        /**
         * 更新所有粒子
         */
        update: function(dt) {
            for (var i = this.particles.length - 1; i >= 0; i--) {
                var p = this.particles[i];
                p.x += p.vx * dt;
                p.y += p.vy * dt;
                p.life -= dt;
                
                // 减速
                p.vx *= 0.95;
                p.vy *= 0.95;

                if (p.life <= 0) {
                    this.particles.splice(i, 1);
                }
            }
        },

        /**
         * 渲染所有粒子
         */
        render: function(ctx) {
            for (var i = 0; i < this.particles.length; i++) {
                var p = this.particles[i];
                var alpha = p.life / p.maxLife;
                var size = p.size * alpha;

                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, size, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        },

        /**
         * 清空所有粒子
         */
        clear: function() {
            this.particles = [];
        }
    };

})();
