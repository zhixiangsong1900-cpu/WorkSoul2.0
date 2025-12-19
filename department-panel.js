/**
 * =========================================================
 * 打工魂：阴间电梯 - 部门系统（联盟）
 * =========================================================
 * 10级解锁，包含部门成员、部门商店、部门聊天等
 */

(function() {
    'use strict';

    // 解锁等级
    var UNLOCK_LEVEL = 10;

    // 部门职位
    var DeptPosition = {
        LEADER: { name: '部门总监', icon: '👔', color: '#ffd700' },
        VICE: { name: '副总监', icon: '🎖️', color: '#c0c0c0' },
        MANAGER: { name: '经理', icon: '📋', color: '#cd7f32' },
        MEMBER: { name: '普通员工', icon: '👤', color: '#888888' }
    };

    // 模拟部门成员（假数据）
    var FAKE_MEMBERS = [
        { name: '氪不容缓', level: 58, position: DeptPosition.LEADER, power: 4637731, online: true, avatar: '😎' },
        { name: '摸鱼大师', level: 45, position: DeptPosition.VICE, power: 2156000, online: true, avatar: '🐟' },
        { name: '加班狂魔', level: 42, position: DeptPosition.MANAGER, power: 1892000, online: false, avatar: '💪' },
        { name: '咖啡续命', level: 38, position: DeptPosition.MEMBER, power: 1245000, online: true, avatar: '☕' },
        { name: '键盘侠客', level: 35, position: DeptPosition.MEMBER, power: 987000, online: false, avatar: '⌨️' },
        { name: '表格杀手', level: 32, position: DeptPosition.MEMBER, power: 756000, online: true, avatar: '📊' },
        { name: 'PPT达人', level: 28, position: DeptPosition.MEMBER, power: 523000, online: false, avatar: '📽️' },
        { name: '会议终结者', level: 25, position: DeptPosition.MEMBER, power: 412000, online: true, avatar: '🗣️' }
    ];

    // 部门商店物品
    var DEPT_SHOP_ITEMS = [
        { id: 'dept_coffee', name: '部门咖啡券', icon: '☕', price: 100, currency: 'dept', desc: '恢复50精力', stock: 5 },
        { id: 'dept_boost', name: '团建增益', icon: '🎉', price: 200, currency: 'dept', desc: '全队攻击+10%（1局）', stock: 3 },
        { id: 'dept_shield', name: '部门保险', icon: '🛡️', price: 500, currency: 'dept', desc: '死亡不扣金币（1次）', stock: 1 },
        { id: 'dept_ticket', name: '高级猎头券', icon: '🎫', price: 1000, currency: 'dept', desc: '获得1张SR以上招聘券', stock: 2 },
        { id: 'dept_skin', name: '部门工牌', icon: '🏷️', price: 2000, currency: 'dept', desc: '专属部门标识', stock: 1 }
    ];

    // 模拟部门聊天
    var FAKE_CHAT = [
        { sender: '氪不容缓', content: '今天目标：全员通关B5层', time: '10:30' },
        { sender: '摸鱼大师', content: '收到，已经在摸了', time: '10:32' },
        { sender: '系统', content: '【加班狂魔】完成了B4层挑战', time: '10:35', isSystem: true },
        { sender: '咖啡续命', content: '有人一起打Boss吗', time: '10:40' },
        { sender: '键盘侠客', content: '等我5分钟，喝完咖啡就来', time: '10:41' },
        { sender: '系统', content: '【表格杀手】向部门捐献了500加班费', time: '10:45', isSystem: true },
        { sender: '氪不容缓', content: '下午3点组队打团本，有空的报名', time: '10:50' }
    ];

    window.DepartmentPanel = {
        isVisible: false,
        container: null,
        currentTab: 'info',  // info, members, shop, chat
        
        // 玩家部门数据
        playerDept: null,
        deptPoints: 500,  // 部门积分
        
        /**
         * 初始化
         */
        init: function() {
            this._loadData();
            console.log('[DepartmentPanel] 部门系统初始化完成');
        },
        
        /**
         * 加载数据
         */
        _loadData: function() {
            try {
                var saved = localStorage.getItem('worksoul_department');
                if (saved) {
                    var data = JSON.parse(saved);
                    this.playerDept = data.playerDept;
                    this.deptPoints = data.deptPoints || 500;
                }
            } catch (e) {
                console.warn('[DepartmentPanel] 加载失败');
            }
        },
        
        /**
         * 保存数据
         */
        _saveData: function() {
            localStorage.setItem('worksoul_department', JSON.stringify({
                playerDept: this.playerDept,
                deptPoints: this.deptPoints
            }));
        },
        
        /**
         * 检查是否解锁
         */
        isUnlocked: function() {
            if (!window.ProfileSystem) return false;
            return ProfileSystem.getLevel() >= UNLOCK_LEVEL;
        },
        
        /**
         * 显示未解锁提示
         */
        showLockedTip: function() {
            var currentLevel = window.ProfileSystem ? ProfileSystem.getLevel() : 1;
            var needed = UNLOCK_LEVEL - currentLevel;
            
            var tip = document.createElement('div');
            tip.className = 'dept-locked-tip';
            tip.innerHTML = [
                '<div class="tip-icon">🔒</div>',
                '<div class="tip-title">部门功能未解锁</div>',
                '<div class="tip-desc">达到 <span class="highlight">Lv.' + UNLOCK_LEVEL + '</span> 即可创建或加入部门</div>',
                '<div class="tip-progress">当前等级: Lv.' + currentLevel + ' (还需 ' + needed + ' 级)</div>',
                '<button class="tip-close-btn">我知道了</button>'
            ].join('');
            
            tip.style.cssText = [
                'position: fixed',
                'top: 50%',
                'left: 50%',
                'transform: translate(-50%, -50%)',
                'background: linear-gradient(180deg, #2d3436, #1a1a2e)',
                'border: 3px solid #666',
                'border-radius: 15px',
                'padding: 30px',
                'text-align: center',
                'z-index: 9999',
                'font-family: Courier New, monospace',
                'box-shadow: 0 0 30px rgba(0,0,0,0.8)'
            ].join(';');
            
            document.body.appendChild(tip);
            
            tip.querySelector('.tip-close-btn').onclick = function() {
                tip.remove();
            };
            
            // 添加样式
            this._injectLockedTipStyles();
        },
        
        _injectLockedTipStyles: function() {
            if (document.getElementById('dept-locked-styles')) return;
            
            var style = document.createElement('style');
            style.id = 'dept-locked-styles';
            style.textContent = [
                '.dept-locked-tip .tip-icon { font-size: 48px; margin-bottom: 15px; }',
                '.dept-locked-tip .tip-title { font-size: 20px; color: #ff6600; font-weight: bold; margin-bottom: 10px; }',
                '.dept-locked-tip .tip-desc { font-size: 14px; color: #aaa; margin-bottom: 10px; }',
                '.dept-locked-tip .tip-desc .highlight { color: #00ff88; font-weight: bold; }',
                '.dept-locked-tip .tip-progress { font-size: 12px; color: #888; margin-bottom: 20px; }',
                '.dept-locked-tip .tip-close-btn { padding: 10px 30px; background: linear-gradient(180deg, #444, #333); border: 2px solid #666; color: #fff; font-size: 14px; font-family: Courier New; cursor: pointer; border-radius: 8px; }'
            ].join('\n');
            document.head.appendChild(style);
        },
        
        /**
         * 显示部门面板
         */
        show: function() {
            // 检查是否解锁
            if (!this.isUnlocked()) {
                this.showLockedTip();
                return;
            }
            
            // 检查是否有部门
            if (!this.playerDept) {
                this._showJoinOrCreate();
                return;
            }
            
            this._createPanel();
            this.container.classList.remove('hidden');
            this.isVisible = true;
            this._switchTab(this.currentTab);
        },
        
        /**
         * 隐藏
         */
        hide: function() {
            if (this.container) {
                this.container.classList.add('hidden');
            }
            this.isVisible = false;
        },
        
        /**
         * 显示加入/创建部门界面
         */
        _showJoinOrCreate: function() {
            var self = this;
            
            var overlay = document.createElement('div');
            overlay.className = 'dept-join-overlay';
            overlay.innerHTML = [
                '<div class="dept-join-panel">',
                '  <div class="join-header">',
                '    <span class="join-title">🏢 部门系统</span>',
                '    <button class="join-close">×</button>',
                '  </div>',
                '  <div class="join-body">',
                '    <div class="join-tip">加入部门与同事并肩作战，共同获取更多福利！</div>',
                '    <div class="join-options">',
                '      <div class="join-option" id="opt-create">',
                '        <div class="opt-icon">🏗️</div>',
                '        <div class="opt-title">创建部门</div>',
                '        <div class="opt-desc">成为部门总监<br>消耗 1000 加班费</div>',
                '      </div>',
                '      <div class="join-option" id="opt-join">',
                '        <div class="opt-icon">🤝</div>',
                '        <div class="opt-title">加入部门</div>',
                '        <div class="opt-desc">申请加入现有部门<br>免费</div>',
                '      </div>',
                '    </div>',
                '    <div class="recommend-depts">',
                '      <div class="recommend-title">📋 推荐部门</div>',
                '      <div class="dept-list" id="recommend-list"></div>',
                '    </div>',
                '  </div>',
                '</div>'
            ].join('');
            
            document.body.appendChild(overlay);
            this._injectJoinStyles();
            
            // 生成推荐部门
            var listEl = document.getElementById('recommend-list');
            var recommendDepts = [
                { name: '[九州]逐鹿九州', leader: '氪不容缓', members: 98, level: 11, power: 4637731566 },
                { name: '[摸鱼]划水天堂', leader: '摸鱼大师', members: 45, level: 8, power: 1256000000 },
                { name: '[内卷]996俱乐部', leader: '加班狂魔', members: 72, level: 9, power: 2890000000 }
            ];
            
            recommendDepts.forEach(function(dept) {
                var item = document.createElement('div');
                item.className = 'dept-item';
                item.innerHTML = [
                    '<div class="dept-info">',
                    '  <div class="dept-name">' + dept.name + '</div>',
                    '  <div class="dept-meta">',
                    '    <span>👤 ' + dept.members + '/100</span>',
                    '    <span>Lv.' + dept.level + '</span>',
                    '  </div>',
                    '</div>',
                    '<button class="apply-btn">申请</button>'
                ].join('');
                
                item.querySelector('.apply-btn').onclick = function() {
                    self._applyToDept(dept);
                    overlay.remove();
                };
                
                listEl.appendChild(item);
            });
            
            // 绑定事件
            overlay.querySelector('.join-close').onclick = function() {
                overlay.remove();
            };
            
            document.getElementById('opt-create').onclick = function() {
                self._createDept();
                overlay.remove();
            };
            
            document.getElementById('opt-join').onclick = function() {
                // 滚动到推荐列表
                listEl.scrollIntoView({ behavior: 'smooth' });
            };
        },
        
        _injectJoinStyles: function() {
            if (document.getElementById('dept-join-styles')) return;
            
            var style = document.createElement('style');
            style.id = 'dept-join-styles';
            style.textContent = [
                '.dept-join-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.9); display: flex; justify-content: center; align-items: center; z-index: 600; font-family: Courier New; }',
                '.dept-join-panel { width: 90%; max-width: 400px; max-height: 85%; background: linear-gradient(180deg, #2d3436, #1a1a2e); border: 3px solid #00ff88; border-radius: 15px; overflow: hidden; display: flex; flex-direction: column; }',
                '.join-header { display: flex; justify-content: space-between; align-items: center; padding: 15px 20px; background: #1a1a2e; border-bottom: 2px solid #333; }',
                '.join-title { font-size: 18px; color: #00ff88; font-weight: bold; }',
                '.join-close { width: 30px; height: 30px; background: #c53030; border: none; color: #fff; font-size: 18px; cursor: pointer; border-radius: 5px; }',
                '.join-body { padding: 20px; overflow-y: auto; flex: 1; }',
                '.join-tip { font-size: 13px; color: #aaa; text-align: center; margin-bottom: 20px; }',
                '.join-options { display: flex; gap: 15px; margin-bottom: 25px; }',
                '.join-option { flex: 1; background: #1a1a2e; border: 2px solid #444; border-radius: 10px; padding: 20px; text-align: center; cursor: pointer; transition: all 0.2s; }',
                '.join-option:hover { border-color: #00ff88; background: rgba(0,255,136,0.1); }',
                '.opt-icon { font-size: 36px; margin-bottom: 10px; }',
                '.opt-title { font-size: 14px; color: #fff; font-weight: bold; margin-bottom: 8px; }',
                '.opt-desc { font-size: 11px; color: #888; line-height: 1.4; }',
                '.recommend-title { font-size: 14px; color: #aaa; margin-bottom: 10px; padding-bottom: 8px; border-bottom: 1px solid #333; }',
                '.dept-list { display: flex; flex-direction: column; gap: 10px; }',
                '.dept-item { display: flex; justify-content: space-between; align-items: center; background: #1a1a2e; border: 1px solid #444; border-radius: 8px; padding: 12px; }',
                '.dept-name { font-size: 13px; color: #fff; margin-bottom: 5px; }',
                '.dept-meta { font-size: 11px; color: #888; display: flex; gap: 10px; }',
                '.apply-btn { padding: 8px 15px; background: linear-gradient(180deg, #2f855a, #276749); border: 1px solid #48bb78; color: #fff; font-size: 12px; cursor: pointer; border-radius: 5px; }'
            ].join('\n');
            document.head.appendChild(style);
        },
        
        /**
         * 创建部门
         */
        _createDept: function() {
            var name = prompt('请输入部门名称（2-8个字）：');
            if (!name || name.length < 2 || name.length > 8) {
                alert('部门名称需要2-8个字');
                return;
            }
            
            // 检查加班费
            var playerGold = window.TutorialManager ? TutorialManager.playerData.gold : 0;
            if (playerGold < 1000) {
                alert('加班费不足！创建部门需要1000加班费');
                return;
            }
            
            // 扣除费用
            if (window.TutorialManager) {
                TutorialManager.playerData.gold -= 1000;
            }
            
            // 创建部门
            var playerName = window.ProfileSystem ? ProfileSystem.getName() : '新员工';
            this.playerDept = {
                id: 'dept_' + Date.now(),
                name: name,
                level: 1,
                exp: 0,
                members: 1,
                maxMembers: 30,
                power: window.CharacterPanel ? CharacterPanel.getPower() : 0,
                leader: playerName,
                createTime: Date.now(),
                announcement: '欢迎加入' + name + '！'
            };
            
            this._saveData();
            alert('🎉 部门【' + name + '】创建成功！\n你已成为部门总监');
            this.show();
        },
        
        /**
         * 申请加入部门
         */
        _applyToDept: function(dept) {
            // 模拟加入
            var playerName = window.ProfileSystem ? ProfileSystem.getName() : '新员工';
            this.playerDept = {
                id: 'dept_' + Date.now(),
                name: dept.name,
                level: dept.level,
                exp: 0,
                members: dept.members + 1,
                maxMembers: 100,
                power: dept.power,
                leader: dept.leader,
                createTime: Date.now() - 86400000 * 30,
                announcement: '欢迎新同事！'
            };
            
            this._saveData();
            alert('🎉 已加入部门【' + dept.name + '】！');
            this.show();
        },
        
        /**
         * 创建主面板
         */
        _createPanel: function() {
            if (this.container) {
                this.container.remove();
            }
            
            this.container = document.createElement('div');
            this.container.id = 'department-panel';
            this.container.className = 'department-panel';
            this.container.innerHTML = this._generateHTML();
            
            document.body.appendChild(this.container);
            this._bindEvents();
            this._injectStyles();
        },
        
        _generateHTML: function() {
            var dept = this.playerDept;
            return [
                '<div class="dept-content">',
                '  <!-- 头部 -->',
                '  <div class="dept-header">',
                '    <div class="dept-badge">🏢</div>',
                '    <div class="dept-title-area">',
                '      <div class="dept-name-row">' + dept.name + '</div>',
                '      <div class="dept-meta-row">',
                '        <span>部长: ' + dept.leader + '</span>',
                '        <span>成员: ' + dept.members + '/' + dept.maxMembers + '</span>',
                '      </div>',
                '      <div class="dept-power-row">战力: ' + this._formatNumber(dept.power) + '</div>',
                '    </div>',
                '    <button class="dept-close" id="dept-close">×</button>',
                '  </div>',
                '  ',
                '  <!-- 部门等级 -->',
                '  <div class="dept-level-bar">',
                '    <span class="dept-level">🏅 Lv.' + dept.level + '</span>',
                '    <div class="dept-exp-bar"><div class="dept-exp-fill" style="width: 60%;"></div></div>',
                '    <span class="dept-status">已满级</span>',
                '  </div>',
                '  ',
                '  <!-- 公告 -->',
                '  <div class="dept-announcement">',
                '    <div class="announce-title">📢 今日公告</div>',
                '    <div class="announce-content">' + dept.announcement + '</div>',
                '  </div>',
                '  ',
                '  <!-- 功能按钮 -->',
                '  <div class="dept-functions">',
                this._renderFunctionButtons(),
                '  </div>',
                '  ',
                '  <!-- 页签内容 -->',
                '  <div class="dept-tab-content" id="dept-tab-content">',
                '  </div>',
                '  ',
                '  <!-- 底部 -->',
                '  <div class="dept-footer">',
                '    <button class="dept-footer-btn" id="btn-dept-record">📝 记录</button>',
                '    <button class="dept-footer-btn" id="btn-dept-settings">⚙️ 设置</button>',
                '  </div>',
                '</div>'
            ].join('\n');
        },
        
        _renderFunctionButtons: function() {
            var functions = [
                { id: 'members', icon: '👥', name: '部门成员', badge: '' },
                { id: 'help', icon: '🤝', name: '部门互助', badge: '2' },
                { id: 'gift', icon: '🎁', name: '部门礼物', badge: '5' },
                { id: 'shop', icon: '🛒', name: '部门商店', badge: '' },
                { id: 'tech', icon: '🔬', name: '部门科技', badge: '' },
                { id: 'rank', icon: '🏆', name: '实力排名', badge: '' },
                { id: 'war', icon: '⚔️', name: '部门战争', badge: '' },
                { id: 'chat', icon: '💬', name: '部门聊天', badge: '99+' }
            ];
            
            var html = [];
            for (var i = 0; i < functions.length; i += 2) {
                html.push('<div class="func-row">');
                for (var j = i; j < i + 2 && j < functions.length; j++) {
                    var f = functions[j];
                    var badgeHtml = f.badge ? '<span class="func-badge">' + f.badge + '</span>' : '';
                    html.push([
                        '<div class="func-btn" data-func="' + f.id + '">',
                        '  <div class="func-icon">' + f.icon + '</div>',
                        '  <div class="func-name">' + f.name + '</div>',
                        badgeHtml,
                        '</div>'
                    ].join(''));
                }
                html.push('</div>');
            }
            return html.join('\n');
        },
        
        _bindEvents: function() {
            var self = this;
            
            document.getElementById('dept-close').onclick = function() {
                self.hide();
            };
            
            // 功能按钮
            var funcBtns = this.container.querySelectorAll('.func-btn');
            funcBtns.forEach(function(btn) {
                btn.onclick = function() {
                    var func = this.getAttribute('data-func');
                    self._openFunction(func);
                };
            });
        },
        
        _openFunction: function(func) {
            var content = document.getElementById('dept-tab-content');
            
            switch (func) {
                case 'members':
                    content.innerHTML = this._renderMembers();
                    break;
                case 'shop':
                    content.innerHTML = this._renderShop();
                    this._bindShopEvents();
                    break;
                case 'chat':
                    content.innerHTML = this._renderChat();
                    this._bindChatEvents();
                    break;
                default:
                    content.innerHTML = '<div class="coming-soon">🚧 功能开发中...</div>';
            }
        },
        
        _renderMembers: function() {
            var html = ['<div class="members-list">'];
            
            FAKE_MEMBERS.forEach(function(m) {
                var onlineClass = m.online ? 'online' : 'offline';
                html.push([
                    '<div class="member-item ' + onlineClass + '">',
                    '  <div class="member-avatar">' + m.avatar + '</div>',
                    '  <div class="member-info">',
                    '    <div class="member-name">',
                    '      <span class="pos-icon" style="color:' + m.position.color + '">' + m.position.icon + '</span>',
                    '      ' + m.name,
                    '    </div>',
                    '    <div class="member-meta">Lv.' + m.level + ' | 战力: ' + (m.power / 10000).toFixed(0) + '万</div>',
                    '  </div>',
                    '  <div class="member-status">' + (m.online ? '🟢' : '⚫') + '</div>',
                    '</div>'
                ].join(''));
            });
            
            html.push('</div>');
            return html.join('');
        },
        
        _renderShop: function() {
            var self = this;
            var html = [
                '<div class="shop-header">',
                '  <span>🎫 部门积分: <strong>' + this.deptPoints + '</strong></span>',
                '</div>',
                '<div class="shop-list">'
            ];
            
            DEPT_SHOP_ITEMS.forEach(function(item, idx) {
                html.push([
                    '<div class="shop-item" data-idx="' + idx + '">',
                    '  <div class="item-icon">' + item.icon + '</div>',
                    '  <div class="item-info">',
                    '    <div class="item-name">' + item.name + '</div>',
                    '    <div class="item-desc">' + item.desc + '</div>',
                    '  </div>',
                    '  <div class="item-price">',
                    '    <div class="price-val">' + item.price + '</div>',
                    '    <div class="price-stock">库存: ' + item.stock + '</div>',
                    '  </div>',
                    '</div>'
                ].join(''));
            });
            
            html.push('</div>');
            return html.join('');
        },
        
        _bindShopEvents: function() {
            var self = this;
            var items = this.container.querySelectorAll('.shop-item');
            items.forEach(function(item) {
                item.onclick = function() {
                    var idx = parseInt(this.getAttribute('data-idx'));
                    self._buyShopItem(idx);
                };
            });
        },
        
        _buyShopItem: function(idx) {
            var item = DEPT_SHOP_ITEMS[idx];
            if (!item) return;
            
            if (this.deptPoints < item.price) {
                alert('部门积分不足！');
                return;
            }
            
            if (item.stock <= 0) {
                alert('库存不足！');
                return;
            }
            
            this.deptPoints -= item.price;
            item.stock--;
            this._saveData();
            
            alert('购买成功！获得：' + item.name);
            this._openFunction('shop');
        },
        
        _renderChat: function() {
            var html = ['<div class="chat-container">'];
            html.push('<div class="chat-messages" id="dept-chat-messages">');
            
            FAKE_CHAT.forEach(function(msg) {
                if (msg.isSystem) {
                    html.push('<div class="chat-msg system">' + msg.content + '</div>');
                } else {
                    html.push([
                        '<div class="chat-msg">',
                        '  <span class="msg-time">[' + msg.time + ']</span>',
                        '  <span class="msg-sender">' + msg.sender + ':</span>',
                        '  <span class="msg-content">' + msg.content + '</span>',
                        '</div>'
                    ].join(''));
                }
            });
            
            html.push('</div>');
            html.push([
                '<div class="chat-input-area">',
                '  <input type="text" id="dept-chat-input" placeholder="输入消息..." maxlength="50">',
                '  <button id="dept-chat-send">发送</button>',
                '</div>'
            ].join(''));
            html.push('</div>');
            
            return html.join('');
        },
        
        _bindChatEvents: function() {
            var self = this;
            var sendBtn = document.getElementById('dept-chat-send');
            var input = document.getElementById('dept-chat-input');
            
            if (sendBtn) {
                sendBtn.onclick = function() {
                    var text = input.value.trim();
                    if (!text) return;
                    
                    var playerName = window.ProfileSystem ? ProfileSystem.getName() : '我';
                    var now = new Date();
                    var time = now.getHours() + ':' + (now.getMinutes() < 10 ? '0' : '') + now.getMinutes();
                    
                    FAKE_CHAT.push({ sender: playerName, content: text, time: time });
                    input.value = '';
                    self._openFunction('chat');
                    
                    // 滚动到底部
                    var msgBox = document.getElementById('dept-chat-messages');
                    if (msgBox) msgBox.scrollTop = msgBox.scrollHeight;
                };
            }
        },
        
        _formatNumber: function(num) {
            if (num >= 100000000) return (num / 100000000).toFixed(1) + '亿';
            if (num >= 10000) return (num / 10000).toFixed(0) + '万';
            return num.toString();
        },
        
        _switchTab: function(tab) {
            this.currentTab = tab;
            // 默认打开成员列表
            this._openFunction('members');
        },
        
        _injectStyles: function() {
            if (document.getElementById('dept-panel-styles')) return;
            
            var style = document.createElement('style');
            style.id = 'dept-panel-styles';
            style.textContent = [
                '.department-panel { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.95); z-index: 550; display: flex; justify-content: center; align-items: center; font-family: Courier New; }',
                '.department-panel.hidden { display: none; }',
                '.dept-content { width: 95%; max-width: 450px; height: 90%; max-height: 800px; background: linear-gradient(180deg, #8B4513, #654321); border: 3px solid #D2691E; border-radius: 15px; display: flex; flex-direction: column; overflow: hidden; }',
                '.dept-header { display: flex; align-items: center; gap: 15px; padding: 15px; background: linear-gradient(180deg, #A0522D, #8B4513); border-bottom: 2px solid #D2691E; }',
                '.dept-badge { font-size: 40px; background: #654321; border-radius: 10px; padding: 10px; border: 2px solid #D2691E; }',
                '.dept-title-area { flex: 1; }',
                '.dept-name-row { font-size: 16px; color: #fff; font-weight: bold; }',
                '.dept-meta-row { font-size: 11px; color: #ddd; margin-top: 3px; display: flex; gap: 15px; }',
                '.dept-power-row { font-size: 12px; color: #ffd700; margin-top: 3px; }',
                '.dept-close { width: 30px; height: 30px; background: #c53030; border: none; color: #fff; font-size: 18px; cursor: pointer; border-radius: 50%; }',
                '.dept-level-bar { display: flex; align-items: center; gap: 10px; padding: 10px 15px; background: rgba(0,0,0,0.3); }',
                '.dept-level { font-size: 14px; color: #ffd700; }',
                '.dept-exp-bar { flex: 1; height: 8px; background: #333; border-radius: 4px; overflow: hidden; }',
                '.dept-exp-fill { height: 100%; background: linear-gradient(90deg, #00ff88, #00cc66); }',
                '.dept-status { font-size: 11px; color: #00ff88; background: rgba(0,255,136,0.2); padding: 2px 8px; border-radius: 10px; }',
                '.dept-announcement { padding: 10px 15px; background: rgba(255,255,255,0.1); margin: 10px; border-radius: 8px; }',
                '.announce-title { font-size: 12px; color: #ffd700; margin-bottom: 5px; }',
                '.announce-content { font-size: 11px; color: #ddd; line-height: 1.4; }',
                '.dept-functions { padding: 10px; }',
                '.func-row { display: flex; gap: 10px; margin-bottom: 10px; }',
                '.func-btn { flex: 1; background: linear-gradient(180deg, #DEB887, #D2B48C); border: 2px solid #8B4513; border-radius: 10px; padding: 12px 8px; text-align: center; cursor: pointer; position: relative; transition: all 0.2s; }',
                '.func-btn:hover { transform: scale(1.02); border-color: #ffd700; }',
                '.func-icon { font-size: 24px; margin-bottom: 5px; }',
                '.func-name { font-size: 12px; color: #333; font-weight: bold; }',
                '.func-badge { position: absolute; top: 5px; right: 5px; background: #ff4444; color: #fff; font-size: 10px; padding: 2px 6px; border-radius: 10px; }',
                '.dept-tab-content { flex: 1; overflow-y: auto; padding: 10px; background: rgba(0,0,0,0.2); margin: 0 10px; border-radius: 8px; }',
                '.dept-footer { display: flex; justify-content: center; gap: 20px; padding: 15px; background: rgba(0,0,0,0.3); }',
                '.dept-footer-btn { padding: 10px 25px; background: linear-gradient(180deg, #8B4513, #654321); border: 2px solid #D2691E; color: #fff; font-size: 13px; cursor: pointer; border-radius: 8px; }',
                '.members-list { display: flex; flex-direction: column; gap: 8px; }',
                '.member-item { display: flex; align-items: center; gap: 10px; background: rgba(255,255,255,0.1); padding: 10px; border-radius: 8px; }',
                '.member-item.offline { opacity: 0.6; }',
                '.member-avatar { font-size: 28px; }',
                '.member-info { flex: 1; }',
                '.member-name { font-size: 13px; color: #fff; display: flex; align-items: center; gap: 5px; }',
                '.member-meta { font-size: 10px; color: #aaa; margin-top: 3px; }',
                '.coming-soon { text-align: center; padding: 50px; color: #888; font-size: 16px; }',
                '.shop-header { padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px; margin-bottom: 10px; color: #ffd700; font-size: 14px; }',
                '.shop-list { display: flex; flex-direction: column; gap: 8px; }',
                '.shop-item { display: flex; align-items: center; gap: 10px; background: rgba(255,255,255,0.1); padding: 12px; border-radius: 8px; cursor: pointer; transition: all 0.2s; }',
                '.shop-item:hover { background: rgba(255,255,255,0.2); }',
                '.item-icon { font-size: 28px; }',
                '.item-info { flex: 1; }',
                '.item-name { font-size: 13px; color: #fff; }',
                '.item-desc { font-size: 10px; color: #aaa; margin-top: 3px; }',
                '.item-price { text-align: right; }',
                '.price-val { font-size: 16px; color: #ffd700; font-weight: bold; }',
                '.price-stock { font-size: 10px; color: #888; }',
                '.chat-container { display: flex; flex-direction: column; height: 100%; }',
                '.chat-messages { flex: 1; overflow-y: auto; padding: 10px; background: rgba(0,0,0,0.3); border-radius: 8px; margin-bottom: 10px; }',
                '.chat-msg { font-size: 12px; color: #ddd; margin-bottom: 8px; line-height: 1.4; }',
                '.chat-msg.system { color: #ffd700; font-style: italic; text-align: center; }',
                '.msg-time { color: #888; }',
                '.msg-sender { color: #00ff88; }',
                '.chat-input-area { display: flex; gap: 10px; }',
                '#dept-chat-input { flex: 1; padding: 10px; background: rgba(0,0,0,0.5); border: 1px solid #555; color: #fff; font-size: 13px; border-radius: 5px; }',
                '#dept-chat-send { padding: 10px 20px; background: linear-gradient(180deg, #2f855a, #276749); border: 1px solid #48bb78; color: #fff; font-size: 13px; cursor: pointer; border-radius: 5px; }'
            ].join('\n');
            document.head.appendChild(style);
        }
    };

})();
