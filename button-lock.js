/**
 * =========================================================
 * 打工魂：阴间电梯 - 按钮锁定系统
 * =========================================================
 * 管理功能按钮的锁定/解锁状态
 */

(function() {
    'use strict';

    window.ButtonLock = {
        // 锁定状态记录
        lockedButtons: {},

        /**
         * 初始化
         */
        init: function() {
            // 添加锁定图标容器
            this._addLockIcons();
        },

        /**
         * 为所有按钮添加锁定图标
         */
        _addLockIcons: function() {
            var buttons = ['btn-character', 'btn-shop', 'btn-start-work', 'btn-guild', 'btn-market'];
            
            buttons.forEach(function(btnId) {
                var btn = document.getElementById(btnId);
                if (!btn) return;

                // 检查是否已有锁图标
                if (btn.querySelector('.lock-icon')) return;

                var lockIcon = document.createElement('div');
                lockIcon.className = 'lock-icon hidden';
                lockIcon.innerHTML = '🔒';
                btn.appendChild(lockIcon);
            });
        },

        /**
         * 锁定按钮
         */
        lock: function(buttonId) {
            var btn = document.getElementById(buttonId);
            if (!btn) return;

            this.lockedButtons[buttonId] = true;
            btn.classList.add('locked');
            btn.classList.remove('guide-target');
            
            var lockIcon = btn.querySelector('.lock-icon');
            if (lockIcon) {
                lockIcon.classList.remove('hidden');
            }

            console.log('[ButtonLock] 锁定:', buttonId);
        },

        /**
         * 解锁按钮
         */
        unlock: function(buttonId) {
            var btn = document.getElementById(buttonId);
            if (!btn) return;

            this.lockedButtons[buttonId] = false;
            btn.classList.remove('locked');
            
            var lockIcon = btn.querySelector('.lock-icon');
            if (lockIcon) {
                lockIcon.classList.add('hidden');
            }

            console.log('[ButtonLock] 解锁:', buttonId);
        },

        /**
         * 切换锁定状态
         */
        toggle: function(buttonId) {
            if (this.isLocked(buttonId)) {
                this.unlock(buttonId);
            } else {
                this.lock(buttonId);
            }
        },

        /**
         * 检查是否锁定
         */
        isLocked: function(buttonId) {
            return !!this.lockedButtons[buttonId];
        },

        /**
         * 锁定所有按钮
         */
        lockAll: function() {
            var buttons = ['btn-character', 'btn-shop', 'btn-start-work', 'btn-guild', 'btn-market'];
            var self = this;
            buttons.forEach(function(btnId) {
                self.lock(btnId);
            });
        },

        /**
         * 解锁所有按钮
         */
        unlockAll: function() {
            var buttons = ['btn-character', 'btn-shop', 'btn-start-work', 'btn-guild', 'btn-market'];
            var self = this;
            buttons.forEach(function(btnId) {
                self.unlock(btnId);
            });
        }
    };

})();


