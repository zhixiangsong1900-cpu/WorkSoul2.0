/**
 * =========================================================
 * 打工魂：阴间电梯 - 任务板系统
 * =========================================================
 * 便利贴风格的KPI任务显示
 */

(function() {
    'use strict';

    window.TaskBoard = {
        isVisible: false,
        currentTask: '',
        isCompleted: false,
        
        // 动画
        rotation: 0,
        tearProgress: 0,
        isTearing: false,

        // DOM
        container: null,
        textEl: null,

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
            if (document.getElementById('task-board')) return;

            var container = document.createElement('div');
            container.id = 'task-board';
            container.className = 'task-board hidden';
            container.innerHTML = [
                '<div class="task-pin">📌</div>',
                '<div class="task-note">',
                '  <div class="task-header">📋 当前KPI</div>',
                '  <div class="task-text" id="task-text"></div>',
                '  <div class="task-stamp hidden" id="task-stamp">✓ 完成</div>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(container);
            
            this.container = container;
            this.textEl = document.getElementById('task-text');
        },

        /**
         * 设置任务
         */
        setTask: function(text) {
            this.currentTask = text;
            this.isCompleted = false;
            this.isVisible = true;
            
            if (this.textEl) {
                this.textEl.textContent = text;
                this.textEl.classList.remove('completed');
            }
            
            var stamp = document.getElementById('task-stamp');
            if (stamp) stamp.classList.add('hidden');

            if (this.container) {
                this.container.classList.remove('hidden');
                this.container.classList.remove('tear-out');
            }

            // 随机轻微旋转
            this.rotation = -3 + Math.random() * 6;
            this._updateRotation();
        },

        /**
         * 完成任务
         */
        complete: function() {
            if (this.isCompleted) return;
            this.isCompleted = true;

            if (this.textEl) {
                this.textEl.classList.add('completed');
            }

            // 显示完成戳
            var stamp = document.getElementById('task-stamp');
            if (stamp) {
                stamp.classList.remove('hidden');
                stamp.classList.add('stamp-animate');
            }

            // 延迟后撕掉便利贴
            var self = this;
            setTimeout(function() {
                self._tearOff();
            }, 1500);
        },

        /**
         * 撕掉便利贴
         */
        _tearOff: function() {
            this.isTearing = true;
            
            if (this.container) {
                this.container.classList.add('tear-out');
            }

            // 动画结束后隐藏
            var self = this;
            setTimeout(function() {
                self.isTearing = false;
                self.container.classList.add('hidden');
                self.container.classList.remove('tear-out');
            }, 500);
        },

        /**
         * 隐藏
         */
        hide: function() {
            this.isVisible = false;
            if (this.container) {
                this.container.classList.add('hidden');
            }
        },

        /**
         * 更新旋转
         */
        _updateRotation: function() {
            if (this.container) {
                var note = this.container.querySelector('.task-note');
                if (note) {
                    note.style.transform = 'rotate(' + this.rotation + 'deg)';
                }
            }
        },

        /**
         * 更新动画
         */
        update: function(dt) {
            // 便利贴轻微晃动
            if (this.isVisible && !this.isCompleted) {
                var wobble = Math.sin(Date.now() / 1000) * 0.5;
                if (this.container) {
                    var note = this.container.querySelector('.task-note');
                    if (note) {
                        note.style.transform = 'rotate(' + (this.rotation + wobble) + 'deg)';
                    }
                }
            }
        }
    };

})();


