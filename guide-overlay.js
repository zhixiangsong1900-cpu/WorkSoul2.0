/**
 * =========================================================
 * 打工魂：阴间电梯 - 引导遮罩系统
 * =========================================================
 * 简化版：直接让目标按钮发光可点击
 */

(function() {
    'use strict';

    window.GuideOverlay = {
        isVisible: false,
        targetElement: null,
        targetButtonId: null,
        
        // 手势动画
        handPhase: 0,

        // DOM
        overlay: null,
        hand: null,

        /**
         * 初始化
         */
        init: function() {
            this._createElements();
        },

        /**
         * 创建DOM元素
         */
        _createElements: function() {
            if (document.getElementById('guide-overlay')) return;

            var overlay = document.createElement('div');
            overlay.id = 'guide-overlay';
            overlay.className = 'guide-overlay hidden';
            overlay.innerHTML = '<div class="guide-hand" id="guide-hand">👆</div>';

            document.getElementById('game-container').appendChild(overlay);
            
            this.overlay = overlay;
            this.hand = document.getElementById('guide-hand');
        },

        /**
         * 显示引导，高亮指定按钮
         */
        show: function(buttonId) {
            console.log('[GuideOverlay] 尝试显示引导，目标:', buttonId);
            
            var btn = document.getElementById(buttonId);
            if (!btn) {
                console.warn('[GuideOverlay] 找不到按钮:', buttonId);
                return;
            }

            this.targetElement = btn;
            this.targetButtonId = buttonId;
            this.isVisible = true;
            
            // 显示遮罩层
            if (this.overlay) {
                this.overlay.classList.remove('hidden');
                this.overlay.style.display = 'block';
            }

            // 解锁按钮并添加高亮样式
            if (window.ButtonLock) {
                ButtonLock.unlock(buttonId);
            }
            btn.classList.add('guide-target');

            console.log('[GuideOverlay] 引导显示成功，按钮已高亮');
        },

        /**
         * 隐藏引导
         */
        hide: function() {
            this.isVisible = false;
            
            // 移除高亮样式
            if (this.targetElement) {
                this.targetElement.classList.remove('guide-target');
            }
            
            // 移除所有可能的guide-target
            var allTargets = document.querySelectorAll('.guide-target');
            allTargets.forEach(function(el) {
                el.classList.remove('guide-target');
            });
            
            if (this.overlay) {
                this.overlay.classList.add('hidden');
            }
            
            this.targetElement = null;
            this.targetButtonId = null;
            
            console.log('[GuideOverlay] 隐藏引导');
        },

        /**
         * 更新动画
         */
        update: function(dt) {
            if (!this.isVisible || !this.targetElement) return;

            // 手势动画
            this.handPhase += dt * 4;
            var bobOffset = Math.sin(this.handPhase) * 10;
            
            // 获取按钮位置来定位手势
            var btn = this.targetElement;
            var rect = btn.getBoundingClientRect();
            var container = document.getElementById('game-container').getBoundingClientRect();
            
            // 计算缩放比例
            var scale = container.width / 720;
            
            // 相对位置
            var relX = (rect.left - container.left) / scale + (rect.width / scale) / 2;
            var relY = (rect.top - container.top) / scale - 50;
            
            if (this.hand) {
                this.hand.style.left = relX + 'px';
                this.hand.style.top = (relY + bobOffset) + 'px';
            }
        }
    };

})();
