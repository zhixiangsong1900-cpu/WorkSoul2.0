/**
 * =========================================================
 * 打工魂：阴间电梯 - 人才获取（抽卡）系统
 * =========================================================
 * 抽卡 = 招聘/猎头
 * 双卡池：校招现场（金币）、高端猎头（钻石/券）
 */

(function() {
    'use strict';

    // =========================================================
    // 人才库定义
    // =========================================================
    var TalentRarity = {
        N: 'N',      // 实习生
        R: 'R',      // 普通员工
        SR: 'SR',    // 经理/主管
        SSR: 'SSR'   // 合伙人/大佬
    };

    // 完整的人才模板库
    var TALENT_POOL = {
        // N级 - 实习生 (最常见)
        N: [
            { id: 'intern_a', name: '实习生·小明', title: '打杂专员', attack: 5, defense: 3, skill: '端茶倒水', avatar: '😅' },
            { id: 'intern_b', name: '实习生·小红', title: '复印机操作员', attack: 4, defense: 4, skill: '复印加速', avatar: '😊' },
            { id: 'intern_c', name: '实习生·阿杰', title: '外卖接收员', attack: 6, defense: 2, skill: '抢单达人', avatar: '🤓' },
            { id: 'intern_d', name: '实习生·小美', title: '会议室占位员', attack: 3, defense: 5, skill: '提前占座', avatar: '😇' },
            { id: 'intern_e', name: '实习生·大壮', title: '搬运工', attack: 8, defense: 1, skill: '力大无穷', avatar: '💪' }
        ],
        // R级 - 普通员工
        R: [
            { id: 'staff_a', name: '员工·张三', title: '资深划水员', attack: 12, defense: 8, skill: '摸鱼大法', avatar: '🧑‍💼' },
            { id: 'staff_b', name: '员工·李四', title: 'Excel专家', attack: 10, defense: 10, skill: '表格精通', avatar: '👨‍💻' },
            { id: 'staff_c', name: '员工·王五', title: 'PPT美化师', attack: 8, defense: 12, skill: '动画加成', avatar: '👩‍💼' },
            { id: 'staff_d', name: '员工·赵六', title: '会议记录员', attack: 9, defense: 11, skill: '速记', avatar: '📝' },
            { id: 'staff_e', name: '员工·钱七', title: '茶水间话事人', attack: 11, defense: 9, skill: '情报收集', avatar: '☕' }
        ],
        // SR级 - 经理/主管
        SR: [
            { id: 'manager_a', name: '经理·老王', title: '项目经理', attack: 25, defense: 20, skill: '甩锅', avatar: '👔' },
            { id: 'manager_b', name: '主管·刘姐', title: '人事主管', attack: 18, defense: 28, skill: 'PUA话术', avatar: '👩‍💼' },
            { id: 'manager_c', name: '总监·陈总', title: '技术总监', attack: 30, defense: 15, skill: '代码审查', avatar: '🤖' },
            { id: 'director_a', name: '总监·马总', title: '销售总监', attack: 28, defense: 18, skill: '画饼充饥', avatar: '📊' }
        ],
        // SSR级 - 合伙人/大佬
        SSR: [
            { id: 'partner_a', name: '合伙人·李总', title: '联合创始人', attack: 50, defense: 40, skill: '期权诱惑', avatar: '💎' },
            { id: 'partner_b', name: 'CEO·张总', title: '首席执行官', attack: 45, defense: 45, skill: '全员加班', avatar: '👑' },
            { id: 'cto_a', name: 'CTO·王总', title: '首席技术官', attack: 55, defense: 35, skill: '技术碾压', avatar: '🚀' },
            { id: 'cfo_a', name: 'CFO·钱总', title: '首席财务官', attack: 35, defense: 55, skill: '成本控制', avatar: '💰' }
        ]
    };

    // 概率配置
    var GACHA_RATES = {
        campus: {  // 校招现场
            N: 60,
            R: 35,
            SR: 4.5,
            SSR: 0.5
        },
        executive: {  // 高端猎头
            N: 0,
            R: 50,
            SR: 40,
            SSR: 10
        }
    };

    // 费用配置
    var GACHA_COSTS = {
        campus: {
            single: { gold: 100 },
            multi: { gold: 900 }  // 10连9折
        },
        executive: {
            single: { diamond: 1, ticket: 1 },  // 钻石或券
            multi: { diamond: 10, ticket: 10 }
        }
    };

    window.GachaSystem = {
        isVisible: false,
        currentPool: 'campus',
        resultCards: [],
        isAnimating: false,

        /**
         * 初始化
         */
        init: function() {
            this._createElements();
            this._bindEvents();
            console.log('[GachaSystem] 人才获取系统初始化完成');
        },

        /**
         * 创建DOM元素
         */
        _createElements: function() {
            if (document.getElementById('gacha-panel')) return;

            var panel = document.createElement('div');
            panel.id = 'gacha-panel';
            panel.className = 'gacha-panel hidden';
            panel.innerHTML = this._generateHTML();

            document.getElementById('game-container').appendChild(panel);

            // 创建结果展示面板
            var resultPanel = document.createElement('div');
            resultPanel.id = 'gacha-result';
            resultPanel.className = 'gacha-result hidden';
            document.getElementById('game-container').appendChild(resultPanel);

            // 创建动画面板
            var animPanel = document.createElement('div');
            animPanel.id = 'gacha-animation';
            animPanel.className = 'gacha-animation hidden';
            animPanel.innerHTML = [
                '<div class="printer-container">',
                '  <div class="printer-body">',
                '    <div class="printer-slot"></div>',
                '    <div class="printer-paper"></div>',
                '  </div>',
                '  <div class="printer-text">📄 打印简历中...</div>',
                '</div>'
            ].join('\n');
            document.getElementById('game-container').appendChild(animPanel);
        },

        /**
         * 生成主界面HTML
         */
        _generateHTML: function() {
            return [
                '<div class="gacha-bg">',
                '  <!-- 顶部栏 -->',
                '  <div class="gacha-header">',
                '    <div class="gacha-title">📋 人才获取中心</div>',
                '    <button class="gacha-close" id="gacha-close">✕</button>',
                '  </div>',
                '  ',
                '  <!-- 资源栏 -->',
                '  <div class="gacha-resources">',
                '    <div class="res-item"><span class="res-icon">💰</span><span class="res-value" id="gacha-gold">0</span><span class="res-name">加班费</span></div>',
                '    <div class="res-item"><span class="res-icon">💎</span><span class="res-value" id="gacha-diamond">0</span><span class="res-name">期权</span></div>',
                '    <div class="res-item"><span class="res-icon">🎫</span><span class="res-value" id="gacha-ticket">0</span><span class="res-name">猎头券</span></div>',
                '  </div>',
                '  ',
                '  <!-- 双卡池区域 -->',
                '  <div class="gacha-pools">',
                '    <!-- 左侧：校招现场 -->',
                '    <div class="pool-card pool-campus" id="pool-campus">',
                '      <div class="pool-banner">',
                '        <div class="pool-icon">🎓</div>',
                '        <div class="pool-name">校招现场</div>',
                '        <div class="pool-subtitle">Campus Recruiting</div>',
                '      </div>',
                '      <div class="pool-preview">',
                '        <div class="preview-card n-card">N</div>',
                '        <div class="preview-card r-card">R</div>',
                '        <div class="preview-card sr-card">SR</div>',
                '      </div>',
                '      <div class="pool-desc">"应届生，便宜好用，耐磨抗造。"</div>',
                '      <div class="pool-rates">SSR: 0.5% | SR: 4.5% | R: 35%</div>',
                '      <div class="pool-buttons">',
                '        <button class="pull-btn pull-single" data-pool="campus" data-count="1">',
                '          <span>筛选一份简历</span>',
                '          <span class="pull-cost">💰100</span>',
                '        </button>',
                '        <button class="pull-btn pull-multi" data-pool="campus" data-count="10">',
                '          <span>批量筛选(×10)</span>',
                '          <span class="pull-cost">💰900</span>',
                '        </button>',
                '      </div>',
                '    </div>',
                '    ',
                '    <!-- 右侧：高端猎头 -->',
                '    <div class="pool-card pool-executive" id="pool-executive">',
                '      <div class="pool-banner">',
                '        <div class="pool-icon">👑</div>',
                '        <div class="pool-name">高端猎头</div>',
                '        <div class="pool-subtitle">Executive Search</div>',
                '      </div>',
                '      <div class="pool-preview">',
                '        <div class="preview-card r-card">R</div>',
                '        <div class="preview-card sr-card">SR</div>',
                '        <div class="preview-card ssr-card">SSR</div>',
                '      </div>',
                '      <div class="pool-desc">"行业大牛，自带资源，敢怼老板。"</div>',
                '      <div class="pool-rates">SSR: 10% | SR: 40% | R: 50%</div>',
                '      <div class="pool-buttons">',
                '        <button class="pull-btn pull-single gold-btn" data-pool="executive" data-count="1">',
                '          <span>发送 Offer</span>',
                '          <span class="pull-cost">💎1 / 🎫1</span>',
                '        </button>',
                '        <button class="pull-btn pull-multi gold-btn" data-pool="executive" data-count="10">',
                '          <span>挖整个部门(×10)</span>',
                '          <span class="pull-cost">💎10 / 🎫10</span>',
                '        </button>',
                '      </div>',
                '    </div>',
                '  </div>',
                '  ',
                '  <!-- 底部提示 -->',
                '  <div class="gacha-footer">',
                '    <span>💡 提示：高端猎头保底10次必出SR，100次必出SSR</span>',
                '  </div>',
                '</div>'
            ].join('\n');
        },

        /**
         * 绑定事件
         */
        _bindEvents: function() {
            var self = this;

            // 关闭按钮
            document.getElementById('gacha-close').addEventListener('click', function() {
                self.hide();
            });

            // 抽卡按钮
            var pullBtns = document.querySelectorAll('.pull-btn');
            pullBtns.forEach(function(btn) {
                btn.addEventListener('click', function() {
                    var pool = this.dataset.pool;
                    var count = parseInt(this.dataset.count);
                    self._doPull(pool, count);
                });
            });
        },

        /**
         * 显示界面
         */
        show: function() {
            this.isVisible = true;
            this._updateResources();
            document.getElementById('gacha-panel').classList.remove('hidden');
        },

        /**
         * 隐藏界面
         */
        hide: function() {
            this.isVisible = false;
            document.getElementById('gacha-panel').classList.add('hidden');
        },

        /**
         * 更新资源显示
         */
        _updateResources: function() {
            var gold = window.LobbyScene ? LobbyScene.playerData.gold : 0;
            var diamond = window.LobbyScene ? (LobbyScene.playerData.diamond || 0) : 0;
            var ticket = window.LobbyScene ? (LobbyScene.playerData.ticket || 0) : 0;

            document.getElementById('gacha-gold').textContent = gold;
            document.getElementById('gacha-diamond').textContent = diamond;
            document.getElementById('gacha-ticket').textContent = ticket;
        },

        /**
         * 执行抽卡
         */
        _doPull: function(pool, count) {
            if (this.isAnimating) return;

            // 检查费用
            if (!this._checkCost(pool, count)) {
                if (window.HRBot) {
                    HRBot.speak(pool === 'campus' ? '加班费不足！' : '期权或猎头券不足！');
                }
                return;
            }

            // 扣除费用
            this._deductCost(pool, count);
            this._updateResources();

            // 执行抽卡
            this.resultCards = [];
            for (var i = 0; i < count; i++) {
                var card = this._pullOne(pool);
                this.resultCards.push(card);
            }

            // 播放动画
            this._playAnimation(count);
        },

        /**
         * 检查费用
         */
        _checkCost: function(pool, count) {
            var cost = count === 1 ? GACHA_COSTS[pool].single : GACHA_COSTS[pool].multi;
            var playerData = window.LobbyScene ? LobbyScene.playerData : {};

            if (pool === 'campus') {
                return (playerData.gold || 0) >= cost.gold;
            } else {
                // 高端猎头：优先使用券，其次钻石
                var ticket = playerData.ticket || 0;
                var diamond = playerData.diamond || 0;
                return ticket >= cost.ticket || diamond >= cost.diamond;
            }
        },

        /**
         * 扣除费用
         */
        _deductCost: function(pool, count) {
            var cost = count === 1 ? GACHA_COSTS[pool].single : GACHA_COSTS[pool].multi;
            var playerData = window.LobbyScene ? LobbyScene.playerData : {};

            if (pool === 'campus') {
                playerData.gold -= cost.gold;
            } else {
                // 优先使用券
                if ((playerData.ticket || 0) >= cost.ticket) {
                    playerData.ticket -= cost.ticket;
                } else {
                    playerData.diamond -= cost.diamond;
                }
            }
        },

        /**
         * 单次抽卡
         */
        _pullOne: function(pool) {
            var rates = GACHA_RATES[pool];
            var roll = Math.random() * 100;
            var rarity;

            if (roll < rates.SSR) {
                rarity = TalentRarity.SSR;
            } else if (roll < rates.SSR + rates.SR) {
                rarity = TalentRarity.SR;
            } else if (roll < rates.SSR + rates.SR + rates.R) {
                rarity = TalentRarity.R;
            } else {
                rarity = TalentRarity.N;
            }

            // 从对应稀有度池中随机选择
            var pool = TALENT_POOL[rarity];
            var template = pool[Math.floor(Math.random() * pool.length)];

            // 创建实例
            return {
                instanceId: 'talent_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                templateId: template.id,
                name: template.name,
                title: template.title,
                rarity: rarity,
                attack: template.attack,
                defense: template.defense,
                skill: template.skill,
                avatar: template.avatar,
                isNew: true
            };
        },

        /**
         * 播放抽卡动画
         */
        _playAnimation: function(count) {
            var self = this;
            this.isAnimating = true;

            var animPanel = document.getElementById('gacha-animation');
            var printerText = animPanel.querySelector('.printer-text');
            var printerBody = animPanel.querySelector('.printer-body');

            animPanel.classList.remove('hidden');

            // 阶段1：打印机震动
            printerBody.classList.add('shaking');
            printerText.textContent = '📄 打印简历中...';

            // 阶段2：纸张吐出
            setTimeout(function() {
                printerText.textContent = '📄 滋滋滋...';
                var paper = animPanel.querySelector('.printer-paper');
                paper.classList.add('printing');
            }, 800);

            // 阶段3：显示结果
            setTimeout(function() {
                animPanel.classList.add('hidden');
                printerBody.classList.remove('shaking');
                animPanel.querySelector('.printer-paper').classList.remove('printing');
                
                self.isAnimating = false;
                self._showResults(count);
            }, 2000);
        },

        /**
         * 显示结果
         */
        _showResults: function(count) {
            var resultPanel = document.getElementById('gacha-result');
            var self = this;

            if (count === 1) {
                // 单抽结果
                resultPanel.innerHTML = this._generateSingleResult(this.resultCards[0]);
            } else {
                // 十连结果
                resultPanel.innerHTML = this._generateMultiResult(this.resultCards);
            }

            resultPanel.classList.remove('hidden');

            // 绑定确认按钮
            var confirmBtn = resultPanel.querySelector('.result-confirm');
            if (confirmBtn) {
                confirmBtn.addEventListener('click', function() {
                    self._confirmResults();
                });
            }

            // 绑定卡牌点击（十连时）
            var cards = resultPanel.querySelectorAll('.result-card');
            cards.forEach(function(card, index) {
                card.addEventListener('click', function() {
                    self._showCardDetail(self.resultCards[index]);
                });
            });
        },

        /**
         * 生成单抽结果HTML
         */
        _generateSingleResult: function(card) {
            var rarityClass = card.rarity.toLowerCase();
            var isRare = card.rarity === 'SR' || card.rarity === 'SSR';

            return [
                '<div class="result-single ' + (isRare ? 'rare-result' : '') + '">',
                '  <div class="result-stamp ' + rarityClass + '-stamp">' + (isRare ? 'URGENT!' : '录用') + '</div>',
                '  <div class="result-card-large ' + rarityClass + '-card">',
                '    <div class="card-rarity">' + card.rarity + '</div>',
                '    <div class="card-avatar">' + card.avatar + '</div>',
                '    <div class="card-name">' + card.name + '</div>',
                '    <div class="card-title">' + card.title + '</div>',
                '    <div class="card-stats">',
                '      <span>⚔️ ' + card.attack + '</span>',
                '      <span>🛡️ ' + card.defense + '</span>',
                '    </div>',
                '    <div class="card-skill">技能: ' + card.skill + '</div>',
                '  </div>',
                '  <button class="result-confirm">[ 确定入职 ]</button>',
                '</div>'
            ].join('\n');
        },

        /**
         * 生成十连结果HTML
         */
        _generateMultiResult: function(cards) {
            var cardsHtml = cards.map(function(card, i) {
                var rarityClass = card.rarity.toLowerCase();
                return [
                    '<div class="result-card ' + rarityClass + '-card" data-index="' + i + '">',
                    '  <div class="mini-rarity">' + card.rarity + '</div>',
                    '  <div class="mini-avatar">' + card.avatar + '</div>',
                    '  <div class="mini-name">' + card.name.split('·')[1] + '</div>',
                    '</div>'
                ].join('\n');
            }).join('\n');

            return [
                '<div class="result-multi">',
                '  <div class="result-title">📋 本次招聘结果</div>',
                '  <div class="result-grid">',
                cardsHtml,
                '  </div>',
                '  <button class="result-confirm">[ 全部入职 ]</button>',
                '</div>'
            ].join('\n');
        },

        /**
         * 显示卡牌详情
         */
        _showCardDetail: function(card) {
            var rarityClass = card.rarity.toLowerCase();
            var detail = document.createElement('div');
            detail.className = 'card-detail-popup';
            detail.innerHTML = [
                '<div class="detail-overlay"></div>',
                '<div class="detail-content ' + rarityClass + '-border">',
                '  <div class="detail-rarity">' + card.rarity + '</div>',
                '  <div class="detail-avatar">' + card.avatar + '</div>',
                '  <div class="detail-name">' + card.name + '</div>',
                '  <div class="detail-title">' + card.title + '</div>',
                '  <div class="detail-stats">',
                '    <div class="stat-row"><span>内卷力 (ATK)</span><span>' + card.attack + '</span></div>',
                '    <div class="stat-row"><span>摸鱼力 (DEF)</span><span>' + card.defense + '</span></div>',
                '  </div>',
                '  <div class="detail-skill">',
                '    <span class="skill-label">专属技能</span>',
                '    <span class="skill-name">' + card.skill + '</span>',
                '  </div>',
                '  <button class="detail-close">[ 关闭 ]</button>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(detail);

            detail.querySelector('.detail-close').addEventListener('click', function() {
                detail.remove();
            });
            detail.querySelector('.detail-overlay').addEventListener('click', function() {
                detail.remove();
            });
        },

        /**
         * 确认结果，保存到玩家数据
         */
        _confirmResults: function() {
            var self = this;

            // 将抽到的角色添加到玩家数据
            this.resultCards.forEach(function(card) {
                self._addToInventory(card);
            });

            // 隐藏结果面板
            document.getElementById('gacha-result').classList.add('hidden');

            // 更新资源显示
            this._updateResources();

            // 触发教程事件
            if (window.TutorialManager && TutorialManager.currentStep === TutorialStep.GACHA_UNLOCK) {
                TutorialManager.completeAction('gacha_complete');
                this.hide();
            }
        },

        /**
         * 添加到库存
         */
        _addToInventory: function(card) {
            if (!window.StaffSystem) return;
            
            // 检查是否重复
            var existing = StaffSystem.ownedStaff.find(function(s) {
                return s.templateId === card.templateId;
            });

            if (existing) {
                // 重复角色转换为碎片
                var fragments = { N: 5, R: 10, SR: 30, SSR: 100, UR: 200 }[card.rarity] || 5;
                if (window.LobbyScene) {
                    LobbyScene.playerData.fragments = (LobbyScene.playerData.fragments || 0) + fragments;
                }
                console.log('[Gacha] 重复角色，转换为', fragments, '碎片');
            } else {
                // 新角色，添加到员工系统
                var rarityMultiplier = { N: 1.0, R: 1.2, SR: 1.5, SSR: 2.0, UR: 3.0 }[card.rarity] || 1.0;
                var newStaff = {
                    instanceId: card.instanceId,
                    templateId: card.templateId,
                    name: card.name,
                    type: 'gacha',
                    rarity: { 
                        name: card.rarity, 
                        color: LootRarity[card.rarity] ? LootRarity[card.rarity].color : '#888',
                        multiplier: rarityMultiplier
                    },
                    stats: {
                        hp: 50 + card.defense * 2,
                        attack: card.attack,
                        defense: card.defense,
                        speed: 100
                    },
                    skills: [card.skill],
                    appearance: {
                        bodyColor: this._getRandomColor(),
                        tieColor: '#aa0000',
                        avatar: card.avatar
                    },
                    quotes: ['报到！', '收到！', '加油！'],
                    isDeployed: false,
                    acquiredTime: Date.now(),
                    level: 1,
                    exp: 0
                };
                
                StaffSystem.ownedStaff.push(newStaff);
                StaffSystem._saveData();
                console.log('[Gacha] 新员工入职:', newStaff.name, '总人数:', StaffSystem.ownedStaff.length);
            }
        },
        
        /**
         * 生成随机颜色
         */
        _getRandomColor: function() {
            var colors = ['#3498db', '#e74c3c', '#2ecc71', '#f39c12', '#9b59b6', '#1abc9c'];
            return colors[Math.floor(Math.random() * colors.length)];
        }
    };

})();


