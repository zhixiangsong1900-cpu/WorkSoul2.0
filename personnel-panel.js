/**
 * =========================================================
 * 打工魂：阴间电梯 - 人事面板（统一界面）
 * =========================================================
 * 包含两个页签：主角养成 / 员工管理
 * 直接嵌入完整内容，无需额外跳转
 */

(function() {
    'use strict';

    // 装备槽位配置
    var SlotConfig = {
        head: { name: '头部装备', placeholder: '❓', emptyText: '空置', bodyPart: { x: 0.5, y: 0.15 } },
        weapon: { name: '办公武器', placeholder: '🚫', emptyText: '空手', bodyPart: { x: 0.75, y: 0.45 } },
        body: { name: '职业装', placeholder: '👔', emptyText: '裸奔', bodyPart: { x: 0.25, y: 0.45 } },
        accessory: { name: '办公饰品', placeholder: '☕', emptyText: '朴素', bodyPart: { x: 0.5, y: 0.7 } }
    };

    // 属性包装
    var StatLabels = {
        hp: { icon: '💇', name: '发量' },
        attack: { icon: '🎯', name: '甩锅力' },
        defense: { icon: '🛡️', name: '脸皮值' },
        speed: { icon: '⚡', name: '摸鱼速度' },
        critRate: { icon: '🎨', name: '画饼率' }
    };

    window.PersonnelPanel = {
        isVisible: false,
        container: null,
        currentTab: 'character',
        characterCanvas: null,
        characterCtx: null,
        selectedSlot: null,
        
        /**
         * 初始化
         */
        init: function() {
            this._createUI();
            console.log('[PersonnelPanel] 人事面板初始化完成');
        },
        
        /**
         * 创建UI
         */
        _createUI: function() {
            var old = document.getElementById('personnel-panel');
            if (old) old.remove();
            
            this.container = document.createElement('div');
            this.container.id = 'personnel-panel';
            this.container.className = 'personnel-panel hidden';
            this.container.innerHTML = this._generateHTML();
            
            document.body.appendChild(this.container);
            this._bindEvents();
        },
        
        /**
         * 生成HTML
         */
        _generateHTML: function() {
            return [
                '<div class="personnel-content">',
                '  <!-- 头部 -->',
                '  <div class="personnel-header">',
                '    <span class="personnel-title">📋 人事部</span>',
                '    <button class="personnel-close" id="personnel-close">×</button>',
                '  </div>',
                '  ',
                '  <!-- 页签栏 -->',
                '  <div class="personnel-tabs">',
                '    <button class="tab-btn active" data-tab="character" id="tab-character">',
                '      <span class="tab-icon">👤</span>',
                '      <span class="tab-text">主角养成</span>',
                '    </button>',
                '    <button class="tab-btn" data-tab="staff" id="tab-staff">',
                '      <span class="tab-icon">👥</span>',
                '      <span class="tab-text">员工管理</span>',
                '    </button>',
                '  </div>',
                '  ',
                '  <!-- 内容区域 -->',
                '  <div class="personnel-body">',
                '    <!-- 主角养成内容（完整嵌入） -->',
                '    <div class="tab-content active" id="content-character">',
                '      <div class="char-embed-container" id="char-embed"></div>',
                '    </div>',
                '    ',
                '    <!-- 员工管理内容（完整嵌入） -->',
                '    <div class="tab-content" id="content-staff">',
                '      <div class="staff-embed-container" id="staff-embed"></div>',
                '    </div>',
                '  </div>',
                '</div>'
            ].join('\n');
        },
        
        /**
         * 绑定事件
         */
        _bindEvents: function() {
            var self = this;
            
            var closeBtn = document.getElementById('personnel-close');
            if (closeBtn) {
                closeBtn.onclick = function() { self.hide(); };
            }
            
            var tabs = document.querySelectorAll('.personnel-tabs .tab-btn');
            tabs.forEach(function(tab) {
                tab.onclick = function() {
                    var tabId = this.getAttribute('data-tab');
                    self._switchTab(tabId);
                };
            });
        },
        
        /**
         * 切换页签
         */
        _switchTab: function(tabId) {
            this.currentTab = tabId;
            
            var tabs = document.querySelectorAll('.personnel-tabs .tab-btn');
            tabs.forEach(function(tab) {
                tab.classList.toggle('active', tab.getAttribute('data-tab') === tabId);
            });
            
            var contents = document.querySelectorAll('.tab-content');
            contents.forEach(function(content) {
                content.classList.toggle('active', content.id === 'content-' + tabId);
            });
            
            if (tabId === 'character') {
                this._renderCharacterTab();
            } else if (tabId === 'staff') {
                this._renderStaffTab();
            }
        },
        
        // =========================================================
        // 主角养成页签（完整嵌入）
        // =========================================================
        
        _renderCharacterTab: function() {
            var container = document.getElementById('char-embed');
            if (!container) return;
            
            var stats = window.CharacterPanel ? CharacterPanel.calculateStats() : { hp: 100, attack: 25, defense: 0, speed: 320, critRate: 0.05 };
            var power = window.CharacterPanel ? CharacterPanel.getPower() : 390;
            var equipped = window.CharacterPanel ? CharacterPanel.equipped : {};
            var inventory = window.LootSystem ? LootSystem.permanentInventory : [];
            
            container.innerHTML = [
                '<!-- KPI仪表盘 -->',
                '<div class="char-kpi-header">',
                '  <div class="kpi-label">当前身价 (MARKET VALUE)</div>',
                '  <div class="kpi-value" id="char-power-value">' + power + '</div>',
                '  <div class="kpi-subtitle">综合 KPI 贡献值</div>',
                '</div>',
                '',
                '<!-- 角色与装备区 -->',
                '<div class="char-display-area">',
                '  <!-- 左侧装备 -->',
                '  <div class="equip-column left">',
                '    <div class="equip-slot-box" data-slot="head">',
                '      <div class="slot-label">头部装备</div>',
                '      <div class="slot-icon">' + (equipped.head ? equipped.head.icon : SlotConfig.head.placeholder) + '</div>',
                '      <div class="slot-name">' + (equipped.head ? equipped.head.name : SlotConfig.head.emptyText) + '</div>',
                '    </div>',
                '    <div class="equip-slot-box" data-slot="body">',
                '      <div class="slot-label">职业装</div>',
                '      <div class="slot-icon">' + (equipped.body ? equipped.body.icon : SlotConfig.body.placeholder) + '</div>',
                '      <div class="slot-name">' + (equipped.body ? equipped.body.name : SlotConfig.body.emptyText) + '</div>',
                '    </div>',
                '  </div>',
                '  ',
                '  <!-- 中间角色 -->',
                '  <div class="char-center">',
                '    <canvas id="char-embed-canvas" width="160" height="200"></canvas>',
                '    <div class="char-name-tag" id="char-name-tag">实习生 · 新员工</div>',
                '  </div>',
                '  ',
                '  <!-- 右侧装备 -->',
                '  <div class="equip-column right">',
                '    <div class="equip-slot-box" data-slot="weapon">',
                '      <div class="slot-label">办公武器</div>',
                '      <div class="slot-icon">' + (equipped.weapon ? equipped.weapon.icon : SlotConfig.weapon.placeholder) + '</div>',
                '      <div class="slot-name">' + (equipped.weapon ? equipped.weapon.name : SlotConfig.weapon.emptyText) + '</div>',
                '    </div>',
                '    <div class="equip-slot-box" data-slot="accessory">',
                '      <div class="slot-label">办公饰品</div>',
                '      <div class="slot-icon">' + (equipped.accessory ? equipped.accessory.icon : SlotConfig.accessory.placeholder) + '</div>',
                '      <div class="slot-name">' + (equipped.accessory ? equipped.accessory.name : SlotConfig.accessory.emptyText) + '</div>',
                '    </div>',
                '  </div>',
                '</div>',
                '',
                '<!-- 属性面板 -->',
                '<div class="char-stats-grid">',
                '  <div class="stat-cell"><span class="stat-icon">' + StatLabels.hp.icon + '</span><span class="stat-name">' + StatLabels.hp.name + '</span><span class="stat-val">' + Math.floor(stats.hp) + '</span></div>',
                '  <div class="stat-cell"><span class="stat-icon">' + StatLabels.attack.icon + '</span><span class="stat-name">' + StatLabels.attack.name + '</span><span class="stat-val">' + Math.floor(stats.attack) + '</span></div>',
                '  <div class="stat-cell"><span class="stat-icon">' + StatLabels.defense.icon + '</span><span class="stat-name">' + StatLabels.defense.name + '</span><span class="stat-val">' + Math.floor(stats.defense) + '</span></div>',
                '  <div class="stat-cell"><span class="stat-icon">' + StatLabels.speed.icon + '</span><span class="stat-name">' + StatLabels.speed.name + '</span><span class="stat-val">' + Math.floor(stats.speed) + '</span></div>',
                '  <div class="stat-cell full-width"><span class="stat-icon">' + StatLabels.critRate.icon + '</span><span class="stat-name">' + StatLabels.critRate.name + '</span><span class="stat-val">' + Math.floor(stats.critRate * 100) + '%</span></div>',
                '</div>',
                '',
                '<!-- 私人物品柜 -->',
                '<div class="char-inventory-section">',
                '  <div class="inv-header">',
                '    <span class="inv-title">📦 私人物品柜</span>',
                '    <span class="inv-count">' + inventory.length + '/20</span>',
                '    <button class="auto-equip-btn" id="btn-auto-equip">⚡ 全面升级配置</button>',
                '  </div>',
                '  <div class="inv-grid" id="char-inv-grid">',
                this._renderInventoryGrid(inventory),
                '  </div>',
                '</div>'
            ].join('\n');
            
            // 绑定事件
            this._bindCharacterEvents();
            this._drawCharacterCanvas();
        },
        
        _renderInventoryGrid: function(inventory) {
            var html = [];
            for (var i = 0; i < 20; i++) {
                var item = inventory[i];
                if (item) {
                    var rarityClass = 'rarity-' + (item.rarity || 'N');
                    html.push('<div class="inv-cell filled ' + rarityClass + '" data-index="' + i + '">');
                    html.push('  <span class="inv-icon">' + item.icon + '</span>');
                    html.push('</div>');
                } else {
                    html.push('<div class="inv-cell empty"></div>');
                }
            }
            return html.join('\n');
        },
        
        _bindCharacterEvents: function() {
            var self = this;
            
            // 装备槽点击
            var slots = document.querySelectorAll('.equip-slot-box');
            slots.forEach(function(slot) {
                slot.onclick = function() {
                    var slotType = this.getAttribute('data-slot');
                    self._onSlotClick(slotType);
                };
            });
            
            // 背包物品点击
            var cells = document.querySelectorAll('.inv-cell.filled');
            cells.forEach(function(cell) {
                cell.onclick = function() {
                    var index = parseInt(this.getAttribute('data-index'));
                    self._onInventoryItemClick(index);
                };
            });
            
            // 一键换装
            var autoBtn = document.getElementById('btn-auto-equip');
            if (autoBtn) {
                autoBtn.onclick = function() {
                    self._autoEquip();
                };
            }
        },
        
        _drawCharacterCanvas: function() {
            var canvas = document.getElementById('char-embed-canvas');
            if (!canvas) return;
            
            var ctx = canvas.getContext('2d');
            var w = canvas.width;
            var h = canvas.height;
            var centerX = w / 2;
            var baseY = h * 0.75;
            
            ctx.clearRect(0, 0, w, h);
            
            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(centerX, baseY + 15, 35, 10, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // 身体
            ctx.fillStyle = '#2d3436';
            ctx.fillRect(centerX - 30, baseY - 60, 60, 70);
            
            // 领带
            ctx.fillStyle = '#e74c3c';
            ctx.beginPath();
            ctx.moveTo(centerX, baseY - 55);
            ctx.lineTo(centerX - 8, baseY - 10);
            ctx.lineTo(centerX, baseY);
            ctx.lineTo(centerX + 8, baseY - 10);
            ctx.closePath();
            ctx.fill();
            
            // 头
            ctx.fillStyle = '#ffeaa7';
            ctx.beginPath();
            ctx.arc(centerX, baseY - 85, 28, 0, Math.PI * 2);
            ctx.fill();
            
            // 头发
            ctx.fillStyle = '#2d3436';
            ctx.beginPath();
            ctx.arc(centerX, baseY - 95, 25, Math.PI, 0);
            ctx.fill();
            
            // 眼睛
            ctx.fillStyle = '#2d3436';
            ctx.beginPath();
            ctx.arc(centerX - 10, baseY - 88, 4, 0, Math.PI * 2);
            ctx.arc(centerX + 10, baseY - 88, 4, 0, Math.PI * 2);
            ctx.fill();
            
            // 名字标签
            var nameTag = document.getElementById('char-name-tag');
            if (nameTag && window.ProfileSystem) {
                var title = ProfileSystem._getTitle ? ProfileSystem._getTitle() : '实习生';
                var name = ProfileSystem.getName ? ProfileSystem.getName() : '新员工';
                nameTag.textContent = title + ' · ' + name;
            }
        },
        
        _onSlotClick: function(slotType) {
            var equipped = window.CharacterPanel ? CharacterPanel.equipped : {};
            if (equipped[slotType]) {
                // 卸下装备
                if (window.CharacterPanel) {
                    CharacterPanel.unequip(slotType);
                    this._renderCharacterTab();
                }
            } else {
                // 高亮可装备的物品
                this.selectedSlot = slotType;
                var cells = document.querySelectorAll('.inv-cell.filled');
                var inventory = window.LootSystem ? LootSystem.permanentInventory : [];
                cells.forEach(function(cell) {
                    var idx = parseInt(cell.getAttribute('data-index'));
                    var item = inventory[idx];
                    if (item && item.slot === slotType) {
                        cell.classList.add('highlight');
                    } else {
                        cell.classList.remove('highlight');
                    }
                });
            }
        },
        
        _onInventoryItemClick: function(index) {
            var inventory = window.LootSystem ? LootSystem.permanentInventory : [];
            var item = inventory[index];
            if (!item) return;
            
            // 如果有选中的槽位，检查是否匹配
            if (this.selectedSlot && item.slot !== this.selectedSlot) {
                return; // 不匹配槽位类型
            }
            
            if (window.CharacterPanel) {
                CharacterPanel.equip(item);
                this.selectedSlot = null;
                this._renderCharacterTab();
            }
        },
        
        _autoEquip: function() {
            if (window.CharacterPanel) {
                CharacterPanel.autoEquip();
                this._renderCharacterTab();
            }
        },
        
        // =========================================================
        // 员工管理页签（完整嵌入）
        // =========================================================
        
        _renderStaffTab: function() {
            var container = document.getElementById('staff-embed');
            if (!container) return;
            
            // 获取员工数据（使用正确的属性名）
            var employees = [];
            var squadMembers = [null, null, null];
            var totalPower = 0;
            
            if (window.StaffSystem) {
                // 获取所有拥有的员工（未编队的）
                employees = StaffSystem.ownedStaff.filter(function(s) {
                    return !s.isDeployed;
                });
                
                // 获取编队成员（转换 instanceId 为实际对象）
                squadMembers = StaffSystem.getSquadMembers();
                
                // 计算总战力
                StaffSystem.ownedStaff.forEach(function(e) {
                    totalPower += StaffSystem.calculatePower(e);
                });
            }
            
            var totalStaff = window.StaffSystem ? StaffSystem.ownedStaff.length : 0;
            
            container.innerHTML = [
                '<!-- 统计栏 -->',
                '<div class="staff-stats-bar-embed">',
                '  <span>人才数量: <strong>' + totalStaff + '</strong></span>',
                '  <span>总战力: <strong>' + totalPower + '</strong></span>',
                '</div>',
                '',
                '<!-- 当前编队 -->',
                '<div class="staff-squad-section-embed">',
                '  <div class="section-title-embed">📋 当前编队</div>',
                '  <div class="squad-slots-embed" id="squad-slots-embed">',
                this._renderSquadSlots(squadMembers),
                '  </div>',
                '</div>',
                '',
                '<!-- 候补人才 -->',
                '<div class="staff-roster-section-embed">',
                '  <div class="section-title-embed">👥 候补人才 (' + employees.length + ')</div>',
                '  <div class="roster-grid-embed" id="roster-grid-embed">',
                this._renderRosterGrid(employees),
                '  </div>',
                '</div>'
            ].join('\n');
            
            this._bindStaffEvents();
        },
        
        _renderSquadSlots: function(squad) {
            var html = [];
            for (var i = 0; i < 3; i++) {
                var member = squad[i];
                if (member) {
                    var rarityName = this._getRarityName(member.rarity);
                    var rarityClass = 'rarity-' + rarityName;
                    var power = window.StaffSystem ? StaffSystem.calculatePower(member) : 100;
                    var avatar = this._getStaffAvatar(member);
                    
                    html.push('<div class="squad-slot-embed filled ' + rarityClass + '" data-index="' + i + '">');
                    html.push('  <div class="member-avatar-embed">' + avatar + '</div>');
                    html.push('  <div class="member-name-embed">' + member.name + '</div>');
                    html.push('  <div class="member-power-embed">战力: ' + power + '</div>');
                    html.push('  <button class="remove-squad-btn" data-index="' + i + '">下阵</button>');
                    html.push('</div>');
                } else {
                    html.push('<div class="squad-slot-embed empty" data-index="' + i + '">');
                    html.push('  <div class="slot-plus-embed">+</div>');
                    html.push('  <div class="slot-text-embed">空位</div>');
                    html.push('  <div class="slot-hint-embed">点击招募</div>');
                    html.push('</div>');
                }
            }
            return html.join('\n');
        },
        
        _renderRosterGrid: function(employees) {
            if (employees.length === 0) {
                return '<div class="empty-roster-embed">暂无员工，去【后勤】招募吧！</div>';
            }
            
            var html = [];
            var self = this;
            for (var i = 0; i < employees.length; i++) {
                var emp = employees[i];
                var rarityName = this._getRarityName(emp.rarity);
                var rarityClass = 'rarity-' + rarityName;
                var power = window.StaffSystem ? StaffSystem.calculatePower(emp) : 100;
                var avatar = this._getStaffAvatar(emp);
                
                html.push('<div class="roster-card-embed ' + rarityClass + '" data-emp-id="' + emp.instanceId + '">');
                html.push('  <div class="card-avatar-embed">' + avatar + '</div>');
                html.push('  <div class="card-name-embed">' + emp.name + '</div>');
                html.push('  <div class="card-rarity-embed">' + rarityName + '</div>');
                html.push('  <div class="card-power-embed">战力: ' + power + '</div>');
                html.push('  <button class="deploy-btn-embed" data-emp-id="' + emp.instanceId + '">上阵</button>');
                html.push('</div>');
            }
            return html.join('\n');
        },
        
        _getRarityName: function(rarity) {
            if (!rarity) return 'N';
            if (typeof rarity === 'string') return rarity;
            if (rarity.name) return rarity.name;
            return 'N';
        },
        
        _getStaffAvatar: function(staff) {
            if (!staff) return '👤';
            if (staff.avatar) return staff.avatar;
            if (staff.appearance && staff.appearance.avatar) return staff.appearance.avatar;
            // 根据类型返回默认头像
            var typeAvatars = {
                intern: '👶',
                cleaner: '🧹',
                manager: '👨‍💼',
                cfo: '💰',
                hacker: '💻',
                sales: '📞'
            };
            return typeAvatars[staff.type] || '👤';
        },
        
        _bindStaffEvents: function() {
            var self = this;
            
            // 空位点击
            var emptySlots = document.querySelectorAll('.squad-slot-embed.empty');
            emptySlots.forEach(function(slot) {
                slot.onclick = function() {
                    if (window.GachaSystem) {
                        self.hide();
                        GachaSystem.show();
                    }
                };
            });
            
            // 下阵按钮
            var removeBtns = document.querySelectorAll('.remove-squad-btn');
            removeBtns.forEach(function(btn) {
                btn.onclick = function(e) {
                    e.stopPropagation();
                    var idx = parseInt(this.getAttribute('data-index'));
                    if (window.StaffSystem) {
                        StaffSystem.removeFromSquad(idx);
                        self._renderStaffTab();
                    }
                };
            });
            
            // 上阵按钮
            var deployBtns = document.querySelectorAll('.deploy-btn-embed');
            deployBtns.forEach(function(btn) {
                btn.onclick = function(e) {
                    e.stopPropagation();
                    var empId = this.getAttribute('data-emp-id');
                    if (window.StaffSystem && empId) {
                        // 找空位并部署
                        var emptySlot = -1;
                        for (var i = 0; i < StaffSystem.squad.length; i++) {
                            if (!StaffSystem.squad[i]) {
                                emptySlot = i;
                                break;
                            }
                        }
                        if (emptySlot >= 0) {
                            StaffSystem.deployToSquad(empId, emptySlot);
                        }
                        self._renderStaffTab();
                    }
                };
            });
        },
        
        // =========================================================
        // 显示/隐藏
        // =========================================================
        
        show: function(tab) {
            if (!this.container) this._createUI();
            this.container.classList.remove('hidden');
            this.isVisible = true;
            this._switchTab(tab || this.currentTab || 'character');
        },
        
        hide: function() {
            if (this.container) {
                this.container.classList.add('hidden');
            }
            this.isVisible = false;
        }
    };

})();
