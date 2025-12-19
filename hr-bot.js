/**
 * =========================================================
 * 打工魂：阴间电梯 - HR.Bot 引导角色
 * =========================================================
 * 漂浮的CRT显示器，职场黑话风格
 */

(function() {
    'use strict';

    window.HRBot = {
        // 位置
        x: 550,
        y: 300,
        targetY: 300,

        // 状态
        isVisible: false,
        isTyping: false,
        
        // 当前对话
        currentText: '',
        displayedText: '',
        typeIndex: 0,
        typeSpeed: 50,  // ms per character
        typeTimer: 0,

        // 回调
        onComplete: null,

        // 动画
        floatPhase: 0,
        blinkTimer: 0,
        isBlinking: false,
        faceState: 'smile',  // smile, talk, blink

        // DOM 元素
        container: null,
        textBox: null,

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
            // 检查是否已存在
            if (document.getElementById('hrbot-container')) return;

            // 容器
            var container = document.createElement('div');
            container.id = 'hrbot-container';
            container.className = 'hrbot-container hidden';
            container.innerHTML = [
                '<div class="hrbot-character">',
                '  <div class="hrbot-body">',
                '    <div class="hrbot-screen">',
                '      <div class="hrbot-face" id="hrbot-face">',
                '        <div class="hrbot-eyes">',
                '          <div class="hrbot-eye left"></div>',
                '          <div class="hrbot-eye right"></div>',
                '        </div>',
                '        <div class="hrbot-mouth"></div>',
                '      </div>',
                '      <div class="hrbot-scanline"></div>',
                '    </div>',
                '    <div class="hrbot-stand"></div>',
                '  </div>',
                '  <div class="hrbot-label">HR.Bot</div>',
                '</div>',
                '<div class="hrbot-dialogue" id="hrbot-dialogue">',
                '  <div class="hrbot-text" id="hrbot-text"></div>',
                '  <div class="hrbot-continue">[点击继续]</div>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(container);
            this.container = container;
            this.textBox = document.getElementById('hrbot-text');

            // 点击继续
            container.addEventListener('click', function() {
                if (HRBot.isTyping) {
                    // 跳过打字
                    HRBot.displayedText = HRBot.currentText;
                    HRBot.textBox.textContent = HRBot.displayedText;
                    HRBot.isTyping = false;
                } else if (HRBot.onComplete) {
                    HRBot.onComplete();
                    HRBot.onComplete = null;
                }
            });
        },

        /**
         * 显示并说话
         */
        speak: function(text, callback) {
            this.isVisible = true;
            this.container.classList.remove('hidden');
            
            this.currentText = text;
            this.displayedText = '';
            this.typeIndex = 0;
            this.isTyping = true;
            this.onComplete = callback;
            this.faceState = 'talk';

            this._startTyping();
        },

        /**
         * 开始打字效果
         */
        _startTyping: function() {
            var self = this;

            function type() {
                if (!self.isTyping) return;

                if (self.typeIndex < self.currentText.length) {
                    self.displayedText += self.currentText[self.typeIndex];
                    self.textBox.textContent = self.displayedText;
                    self.typeIndex++;
                    setTimeout(type, self.typeSpeed);
                } else {
                    self.isTyping = false;
                    self.faceState = 'smile';
                }
            }

            type();
        },

        /**
         * 隐藏
         */
        hide: function() {
            console.log('[HRBot] 隐藏');
            this.isVisible = false;
            this.isTyping = false;
            this.onComplete = null;  // 清除回调，防止重复触发
            if (this.container) {
                this.container.classList.add('hidden');
            }
            this.faceState = 'smile';
        },

        /**
         * 更新动画
         */
        update: function(dt) {
            if (!this.isVisible) return;

            // 漂浮动画
            this.floatPhase += dt * 2;
            var floatOffset = Math.sin(this.floatPhase) * 5;
            
            var character = document.querySelector('.hrbot-character');
            if (character) {
                character.style.transform = 'translateY(' + floatOffset + 'px)';
            }

            // 眨眼
            this.blinkTimer += dt;
            if (this.blinkTimer > 3 + Math.random() * 2) {
                this.blinkTimer = 0;
                this._blink();
            }

            // 说话时嘴巴动
            var mouth = document.querySelector('.hrbot-mouth');
            if (mouth) {
                if (this.faceState === 'talk' && this.isTyping) {
                    mouth.style.height = (8 + Math.sin(Date.now() / 100) * 4) + 'px';
                } else {
                    mouth.style.height = '8px';
                }
            }
        },

        /**
         * 眨眼
         */
        _blink: function() {
            var eyes = document.querySelectorAll('.hrbot-eye');
            eyes.forEach(function(eye) {
                eye.classList.add('blink');
            });
            setTimeout(function() {
                eyes.forEach(function(eye) {
                    eye.classList.remove('blink');
                });
            }, 150);
        }
    };

})();


