/**
 * =========================================================
 * 打工魂：阴间电梯 - 装备面板
 * =========================================================
 * 员工装备穿戴界面
 */

(function() {
    'use strict';

    window.EquipPanel = {
        isVisible: false,
        currentStaffId: null,
        currentStaff: null,
        selectedSlot: null,

        /**
         * 初始化
         */
        init: function() {
            this._createElements();
            this._bindEvents();
            console.log('[EquipPanel] 装备面板初始化完成');
        },

        /**
         * 创建DOM元素
         */
        _createElements: function() {
            if (document.getElementById('equip-panel')) return;

            var panel = document.createElement('div');
            panel.id = 'equip-panel';
            panel.className = 'equip-panel hidden';
            panel.innerHTML = this._generateHTML();

            document.getElementById('game-container').appendChild(panel);

            // 创建装备选择弹窗
            var selectPopup = document.createElement('div');
            selectPopup.id = 'equip-select-popup';
            selectPopup.className = 'equip-select-popup hidden';
            document.getElementById('game-container').appendChild(selectPopup);
        },

        /**
         * 生成HTML
         */
        _generateHTML: function() {
            return [
                '<div class="equip-bg">',
                '  <div class="equip-header">',
                '    <div class="equip-title">⚔️ 装备整备</div>',
                '    <button class="equip-close" id="equip-close">✕</button>',
                '  </div>',
                '  ',
                '  <div class="equip-content">',
                '    <!-- 左侧：角色展示 -->',
                '    <div class="equip-character">',
                '      <div class="char-name" id="equip-char-name">员工名称</div>',
                '      <div class="char-model" id="equip-char-model"></div>',
                '      <div class="char-power">',
                '        <span class="power-label">总战力</span>',
                '        <span class="power-value" id="equip-power">0</span>',
                '      </div>',
                '    </div>',
                '    ',
                '    <!-- 右侧：装备槽位 -->',
                '    <div class="equip-slots">',
                '      <div class="slot-row">',
                '        <div class="equip-slot" data-slot="head">',
                '          <div class="slot-label">头部</div>',
                '          <div class="slot-icon" id="slot-head">🎩</div>',
                '          <div class="slot-name" id="slot-head-name">空</div>',
                '        </div>',
                '      </div>',
                '      <div class="slot-row slot-row-middle">',
                '        <div class="equip-slot" data-slot="weapon">',
                '          <div class="slot-label">武器</div>',
                '          <div class="slot-icon" id="slot-weapon">⚔️</div>',
                '          <div class="slot-name" id="slot-weapon-name">空</div>',
                '        </div>',
                '        <div class="equip-slot" data-slot="body">',
                '          <div class="slot-label">护甲</div>',
                '          <div class="slot-icon" id="slot-body">🛡️</div>',
                '          <div class="slot-name" id="slot-body-name">空</div>',
                '        </div>',
                '      </div>',
                '      <div class="slot-row">',
                '        <div class="equip-slot" data-slot="accessory">',
                '          <div class="slot-label">饰品</div>',
                '          <div class="slot-icon" id="slot-accessory">💍</div>',
                '          <div class="slot-name" id="slot-accessory-name">空</div>',
                '        </div>',
                '      </div>',
                '    </div>',
                '  </div>',
                '  ',
                '  <!-- 底部：属性面板 -->',
                '  <div class="equip-stats">',
                '    <div class="stat-item"><span>❤️ HP</span><span id="stat-hp">0</span></div>',
                '    <div class="stat-item"><span>⚔️ 攻击</span><span id="stat-attack">0</span></div>',
                '    <div class="stat-item"><span>🛡️ 防御</span><span id="stat-defense">0</span></div>',
                '    <div class="stat-item"><span>⚡ 速度</span><span id="stat-speed">0</span></div>',
                '  </div>',
                '</div>'
            ].join('\n');
        },

        /**
         * 绑定事件
         */
        _bindEvents: function() {
            var self = this;

            document.getElementById('equip-close').addEventListener('click', function() {
                self.hide();
            });

            // 槽位点击
            var slots = document.querySelectorAll('.equip-slot');
            slots.forEach(function(slot) {
                slot.addEventListener('click', function() {
                    var slotType = this.dataset.slot;
                    self._showSlotSelect(slotType);
                });
            });
        },

        /**
         * 显示面板
         */
        show: function(staffId) {
            this.isVisible = true;
            this.currentStaffId = staffId || 'player';
            
            // 获取员工信息
            if (staffId && window.StaffSystem) {
                this.currentStaff = StaffSystem.getStaff(staffId);
            } else {
                this.currentStaff = {
                    name: '玩家',
                    attack: 20,
                    defense: 15,
                    hp: 100,
                    speed: 100
                };
            }

            this._render();
            document.getElementById('equip-panel').classList.remove('hidden');
        },

        /**
         * 隐藏面板
         */
        hide: function() {
            this.isVisible = false;
            document.getElementById('equip-panel').classList.add('hidden');
            document.getElementById('equip-select-popup').classList.add('hidden');
        },

        /**
         * 渲染
         */
        _render: function() {
            var staff = this.currentStaff;
            var equipment = EquipmentSystem.getEquipment(this.currentStaffId);
            var baseStats = {
                hp: staff.hp || 100,
                attack: staff.attack || 20,
                defense: staff.defense || 15,
                speed: staff.speed || 100
            };

            // 名称
            document.getElementById('equip-char-name').textContent = staff.name || '玩家';

            // 绘制角色模型
            this._renderCharModel(staff, equipment);

            // 更新槽位显示
            this._updateSlots(equipment);

            // 计算并显示属性
            var finalStats = EquipmentSystem.calculateStats(this.currentStaffId, baseStats);
            document.getElementById('stat-hp').textContent = finalStats.hp || 0;
            document.getElementById('stat-attack').textContent = finalStats.attack || 0;
            document.getElementById('stat-defense').textContent = finalStats.defense || 0;
            document.getElementById('stat-speed').textContent = finalStats.speed || 0;

            // 总战力
            var power = EquipmentSystem.calculatePower(this.currentStaffId, baseStats);
            document.getElementById('equip-power').textContent = power;
        },

        /**
         * 渲染角色模型
         */
        _renderCharModel: function(staff, equipment) {
            var container = document.getElementById('equip-char-model');
            container.innerHTML = '';

            var canvas = document.createElement('canvas');
            canvas.width = 150;
            canvas.height = 200;
            var ctx = canvas.getContext('2d');

            // 绘制简易角色
            var cx = 75, cy = 100;

            // 身体
            ctx.fillStyle = equipment.body ? '#4a90d9' : '#666';
            ctx.fillRect(cx - 25, cy - 20, 50, 70);

            // 头
            ctx.fillStyle = '#f5deb3';
            ctx.beginPath();
            ctx.arc(cx, cy - 40, 25, 0, Math.PI * 2);
            ctx.fill();

            // 头部装备
            if (equipment.head) {
                ctx.font = '30px Arial';
                ctx.textAlign = 'center';
                ctx.fillText(equipment.head.icon, cx, cy - 55);
            }

            // 武器
            if (equipment.weapon) {
                ctx.font = '25px Arial';
                ctx.fillText(equipment.weapon.icon, cx + 40, cy);
            }

            // 饰品
            if (equipment.accessory) {
                ctx.font = '20px Arial';
                ctx.fillText(equipment.accessory.icon, cx - 40, cy + 30);
            }

            // 眼睛
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(cx - 8, cy - 42, 3, 0, Math.PI * 2);
            ctx.arc(cx + 8, cy - 42, 3, 0, Math.PI * 2);
            ctx.fill();

            // 领带
            ctx.fillStyle = '#c0392b';
            ctx.beginPath();
            ctx.moveTo(cx, cy - 20);
            ctx.lineTo(cx - 8, cy + 20);
            ctx.lineTo(cx, cy + 50);
            ctx.lineTo(cx + 8, cy + 20);
            ctx.closePath();
            ctx.fill();

            container.appendChild(canvas);
        },

        /**
         * 更新槽位显示
         */
        _updateSlots: function(equipment) {
            var slots = ['head', 'weapon', 'body', 'accessory'];
            var defaultIcons = { head: '🎩', weapon: '⚔️', body: '🛡️', accessory: '💍' };

            slots.forEach(function(slot) {
                var item = equipment[slot];
                var iconEl = document.getElementById('slot-' + slot);
                var nameEl = document.getElementById('slot-' + slot + '-name');
                var slotEl = iconEl.closest('.equip-slot');

                if (item) {
                    iconEl.textContent = item.icon;
                    nameEl.textContent = item.name;
                    slotEl.classList.add('equipped');
                    slotEl.classList.add('rarity-' + item.rarity.toLowerCase());
                } else {
                    iconEl.textContent = defaultIcons[slot];
                    nameEl.textContent = '空';
                    slotEl.classList.remove('equipped');
                    slotEl.className = 'equip-slot';
                }
            });
        },

        /**
         * 显示装备选择弹窗
         */
        _showSlotSelect: function(slotType) {
            var self = this;
            var popup = document.getElementById('equip-select-popup');
            var equipment = EquipmentSystem.getEquipment(this.currentStaffId);
            var currentEquip = equipment[slotType];

            // 获取仓库中该槽位的装备
            var available = LootSystem.getEquipmentBySlot(slotType);

            var html = [
                '<div class="select-bg">',
                '  <div class="select-header">',
                '    <span>选择装备 - ' + this._getSlotName(slotType) + '</span>',
                '    <button class="select-close" id="select-close">✕</button>',
                '  </div>',
                '  <div class="select-list">'
            ];

            // 当前装备
            if (currentEquip) {
                html.push(this._renderEquipItem(currentEquip, true));
            }

            // 可用装备
            if (available.length === 0 && !currentEquip) {
                html.push('<div class="no-equip">暂无可用装备</div>');
                html.push('<div class="no-equip-hint">去战斗中搜刮吧！</div>');
            } else {
                available.forEach(function(item) {
                    html.push(self._renderEquipItem(item, false));
                });
            }

            html.push('  </div>');
            html.push('</div>');

            popup.innerHTML = html.join('\n');
            popup.classList.remove('hidden');

            // 绑定事件
            document.getElementById('select-close').addEventListener('click', function() {
                popup.classList.add('hidden');
            });

            // 装备项点击
            popup.querySelectorAll('.equip-item').forEach(function(el) {
                el.addEventListener('click', function() {
                    var itemId = this.dataset.itemId;
                    var isEquipped = this.dataset.equipped === 'true';

                    if (isEquipped) {
                        // 卸下装备
                        EquipmentSystem.unequip(self.currentStaffId, slotType);
                    } else {
                        // 穿上装备
                        var item = available.find(function(i) { return i.instanceId === itemId; });
                        if (item) {
                            EquipmentSystem.equip(self.currentStaffId, item);
                        }
                    }

                    popup.classList.add('hidden');
                    self._render();
                });
            });
        },

        /**
         * 渲染装备项
         */
        _renderEquipItem: function(item, isEquipped) {
            var rarity = LootRarity[item.rarity];
            var statsText = [];
            for (var stat in item.stats) {
                statsText.push(stat + '+' + item.stats[stat]);
            }

            return [
                '<div class="equip-item rarity-' + item.rarity.toLowerCase() + '" ',
                '     data-item-id="' + item.instanceId + '" data-equipped="' + isEquipped + '">',
                '  <div class="item-icon">' + item.icon + '</div>',
                '  <div class="item-info">',
                '    <div class="item-name" style="color:' + rarity.color + '">' + item.name + '</div>',
                '    <div class="item-stats">' + statsText.join(' | ') + '</div>',
                '  </div>',
                '  <div class="item-action">' + (isEquipped ? '[卸下]' : '[穿戴]') + '</div>',
                '</div>'
            ].join('');
        },

        /**
         * 获取槽位名称
         */
        _getSlotName: function(slot) {
            var names = { head: '头部', weapon: '武器', body: '护甲', accessory: '饰品' };
            return names[slot] || slot;
        }
    };

})();


