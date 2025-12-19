/**
 * =========================================================
 * 打工魂：阴间电梯 - 多人模式选择弹窗
 * =========================================================
 * 解锁后的"开始工作"会显示模式选择
 * 多人模式实际上是"假匹配" - 显示匹配到同事，但实际是AI队友
 */

(function() {
    'use strict';

    // 假同事名字库
    var FAKE_NAMES = [
        '摸鱼小王', '卷王老张', '佛系小李', '躺平阿杰',
        'PPT战神', '会议室霸主', '茶水间大师', '电梯侠客',
        'Ctrl+C大王', '复制粘贴侠', '甩锅高手', '背锅侠',
        '加班狂魔', '准点下班', '带薪拉屎', '年假大户',
        'Debug之神', '需求杀手', 'Bug制造机', '代码美容师'
    ];

    // 假同事职位库
    var FAKE_TITLES = [
        '实习生', '初级打工人', '中级摸鱼师', '高级划水员',
        '资深背锅侠', '首席甩锅官', '躺平专家', '内卷大师'
    ];

    window.ModeSelect = {
        isVisible: false,
        isUnlocked: false,

        init: function() {
            this._createElements();
            this._bindEvents();
            this._loadState();
        },

        _createElements: function() {
            if (document.getElementById('mode-select')) return;

            var popup = document.createElement('div');
            popup.id = 'mode-select';
            popup.className = 'mode-select hidden';
            popup.innerHTML = [
                '<div class="mode-select-bg">',
                '  <div class="mode-title">选择工作模式</div>',
                '  <div class="mode-options">',
                '    <div class="mode-option" id="mode-solo">',
                '      <div class="mode-icon">🧑‍💻</div>',
                '      <div class="mode-name">独自加班</div>',
                '      <div class="mode-desc">一个人默默承受</div>',
                '      <div class="mode-badge">单人模式</div>',
                '    </div>',
                '    <div class="mode-option locked" id="mode-coop">',
                '      <div class="mode-icon">👥</div>',
                '      <div class="mode-name">头脑风暴</div>',
                '      <div class="mode-desc">和"同事"一起摸鱼</div>',
                '      <div class="mode-badge">多人模式</div>',
                '      <div class="mode-lock">🔒 完成B3解锁</div>',
                '    </div>',
                '  </div>',
                '  <button class="mode-cancel" id="mode-cancel">[ 返回 ]</button>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(popup);
        },

        _bindEvents: function() {
            var self = this;

            document.getElementById('mode-solo').addEventListener('click', function() {
                self._selectMode('solo');
            });

            document.getElementById('mode-coop').addEventListener('click', function() {
                if (self.isUnlocked) {
                    self._selectMode('coop');
                }
            });

            document.getElementById('mode-cancel').addEventListener('click', function() {
                self.hide();
            });
        },

        _loadState: function() {
            try {
                var saved = localStorage.getItem('worksoul_coop_unlocked');
                this.isUnlocked = saved === 'true';
            } catch (e) {
                this.isUnlocked = false;
            }
        },

        unlock: function() {
            this.isUnlocked = true;
            try {
                localStorage.setItem('worksoul_coop_unlocked', 'true');
            } catch (e) {}
            this._updateUI();
        },

        _updateUI: function() {
            var coopOption = document.getElementById('mode-coop');
            if (this.isUnlocked) {
                coopOption.classList.remove('locked');
                var lock = coopOption.querySelector('.mode-lock');
                if (lock) lock.style.display = 'none';
            }
        },

        show: function() {
            if (!this.isUnlocked) {
                this._selectMode('solo');
                return;
            }

            this.isVisible = true;
            this._updateUI();
            
            var popup = document.getElementById('mode-select');
            popup.classList.remove('hidden');
        },

        hide: function() {
            this.isVisible = false;
            var popup = document.getElementById('mode-select');
            popup.classList.add('hidden');
        },

        _selectMode: function(mode) {
            this.hide();

            if (mode === 'solo') {
                // 单人模式
                if (window.BattleScene) BattleScene.setCoopMode(false);
                SceneManager.switchTo('battle');
            } else if (mode === 'coop') {
                // 多人模式 - 显示假匹配
                this._showMatching();
            }
        },

        /**
         * 显示假匹配界面
         */
        _showMatching: function() {
            var self = this;
            
            // 生成假同事信息
            var fakeName = FAKE_NAMES[Math.floor(Math.random() * FAKE_NAMES.length)];
            var fakeTitle = FAKE_TITLES[Math.floor(Math.random() * FAKE_TITLES.length)];
            var fakePower = Math.floor(Math.random() * 500) + 100;

            var matchDiv = document.createElement('div');
            matchDiv.id = 'matching-popup';
            matchDiv.className = 'matching-popup';
            matchDiv.innerHTML = [
                '<div class="matching-box">',
                '  <div class="matching-title">🔍 寻找同事中...</div>',
                '  <div class="matching-spinner">',
                '    <div class="spinner-ring"></div>',
                '  </div>',
                '  <div class="matching-status">正在连接公司内网...</div>',
                '  <div class="matched-info hidden">',
                '    <div class="matched-avatar"></div>',
                '    <div class="matched-name">' + fakeName + '</div>',
                '    <div class="matched-title">' + fakeTitle + '</div>',
                '    <div class="matched-power">战斗力: ' + fakePower + '</div>',
                '  </div>',
                '  <button class="matched-start hidden">[ 开始团建 ]</button>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(matchDiv);

            // 绘制假头像
            setTimeout(function() {
                self._drawFakeAvatar(matchDiv.querySelector('.matched-avatar'));
            }, 100);

            // 匹配动画
            var statuses = [
                '正在连接公司内网...',
                '扫描摸鱼中的同事...',
                '发现目标！',
                '正在建立连接...',
                '✓ 匹配成功！'
            ];

            var statusEl = matchDiv.querySelector('.matching-status');
            var spinnerEl = matchDiv.querySelector('.matching-spinner');
            var titleEl = matchDiv.querySelector('.matching-title');
            var infoEl = matchDiv.querySelector('.matched-info');
            var startBtn = matchDiv.querySelector('.matched-start');
            var index = 0;

            var interval = setInterval(function() {
                index++;
                if (index >= statuses.length) {
                    clearInterval(interval);
                    
                    // 显示匹配到的同事
                    spinnerEl.classList.add('hidden');
                    titleEl.textContent = '🎉 找到同事了！';
                    infoEl.classList.remove('hidden');
                    startBtn.classList.remove('hidden');

                } else {
                    statusEl.textContent = statuses[index];
                }
            }, 600);

            // 开始按钮事件
            startBtn.addEventListener('click', function() {
                matchDiv.remove();
                
                // 设置为多人模式（实际是AI队友）
                if (window.BattleScene) BattleScene.setCoopMode(true);
                
                // 确保有AI队友
                if (window.StaffSystem) {
                    // 如果没有员工，临时添加一个
                    if (StaffSystem.ownedStaff.length === 0) {
                        StaffSystem.addStaff('intern_xiaowang');
                    }
                    // 确保有人在编队中（检查实际非null成员数量）
                    var actualMembers = StaffSystem.getSquadMembers().filter(function(m) { return m !== null; });
                    if (actualMembers.length === 0 && StaffSystem.ownedStaff.length > 0) {
                        StaffSystem.deployToSquad(StaffSystem.ownedStaff[0].instanceId, 0);
                    }
                }
                
                SceneManager.switchTo('battle');
            });
        },

        /**
         * 绘制假头像
         */
        _drawFakeAvatar: function(container) {
            if (!container) return;

            var canvas = document.createElement('canvas');
            canvas.width = 80;
            canvas.height = 80;
            var ctx = canvas.getContext('2d');

            // 背景
            ctx.fillStyle = '#1a3a1a';
            ctx.fillRect(0, 0, 80, 80);

            // 身体
            var bodyColor = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6'][Math.floor(Math.random() * 5)];
            ctx.fillStyle = bodyColor;
            ctx.fillRect(25, 45, 30, 30);

            // 头
            ctx.fillStyle = '#f5deb3';
            ctx.beginPath();
            ctx.arc(40, 30, 18, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(34, 28, 3, 0, Math.PI * 2);
            ctx.arc(46, 28, 3, 0, Math.PI * 2);
            ctx.fill();

            // 嘴巴
            ctx.strokeStyle = '#000';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(40, 35, 5, 0, Math.PI);
            ctx.stroke();

            // 领带
            ctx.fillStyle = '#c0392b';
            ctx.beginPath();
            ctx.moveTo(40, 48);
            ctx.lineTo(35, 60);
            ctx.lineTo(40, 75);
            ctx.lineTo(45, 60);
            ctx.closePath();
            ctx.fill();

            container.appendChild(canvas);
        }
    };

})();


