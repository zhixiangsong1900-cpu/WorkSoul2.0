/**
 * =========================================================
 * 打工魂：阴间电梯 - 角色信息面板
 * =========================================================
 * 玩家个人资料：姓名、等级、经验、性别、身价、部门
 */

(function() {
    'use strict';

    // 等级经验表
    var LEVEL_EXP_TABLE = [
        0,      // Lv 1
        100,    // Lv 2
        300,    // Lv 3
        600,    // Lv 4
        1000,   // Lv 5
        1500,   // Lv 6
        2200,   // Lv 7
        3000,   // Lv 8
        4000,   // Lv 9
        5500,   // Lv 10
        7500,   // Lv 11
        10000,  // Lv 12
        13000,  // Lv 13
        17000,  // Lv 14
        22000,  // Lv 15
        28000,  // Lv 16
        35000,  // Lv 17
        45000,  // Lv 18
        60000,  // Lv 19
        80000   // Lv 20 (Max)
    ];

    // 职称对照表
    var TITLE_TABLE = {
        1: '实习生',
        3: '初级员工',
        5: '正式员工',
        8: '资深员工',
        10: '主管',
        13: '经理',
        16: '总监',
        18: '副总裁',
        20: 'CEO'
    };

    window.ProfileSystem = {
        // 玩家资料
        data: {
            name: '新员工',
            gender: 'male',  // male / female
            level: 1,
            exp: 0,
            department: null,  // 部门（后续解锁）
            avatarStyle: 0,    // 头像样式
            createTime: null
        },
        
        isVisible: false,
        container: null,
        
        /**
         * 初始化
         */
        init: function() {
            this._loadData();
            this._createAvatarButton();
            this._createPanel();
            console.log('[ProfileSystem] 角色系统初始化完成');
        },
        
        /**
         * 加载数据
         */
        _loadData: function() {
            var saved = localStorage.getItem('worksoul_profile');
            if (saved) {
                try {
                    var parsed = JSON.parse(saved);
                    this.data = Object.assign(this.data, parsed);
                } catch (e) {
                    console.warn('[ProfileSystem] 加载数据失败');
                }
            }
            
            if (!this.data.createTime) {
                this.data.createTime = Date.now();
                this._saveData();
            }
        },
        
        /**
         * 保存数据
         */
        _saveData: function() {
            localStorage.setItem('worksoul_profile', JSON.stringify(this.data));
        },
        
        /**
         * 创建左上角头像按钮
         */
        _createAvatarButton: function() {
            var old = document.getElementById('player-avatar-btn');
            if (old) old.remove();
            
            var btn = document.createElement('div');
            btn.id = 'player-avatar-btn';
            btn.className = 'player-avatar-btn';
            btn.innerHTML = [
                '<div class="avatar-frame">',
                '  <canvas id="avatar-mini-canvas" width="50" height="50"></canvas>',
                '  <div class="avatar-level" id="avatar-level">1</div>',
                '</div>',
                '<div class="avatar-info">',
                '  <div class="avatar-name" id="avatar-name">新员工</div>',
                '  <div class="avatar-exp-bar">',
                '    <div class="exp-fill" id="avatar-exp-fill"></div>',
                '    <span class="exp-text" id="avatar-exp-text">0/100</span>',
                '  </div>',
                '</div>'
            ].join('');
            
            var self = this;
            btn.onclick = function() {
                self.show();
            };
            
            document.getElementById('ui-layer-game').appendChild(btn);
            
            this._updateAvatarButton();
            this._renderMiniAvatar();
        },
        
        /**
         * 更新头像按钮显示
         */
        _updateAvatarButton: function() {
            var nameEl = document.getElementById('avatar-name');
            var levelEl = document.getElementById('avatar-level');
            var expFillEl = document.getElementById('avatar-exp-fill');
            var expTextEl = document.getElementById('avatar-exp-text');
            
            if (nameEl) nameEl.textContent = this.data.name;
            if (levelEl) levelEl.textContent = this.data.level;
            
            var currentExp = this.data.exp;
            var nextLevelExp = LEVEL_EXP_TABLE[this.data.level] || 99999;
            var prevLevelExp = LEVEL_EXP_TABLE[this.data.level - 1] || 0;
            var expInLevel = currentExp - prevLevelExp;
            var expNeeded = nextLevelExp - prevLevelExp;
            var percent = Math.min(100, (expInLevel / expNeeded) * 100);
            
            if (expFillEl) expFillEl.style.width = percent + '%';
            if (expTextEl) expTextEl.textContent = expInLevel + '/' + expNeeded;
        },
        
        /**
         * 渲染迷你头像
         */
        _renderMiniAvatar: function() {
            var canvas = document.getElementById('avatar-mini-canvas');
            if (!canvas) return;
            
            var ctx = canvas.getContext('2d');
            var w = canvas.width;
            var h = canvas.height;
            
            ctx.clearRect(0, 0, w, h);
            
            // 背景
            var gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
            gradient.addColorStop(0, '#4a5568');
            gradient.addColorStop(1, '#2d3748');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(w/2, h/2, w/2 - 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 头部
            var isMale = this.data.gender === 'male';
            ctx.fillStyle = '#fbd38d';
            ctx.beginPath();
            ctx.arc(w/2, h/2 - 5, 15, 0, Math.PI * 2);
            ctx.fill();
            
            // 头发
            ctx.fillStyle = isMale ? '#2d3748' : '#8b4513';
            ctx.beginPath();
            if (isMale) {
                ctx.arc(w/2, h/2 - 12, 12, Math.PI, 0);
            } else {
                ctx.arc(w/2, h/2 - 10, 14, Math.PI * 0.8, Math.PI * 0.2);
                ctx.fillRect(w/2 - 14, h/2 - 10, 5, 20);
                ctx.fillRect(w/2 + 9, h/2 - 10, 5, 20);
            }
            ctx.fill();
            
            // 眼睛
            ctx.fillStyle = '#2d3748';
            ctx.beginPath();
            ctx.arc(w/2 - 5, h/2 - 5, 2, 0, Math.PI * 2);
            ctx.arc(w/2 + 5, h/2 - 5, 2, 0, Math.PI * 2);
            ctx.fill();
            
            // 身体
            ctx.fillStyle = isMale ? '#4a5568' : '#e53e3e';
            ctx.fillRect(w/2 - 10, h/2 + 12, 20, 15);
        },
        
        /**
         * 创建面板
         */
        _createPanel: function() {
            var old = document.getElementById('profile-panel');
            if (old) old.remove();
            
            this.container = document.createElement('div');
            this.container.id = 'profile-panel';
            this.container.className = 'profile-panel hidden';
            this.container.innerHTML = this._generateHTML();
            
            document.body.appendChild(this.container);
            this._bindEvents();
        },
        
        /**
         * 生成HTML
         */
        _generateHTML: function() {
            var title = this._getTitle();
            
            return [
                '<div class="profile-content">',
                '  <div class="profile-header">',
                '    <span class="profile-title">📋 员工档案</span>',
                '    <button class="profile-close" id="profile-close">×</button>',
                '  </div>',
                '  ',
                '  <!-- 头像区域 -->',
                '  <div class="profile-avatar-section">',
                '    <div class="profile-avatar-frame" id="profile-avatar-frame">',
                '      <canvas id="profile-avatar-canvas" width="120" height="120"></canvas>',
                '      <div class="gender-switch" id="gender-switch">',
                '        <span class="gender-icon">🔄</span>',
                '      </div>',
                '    </div>',
                '    <div class="profile-title-badge" id="profile-title">' + title + '</div>',
                '  </div>',
                '  ',
                '  <!-- 信息区域 -->',
                '  <div class="profile-info-section">',
                '    <!-- 姓名 -->',
                '    <div class="info-row">',
                '      <span class="info-label">👤 姓名</span>',
                '      <div class="info-value editable" id="profile-name-box">',
                '        <span id="profile-name">' + this.data.name + '</span>',
                '        <span class="edit-icon">✏️</span>',
                '      </div>',
                '    </div>',
                '    ',
                '    <!-- 等级 -->',
                '    <div class="info-row">',
                '      <span class="info-label">⭐ 等级</span>',
                '      <div class="info-value">',
                '        <span class="level-number" id="profile-level">Lv.' + this.data.level + '</span>',
                '      </div>',
                '    </div>',
                '    ',
                '    <!-- 经验条 -->',
                '    <div class="info-row exp-row">',
                '      <span class="info-label">📊 经验</span>',
                '      <div class="exp-bar-large">',
                '        <div class="exp-fill-large" id="profile-exp-fill"></div>',
                '        <span class="exp-text-large" id="profile-exp-text">0 / 100</span>',
                '      </div>',
                '    </div>',
                '    ',
                '    <!-- 性别 -->',
                '    <div class="info-row">',
                '      <span class="info-label">⚧ 性别</span>',
                '      <div class="info-value" id="profile-gender">',
                '        ' + (this.data.gender === 'male' ? '♂ 男' : '♀ 女'),
                '      </div>',
                '    </div>',
                '    ',
                '    <!-- 身价 -->',
                '    <div class="info-row">',
                '      <span class="info-label">💰 身价</span>',
                '      <div class="info-value power-value" id="profile-power">',
                '        0',
                '      </div>',
                '    </div>',
                '    ',
                '    <!-- 部门 -->',
                '    <div class="info-row">',
                '      <span class="info-label">🏢 部门</span>',
                '      <div class="info-value locked" id="profile-dept">',
                '        <span class="lock-icon">🔒</span> 暂未加入',
                '      </div>',
                '    </div>',
                '  </div>',
                '  ',
                '  <!-- 统计区域 -->',
                '  <div class="profile-stats-section">',
                '    <div class="stat-box">',
                '      <div class="stat-number" id="stat-battles">0</div>',
                '      <div class="stat-label">战斗次数</div>',
                '    </div>',
                '    <div class="stat-box">',
                '      <div class="stat-number" id="stat-wins">0</div>',
                '      <div class="stat-label">成功撤离</div>',
                '    </div>',
                '    <div class="stat-box">',
                '      <div class="stat-number" id="stat-kills">0</div>',
                '      <div class="stat-label">击杀数</div>',
                '    </div>',
                '  </div>',
                '  ',
                '  <!-- 重置存档按钮 -->',
                '  <div class="profile-reset-section">',
                '    <button class="reset-save-btn" id="btn-reset-save">🗑️ 重置存档</button>',
                '  </div>',
                '</div>'
            ].join('\n');
        },
        
        /**
         * 获取职称
         */
        _getTitle: function() {
            var title = '实习生';
            for (var lvl in TITLE_TABLE) {
                if (this.data.level >= parseInt(lvl)) {
                    title = TITLE_TABLE[lvl];
                }
            }
            return title;
        },
        
        /**
         * 绑定事件
         */
        _bindEvents: function() {
            var self = this;
            
            // 关闭按钮
            var closeBtn = document.getElementById('profile-close');
            if (closeBtn) {
                closeBtn.onclick = function() { self.hide(); };
            }
            
            // 姓名编辑
            var nameBox = document.getElementById('profile-name-box');
            if (nameBox) {
                nameBox.onclick = function() { self._editName(); };
            }
            
            // 性别切换
            var genderSwitch = document.getElementById('gender-switch');
            if (genderSwitch) {
                genderSwitch.onclick = function(e) {
                    e.stopPropagation();
                    self._toggleGender();
                };
            }
            
            // 重置存档按钮
            var resetBtn = document.getElementById('btn-reset-save');
            if (resetBtn) {
                resetBtn.onclick = function() {
                    self._confirmResetSave();
                };
            }
        },
        
        /**
         * 确认重置存档
         */
        _confirmResetSave: function() {
            var confirmed = confirm(
                '⚠️ 警告：重置存档\n\n' +
                '这将清除所有游戏进度，包括：\n' +
                '• 角色等级和经验\n' +
                '• 所有装备和物品\n' +
                '• 员工和编队\n' +
                '• 金币和资源\n' +
                '• 新手教程进度\n\n' +
                '此操作无法撤销，确定要重置吗？'
            );
            
            if (confirmed) {
                this._resetAllSave();
            }
        },
        
        /**
         * 重置所有存档
         */
        _resetAllSave: function() {
            console.log('[ProfileSystem] 正在重置所有存档...');
            
            // 清除所有 worksoul 相关的存档
            var keysToRemove = [];
            for (var i = 0; i < localStorage.length; i++) {
                var key = localStorage.key(i);
                if (key && key.indexOf('worksoul') === 0) {
                    keysToRemove.push(key);
                }
            }
            
            keysToRemove.forEach(function(key) {
                localStorage.removeItem(key);
                console.log('[ProfileSystem] 已删除:', key);
            });
            
            console.log('[ProfileSystem] 存档重置完成，共清除', keysToRemove.length, '条数据');
            
            // 显示提示并刷新页面
            alert('存档已重置！页面将自动刷新。');
            location.reload();
        },
        
        /**
         * 显示面板
         */
        show: function() {
            if (!this.container) this._createPanel();
            this.container.classList.remove('hidden');
            this.isVisible = true;
            
            this._updatePanel();
            this._renderProfileAvatar();
        },
        
        /**
         * 隐藏面板
         */
        hide: function() {
            if (this.container) {
                this.container.classList.add('hidden');
            }
            this.isVisible = false;
        },
        
        /**
         * 更新面板显示
         */
        _updatePanel: function() {
            var nameEl = document.getElementById('profile-name');
            var levelEl = document.getElementById('profile-level');
            var genderEl = document.getElementById('profile-gender');
            var titleEl = document.getElementById('profile-title');
            var powerEl = document.getElementById('profile-power');
            var expFillEl = document.getElementById('profile-exp-fill');
            var expTextEl = document.getElementById('profile-exp-text');
            
            if (nameEl) nameEl.textContent = this.data.name;
            if (levelEl) levelEl.textContent = 'Lv.' + this.data.level;
            if (genderEl) genderEl.innerHTML = this.data.gender === 'male' ? '♂ 男' : '♀ 女';
            if (titleEl) titleEl.textContent = this._getTitle();
            
            // 身价
            var power = 0;
            if (window.CharacterPanel) {
                power = CharacterPanel.getPower();
            }
            if (powerEl) powerEl.textContent = power;
            
            // 经验条
            var currentExp = this.data.exp;
            var nextLevelExp = LEVEL_EXP_TABLE[this.data.level] || 99999;
            var prevLevelExp = LEVEL_EXP_TABLE[this.data.level - 1] || 0;
            var expInLevel = currentExp - prevLevelExp;
            var expNeeded = nextLevelExp - prevLevelExp;
            var percent = Math.min(100, (expInLevel / expNeeded) * 100);
            
            if (expFillEl) expFillEl.style.width = percent + '%';
            if (expTextEl) expTextEl.textContent = expInLevel + ' / ' + expNeeded;
            
            // 统计数据
            this._updateStats();
        },
        
        /**
         * 更新统计数据
         */
        _updateStats: function() {
            var stats = this._getStats();
            
            var battlesEl = document.getElementById('stat-battles');
            var winsEl = document.getElementById('stat-wins');
            var killsEl = document.getElementById('stat-kills');
            
            if (battlesEl) battlesEl.textContent = stats.battles;
            if (winsEl) winsEl.textContent = stats.wins;
            if (killsEl) killsEl.textContent = stats.kills;
        },
        
        /**
         * 获取统计数据
         */
        _getStats: function() {
            var saved = localStorage.getItem('worksoul_stats');
            if (saved) {
                try {
                    return JSON.parse(saved);
                } catch (e) {}
            }
            return { battles: 0, wins: 0, kills: 0 };
        },
        
        /**
         * 记录统计
         */
        recordStat: function(type, value) {
            var stats = this._getStats();
            stats[type] = (stats[type] || 0) + (value || 1);
            localStorage.setItem('worksoul_stats', JSON.stringify(stats));
        },
        
        /**
         * 渲染大头像
         */
        _renderProfileAvatar: function() {
            var canvas = document.getElementById('profile-avatar-canvas');
            if (!canvas) return;
            
            var ctx = canvas.getContext('2d');
            var w = canvas.width;
            var h = canvas.height;
            
            ctx.clearRect(0, 0, w, h);
            
            // 背景
            var gradient = ctx.createRadialGradient(w/2, h/2, 0, w/2, h/2, w/2);
            gradient.addColorStop(0, '#4a5568');
            gradient.addColorStop(1, '#2d3748');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(w/2, h/2, w/2 - 4, 0, Math.PI * 2);
            ctx.fill();
            
            var isMale = this.data.gender === 'male';
            var centerX = w / 2;
            var centerY = h / 2;
            
            // 身体
            ctx.fillStyle = isMale ? '#4a5568' : '#e53e3e';
            ctx.fillRect(centerX - 25, centerY + 25, 50, 35);
            
            // 头部
            ctx.fillStyle = '#fbd38d';
            ctx.beginPath();
            ctx.arc(centerX, centerY - 5, 35, 0, Math.PI * 2);
            ctx.fill();
            
            // 头发
            ctx.fillStyle = isMale ? '#2d3748' : '#8b4513';
            if (isMale) {
                ctx.beginPath();
                ctx.arc(centerX, centerY - 20, 28, Math.PI, 0);
                ctx.fill();
            } else {
                ctx.beginPath();
                ctx.arc(centerX, centerY - 15, 32, Math.PI * 0.75, Math.PI * 0.25);
                ctx.fill();
                ctx.fillRect(centerX - 35, centerY - 15, 10, 50);
                ctx.fillRect(centerX + 25, centerY - 15, 10, 50);
            }
            
            // 眼睛
            ctx.fillStyle = '#2d3748';
            ctx.beginPath();
            ctx.arc(centerX - 12, centerY - 5, 4, 0, Math.PI * 2);
            ctx.arc(centerX + 12, centerY - 5, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // 嘴巴
            ctx.strokeStyle = '#2d3748';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, centerY + 10, 8, 0.1 * Math.PI, 0.9 * Math.PI);
            ctx.stroke();
            
            // 领带/装饰
            if (isMale) {
                ctx.fillStyle = '#e53e3e';
                ctx.beginPath();
                ctx.moveTo(centerX, centerY + 25);
                ctx.lineTo(centerX - 6, centerY + 45);
                ctx.lineTo(centerX, centerY + 55);
                ctx.lineTo(centerX + 6, centerY + 45);
                ctx.closePath();
                ctx.fill();
            }
        },
        
        /**
         * 编辑姓名
         */
        _editName: function() {
            var self = this;
            var currentName = this.data.name;
            
            var newName = prompt('请输入新名称（2-8个字符）：', currentName);
            
            if (newName && newName.trim().length >= 2 && newName.trim().length <= 8) {
                this.data.name = newName.trim();
                this._saveData();
                this._updatePanel();
                this._updateAvatarButton();
                
                // 更新角色面板中的名字
                if (window.CharacterPanel && CharacterPanel.isVisible) {
                    CharacterPanel._render();
                }
            } else if (newName !== null) {
                alert('名称需要2-8个字符！');
            }
        },
        
        /**
         * 切换性别
         */
        _toggleGender: function() {
            this.data.gender = this.data.gender === 'male' ? 'female' : 'male';
            this._saveData();
            this._updatePanel();
            this._renderProfileAvatar();
            this._renderMiniAvatar();
            
            if (window.CharacterPanel && CharacterPanel.isVisible) {
                CharacterPanel._render();
            }
        },
        
        /**
         * 获取经验值
         */
        addExp: function(amount) {
            if (amount <= 0) return;
            
            this.data.exp += amount;
            
            // 检查升级
            while (this.data.level < 20 && this.data.exp >= LEVEL_EXP_TABLE[this.data.level]) {
                this.data.level++;
                this._showLevelUp();
            }
            
            this._saveData();
            this._updateAvatarButton();
            
            if (this.isVisible) {
                this._updatePanel();
            }
            
            console.log('[ProfileSystem] 获得经验:', amount, '当前等级:', this.data.level);
        },
        
        /**
         * 显示升级特效
         */
        _showLevelUp: function() {
            var notice = document.createElement('div');
            notice.className = 'level-up-notice';
            notice.innerHTML = [
                '<div class="level-up-icon">⭐</div>',
                '<div class="level-up-text">等级提升！</div>',
                '<div class="level-up-level">Lv.' + this.data.level + '</div>',
                '<div class="level-up-title">' + this._getTitle() + '</div>'
            ].join('');
            
            document.body.appendChild(notice);
            
            setTimeout(function() {
                notice.classList.add('fadeout');
                setTimeout(function() {
                    notice.remove();
                }, 500);
            }, 2000);
        },
        
        /**
         * 获取玩家名称
         */
        getName: function() {
            return this.data.name;
        },
        
        /**
         * 获取玩家等级
         */
        getLevel: function() {
            return this.data.level;
        }
    };

})();
