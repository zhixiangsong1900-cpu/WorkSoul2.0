/**
 * =========================================================
 * 打工魂：阴间电梯 - 输入管理 (虚拟摇杆)
 * =========================================================
 */

(function() {
    'use strict';

    window.Input = {
        // 摇杆状态
        isActive: false,        // 是否正在操作
        vector: { x: 0, y: 0 }, // 方向向量 (-1 到 1)
        angle: 0,               // 角度 (弧度)
        magnitude: 0,           // 力度 (0 到 1)

        // 内部状态
        _touchId: null,
        _baseX: 0,
        _baseY: 0,
        _stickX: 0,
        _stickY: 0,
        _maxDistance: 60,

        // DOM 元素
        _joystickZone: null,
        _joystickBase: null,
        _joystickStick: null,

        // 画布缩放比例
        _scaleX: 1,
        _scaleY: 1,
        _offsetX: 0,
        _offsetY: 0,

        /**
         * 初始化输入系统
         */
        init: function() {
            this._joystickZone = document.getElementById('joystick-zone');
            this._joystickBase = document.getElementById('joystick-base');
            this._joystickStick = document.getElementById('joystick-stick');
            this._maxDistance = CONFIG.UI.JOYSTICK.MAX_DISTANCE;

            this._bindEvents();
            this._updateScale();

            // 监听窗口大小变化
            var self = this;
            window.addEventListener('resize', function() {
                self._updateScale();
            });

            console.log('[Input] 虚拟摇杆初始化完成');
        },

        /**
         * 更新画布缩放比例
         */
        _updateScale: function() {
            var container = document.getElementById('game-container');
            if (!container) return;

            var rect = container.getBoundingClientRect();
            this._scaleX = CONFIG.CANVAS.WIDTH / rect.width;
            this._scaleY = CONFIG.CANVAS.HEIGHT / rect.height;
            this._offsetX = rect.left;
            this._offsetY = rect.top;
        },

        /**
         * 绑定触摸事件
         */
        _bindEvents: function() {
            var self = this;
            var zone = this._joystickZone;

            // 触摸开始
            zone.addEventListener('touchstart', function(e) {
                e.preventDefault();
                if (self._touchId !== null) return;

                var touch = e.changedTouches[0];
                self._touchId = touch.identifier;
                self._handleStart(touch.clientX, touch.clientY);
            }, { passive: false });

            // 触摸移动
            zone.addEventListener('touchmove', function(e) {
                e.preventDefault();
                for (var i = 0; i < e.changedTouches.length; i++) {
                    var touch = e.changedTouches[i];
                    if (touch.identifier === self._touchId) {
                        self._handleMove(touch.clientX, touch.clientY);
                        break;
                    }
                }
            }, { passive: false });

            // 触摸结束
            zone.addEventListener('touchend', function(e) {
                for (var i = 0; i < e.changedTouches.length; i++) {
                    var touch = e.changedTouches[i];
                    if (touch.identifier === self._touchId) {
                        self._handleEnd();
                        break;
                    }
                }
            });

            zone.addEventListener('touchcancel', function(e) {
                self._handleEnd();
            });

            // 鼠标支持 (PC调试用)
            var mouseDown = false;
            zone.addEventListener('mousedown', function(e) {
                mouseDown = true;
                self._handleStart(e.clientX, e.clientY);
            });

            window.addEventListener('mousemove', function(e) {
                if (mouseDown) {
                    self._handleMove(e.clientX, e.clientY);
                }
            });

            window.addEventListener('mouseup', function(e) {
                if (mouseDown) {
                    mouseDown = false;
                    self._handleEnd();
                }
            });
        },

        /**
         * 处理开始触摸
         */
        _handleStart: function(clientX, clientY) {
            this.isActive = true;

            // 获取摇杆基座中心位置
            var baseRect = this._joystickBase.getBoundingClientRect();
            this._baseX = baseRect.left + baseRect.width / 2;
            this._baseY = baseRect.top + baseRect.height / 2;

            this._handleMove(clientX, clientY);
        },

        /**
         * 处理触摸移动
         */
        _handleMove: function(clientX, clientY) {
            if (!this.isActive) return;

            // 计算相对于基座中心的偏移
            var dx = clientX - this._baseX;
            var dy = clientY - this._baseY;

            // 计算距离和角度
            var distance = Math.sqrt(dx * dx + dy * dy);
            this.angle = Math.atan2(dy, dx);

            // 限制最大距离
            if (distance > this._maxDistance) {
                distance = this._maxDistance;
                dx = Math.cos(this.angle) * distance;
                dy = Math.sin(this.angle) * distance;
            }

            // 计算归一化向量 (-1 到 1)
            this.magnitude = distance / this._maxDistance;
            this.vector.x = dx / this._maxDistance;
            this.vector.y = dy / this._maxDistance;

            // 更新摇杆视觉位置
            this._stickX = dx;
            this._stickY = dy;
            this._joystickStick.style.transform = 
                'translate(' + dx + 'px, ' + dy + 'px)';
        },

        /**
         * 处理触摸结束
         */
        _handleEnd: function() {
            this.isActive = false;
            this._touchId = null;
            this.vector.x = 0;
            this.vector.y = 0;
            this.magnitude = 0;

            // 重置摇杆位置
            this._joystickStick.style.transform = 'translate(0, 0)';
        },

        /**
         * 获取游戏坐标下的触摸位置
         */
        getGamePosition: function(clientX, clientY) {
            return {
                x: (clientX - this._offsetX) * this._scaleX,
                y: (clientY - this._offsetY) * this._scaleY
            };
        },

        /**
         * 重置输入状态
         */
        reset: function() {
            this.isActive = false;
            this._touchId = null;
            this.vector.x = 0;
            this.vector.y = 0;
            this.magnitude = 0;
            this._joystickStick.style.transform = 'translate(0, 0)';
        }
    };

})();
