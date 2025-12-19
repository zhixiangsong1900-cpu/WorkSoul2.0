/**
 * =========================================================
 * 打工魂：阴间电梯 - 角色强化界面（重构版）
 * =========================================================
 * 三段式布局：KPI仪表盘 / 员工形象与工装 / 私人物品柜
 * 视觉风格：职场复古风（Windows 98 / 档案袋）
 */

(function() {
    'use strict';

    // 装备槽位配置
    var SlotConfig = {
        head: { 
            name: '头部装备', 
            placeholder: '❓', 
            emptyText: '空置',
            position: 'top-left',
            bodyPart: { x: 0.5, y: 0.15 }  // 连接到头部
        },
        weapon: { 
            name: '办公武器', 
            placeholder: '🚫', 
            emptyText: '空手',
            position: 'top-right',
            bodyPart: { x: 0.75, y: 0.45 }  // 连接到右手
        },
        body: { 
            name: '职业装', 
            placeholder: '👔', 
            emptyText: '裸奔',
            position: 'bottom-left',
            bodyPart: { x: 0.25, y: 0.45 }  // 连接到身体
        },
        accessory: { 
            name: '办公饰品', 
            placeholder: '☕', 
            emptyText: '朴素',
            position: 'bottom-right',
            bodyPart: { x: 0.5, y: 0.7 }  // 连接到腰部
        }
    };

    // 属性职场化包装
    var StatLabels = {
        hp: { icon: '💇', name: '发量', unit: '根' },
        attack: { icon: '🎯', name: '甩锅力', unit: '' },
        defense: { icon: '🛡️', name: '脸皮值', unit: 'mm' },
        speed: { icon: '⚡', name: '摸鱼速度', unit: '' },
        critRate: { icon: '🎨', name: '画饼率', unit: '' }
    };

    window.CharacterPanel = {
        isVisible: false,
        container: null,
        canvas: null,
        ctx: null,
        
        // 玩家装备数据
        equipped: {
            head: null,
            weapon: null,
            body: null,
            accessory: null
        },
        
        // 玩家基础属性
        baseStats: {
            hp: 100,
            attack: 25,
            defense: 0,
            speed: 320,
            critRate: 0.05
        },
        
        // 动画状态
        powerAnimation: { current: 0, target: 0, velocity: 0 },
        slotHover: null,
        selectedSlot: null,
        
        /**
         * 初始化
         */
        init: function() {
            this._loadEquipment();
            this._createUI();
            console.log('[CharacterPanel] 角色强化界面初始化完成');
        },
        
        /**
         * 加载已装备的物品
         */
        _loadEquipment: function() {
            var saved = localStorage.getItem('worksoul_equipped');
            if (saved) {
                try {
                    this.equipped = JSON.parse(saved);
                } catch (e) {
                    console.warn('[CharacterPanel] 加载装备失败');
                }
            }
        },
        
        /**
         * 保存装备数据
         */
        _saveEquipment: function() {
            localStorage.setItem('worksoul_equipped', JSON.stringify(this.equipped));
        },
        
        /**
         * 创建UI
         */
        _createUI: function() {
            var old = document.getElementById('character-panel');
            if (old) old.remove();
            
            this.container = document.createElement('div');
            this.container.id = 'character-panel';
            this.container.className = 'char-panel-v2 hidden';
            this.container.innerHTML = this._generateHTML();
            
            document.body.appendChild(this.container);
            
            // 获取Canvas
            this.canvas = document.getElementById('char-main-canvas');
            if (this.canvas) {
                this.ctx = this.canvas.getContext('2d');
            }
            
            this._bindEvents();
        },
        
        /**
         * 生成HTML结构
         */
        _generateHTML: function() {
            return [
                '<div class="char-panel-inner">',
                '  <!-- 顶部：KPI仪表盘 -->',
                '  <div class="char-header-v2">',
                '    <div class="header-title">',
                '      <span class="title-icon">📊</span>',
                '      <span class="title-text">员工档案 - 装备管理</span>',
                '      <button class="close-btn-v2" id="char-close-v2">×</button>',
                '    </div>',
                '    <div class="kpi-dashboard">',
                '      <div class="kpi-label">当前身价 (Market Value)</div>',
                '      <div class="kpi-value">',
                '        <span class="kpi-number" id="kpi-power">0</span>',
                '        <span class="kpi-arrow" id="kpi-arrow">▲</span>',
                '      </div>',
                '      <div class="kpi-subtitle">综合 KPI 贡献值</div>',
                '    </div>',
                '  </div>',
                '  ',
                '  <!-- 中部：角色与装备 -->',
                '  <div class="char-body-v2">',
                '    <canvas id="char-main-canvas" width="680" height="400"></canvas>',
                '  </div>',
                '  ',
                '  <!-- 属性面板 -->',
                '  <div class="stats-panel-v2">',
                '    <div class="stat-item-v2"><span class="stat-icon">💇</span><span class="stat-name">发量</span><span class="stat-val" id="stat-hp">100</span></div>',
                '    <div class="stat-item-v2"><span class="stat-icon">🎯</span><span class="stat-name">甩锅力</span><span class="stat-val" id="stat-attack">25</span></div>',
                '    <div class="stat-item-v2"><span class="stat-icon">🛡️</span><span class="stat-name">脸皮值</span><span class="stat-val" id="stat-defense">0</span></div>',
                '    <div class="stat-item-v2"><span class="stat-icon">⚡</span><span class="stat-name">摸鱼速度</span><span class="stat-val" id="stat-speed">320</span></div>',
                '    <div class="stat-item-v2"><span class="stat-icon">🎨</span><span class="stat-name">画饼率</span><span class="stat-val" id="stat-crit">5%</span></div>',
                '  </div>',
                '  ',
                '  <!-- 底部：私人物品柜 -->',
                '  <div class="char-footer-v2">',
                '    <div class="drawer-header">',
                '      <span class="drawer-icon">🗄️</span>',
                '      <span class="drawer-title">私人物品柜</span>',
                '      <span class="drawer-count" id="inv-count-v2">0/20</span>',
                '      <button class="auto-equip-btn" id="btn-auto-equip">⚡ 全面升级配置</button>',
                '    </div>',
                '    <div class="drawer-grid" id="drawer-grid">',
                '      <!-- 背包格子动态生成 -->',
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
            
            // 关闭按钮
            var closeBtn = document.getElementById('char-close-v2');
            if (closeBtn) {
                closeBtn.onclick = function() { self.hide(); };
            }
            
            // 一键换装
            var autoBtn = document.getElementById('btn-auto-equip');
            if (autoBtn) {
                autoBtn.onclick = function() { self._autoEquip(); };
            }
            
            // Canvas 点击事件
            if (this.canvas) {
                this.canvas.onclick = function(e) {
                    self._handleCanvasClick(e);
                };
                this.canvas.onmousemove = function(e) {
                    self._handleCanvasHover(e);
                };
            }
        },
        
        /**
         * 显示面板
         */
        show: function() {
            if (!this.container) this._createUI();
            this.container.classList.remove('hidden');
            this.isVisible = true;
            
            this.powerAnimation.target = this._calculatePower(this.calculateStats());
            
            this._updateDisplay();
            this._updateInventory();
            this._startRenderLoop();
        },
        
        /**
         * 隐藏面板
         */
        hide: function() {
            if (this.container) {
                this.container.classList.add('hidden');
            }
            this.isVisible = false;
            this._stopRenderLoop();
        },
        
        /**
         * 开始渲染循环
         */
        _startRenderLoop: function() {
            var self = this;
            this._renderLoopId = requestAnimationFrame(function loop() {
                if (!self.isVisible) return;
                self._render();
                self._renderLoopId = requestAnimationFrame(loop);
            });
        },
        
        /**
         * 停止渲染循环
         */
        _stopRenderLoop: function() {
            if (this._renderLoopId) {
                cancelAnimationFrame(this._renderLoopId);
            }
        },
        
        /**
         * 主渲染函数
         */
        _render: function() {
            if (!this.ctx) return;
            
            var ctx = this.ctx;
            var w = this.canvas.width;
            var h = this.canvas.height;
            
            // 清空画布
            ctx.clearRect(0, 0, w, h);
            
            // 绘制背景
            this._drawBackground(ctx, w, h);
            
            // 绘制连接虚线
            this._drawConnectionLines(ctx, w, h);
            
            // 绘制角色
            this._drawCharacter(ctx, w, h);
            
            // 绘制装备槽位
            this._drawEquipSlots(ctx, w, h);
            
            // 更新战力动画
            this._updatePowerAnimation();
        },
        
        /**
         * 绘制背景
         */
        _drawBackground: function(ctx, w, h) {
            // 深蓝灰底色
            ctx.fillStyle = '#2d3436';
            ctx.fillRect(0, 0, w, h);
            
            // 网格线（工程图纸感）
            ctx.strokeStyle = 'rgba(99, 110, 114, 0.2)';
            ctx.lineWidth = 1;
            var gridSize = 20;
            
            for (var x = 0; x < w; x += gridSize) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, h);
                ctx.stroke();
            }
            for (var y = 0; y < h; y += gridSize) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(w, y);
                ctx.stroke();
            }
        },
        
        /**
         * 绘制连接虚线
         */
        _drawConnectionLines: function(ctx, w, h) {
            var centerX = w / 2;
            var centerY = h / 2 - 20;
            
            ctx.setLineDash([5, 5]);
            ctx.strokeStyle = 'rgba(0, 255, 136, 0.4)';
            ctx.lineWidth = 2;
            
            var slotPositions = this._getSlotPositions(w, h);
            
            for (var slot in slotPositions) {
                var pos = slotPositions[slot];
                var bodyPart = SlotConfig[slot].bodyPart;
                var targetX = centerX + (bodyPart.x - 0.5) * 120;
                var targetY = centerY + (bodyPart.y - 0.5) * 200;
                
                ctx.beginPath();
                ctx.moveTo(pos.x + pos.w / 2, pos.y + pos.h / 2);
                ctx.lineTo(targetX, targetY);
                ctx.stroke();
            }
            
            ctx.setLineDash([]);
        },
        
        /**
         * 绘制角色
         */
        _drawCharacter: function(ctx, w, h) {
            var centerX = w / 2;
            var centerY = h / 2;
            
            // 背景光晕
            var gradient = ctx.createRadialGradient(centerX, centerY, 0, centerX, centerY, 120);
            gradient.addColorStop(0, 'rgba(0, 255, 136, 0.15)');
            gradient.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(centerX, centerY, 120, 0, Math.PI * 2);
            ctx.fill();
            
            // 地面阴影
            ctx.fillStyle = 'rgba(0, 0, 0, 0.4)';
            ctx.beginPath();
            ctx.ellipse(centerX, centerY + 100, 50, 15, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // 绘制角色本体
            var baseY = centerY + 80;
            
            // 腿部
            ctx.fillStyle = '#2d3436';
            ctx.fillRect(centerX - 20, baseY - 60, 15, 50);
            ctx.fillRect(centerX + 5, baseY - 60, 15, 50);
            
            // 身体 - 根据装备变色
            var bodyItem = this.equipped.body;
            ctx.fillStyle = bodyItem ? this._getRarityColor(bodyItem.rarity) : '#4a5568';
            this._roundRect(ctx, centerX - 35, baseY - 130, 70, 80, 5);
            ctx.fill();
            
            // 白衬衫
            ctx.fillStyle = '#e2e8f0';
            ctx.fillRect(centerX - 15, baseY - 125, 30, 55);
            
            // 领带
            ctx.fillStyle = '#e53e3e';
            ctx.beginPath();
            ctx.moveTo(centerX, baseY - 125);
            ctx.lineTo(centerX - 8, baseY - 85);
            ctx.lineTo(centerX, baseY - 75);
            ctx.lineTo(centerX + 8, baseY - 85);
            ctx.closePath();
            ctx.fill();
            
            // 头部
            ctx.fillStyle = '#fbd38d';
            ctx.beginPath();
            ctx.arc(centerX, baseY - 160, 35, 0, Math.PI * 2);
            ctx.fill();
            
            // 头发 - 根据装备变色
            var headItem = this.equipped.head;
            ctx.fillStyle = headItem ? this._getRarityColor(headItem.rarity) : '#2d3748';
            ctx.beginPath();
            ctx.arc(centerX, baseY - 175, 30, Math.PI, 0);
            ctx.fill();
            
            // 眼睛
            ctx.fillStyle = '#2d3748';
            ctx.beginPath();
            ctx.arc(centerX - 12, baseY - 160, 5, 0, Math.PI * 2);
            ctx.arc(centerX + 12, baseY - 160, 5, 0, Math.PI * 2);
            ctx.fill();
            
            // 嘴巴（微笑）
            ctx.strokeStyle = '#2d3748';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(centerX, baseY - 145, 10, 0.1 * Math.PI, 0.9 * Math.PI);
            ctx.stroke();
            
            // 武器 - 右手
            var weaponItem = this.equipped.weapon;
            if (weaponItem) {
                ctx.fillStyle = this._getRarityColor(weaponItem.rarity);
                ctx.fillRect(centerX + 40, baseY - 100, 35, 10);
                ctx.fillRect(centerX + 45, baseY - 120, 25, 25);
                
                // 武器图标
                ctx.font = '20px Arial';
                ctx.fillStyle = '#fff';
                ctx.textAlign = 'center';
                ctx.fillText(weaponItem.icon || '⌨️', centerX + 57, baseY - 100);
            }
            
            // 饰品 - 腰间
            var accItem = this.equipped.accessory;
            if (accItem) {
                ctx.font = '24px Arial';
                ctx.fillStyle = this._getRarityColor(accItem.rarity);
                ctx.textAlign = 'center';
                ctx.fillText(accItem.icon || '☕', centerX - 45, baseY - 70);
            }
            
            // 角色名
            ctx.font = 'bold 16px "Courier New"';
            ctx.fillStyle = '#00ff88';
            ctx.textAlign = 'center';
            var playerName = window.ProfileSystem ? ProfileSystem.getName() : '新员工';
            var playerTitle = window.ProfileSystem ? ProfileSystem._getTitle() : '实习生';
            ctx.fillText(playerTitle + ' · ' + playerName, centerX, baseY + 25);
        },
        
        /**
         * 获取槽位位置
         */
        _getSlotPositions: function(w, h) {
            var slotW = 90;
            var slotH = 100;
            var margin = 20;
            
            return {
                head: { x: margin, y: 30, w: slotW, h: slotH },
                weapon: { x: w - slotW - margin, y: 30, w: slotW, h: slotH },
                body: { x: margin, y: h - slotH - 30, w: slotW, h: slotH },
                accessory: { x: w - slotW - margin, y: h - slotH - 30, w: slotW, h: slotH }
            };
        },
        
        /**
         * 绘制装备槽位
         */
        _drawEquipSlots: function(ctx, w, h) {
            var positions = this._getSlotPositions(w, h);
            var self = this;
            
            for (var slot in positions) {
                var pos = positions[slot];
                var config = SlotConfig[slot];
                var item = this.equipped[slot];
                var isHover = this.slotHover === slot;
                
                // 槽位背景 - 内凹效果
                ctx.fillStyle = isHover ? '#3d4852' : '#1a202c';
                this._roundRect(ctx, pos.x, pos.y, pos.w, pos.h, 8);
                ctx.fill();
                
                // 内凹边框
                ctx.strokeStyle = '#0d1117';
                ctx.lineWidth = 3;
                this._roundRect(ctx, pos.x, pos.y, pos.w, pos.h, 8);
                ctx.stroke();
                
                ctx.strokeStyle = isHover ? '#00ff88' : '#4a5568';
                ctx.lineWidth = 2;
                this._roundRect(ctx, pos.x + 2, pos.y + 2, pos.w - 4, pos.h - 4, 6);
                ctx.stroke();
                
                if (item) {
                    // 有装备 - 显示装备
                    var rarityColor = this._getRarityColor(item.rarity);
                    
                    // 稀有度边框
                    ctx.strokeStyle = rarityColor;
                    ctx.lineWidth = 3;
                    ctx.shadowColor = rarityColor;
                    ctx.shadowBlur = isHover ? 15 : 8;
                    this._roundRect(ctx, pos.x + 4, pos.y + 4, pos.w - 8, pos.h - 8, 5);
                    ctx.stroke();
                    ctx.shadowBlur = 0;
                    
                    // 装备图标
                    ctx.font = '36px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = '#fff';
                    ctx.fillText(item.icon || '📦', pos.x + pos.w/2, pos.y + pos.h/2 - 10);
                    
                    // 装备名称
                    ctx.font = '11px "Courier New"';
                    ctx.fillStyle = rarityColor;
                    ctx.fillText(item.name.slice(0, 6), pos.x + pos.w/2, pos.y + pos.h - 15);
                } else {
                    // 无装备 - 显示占位符
                    ctx.font = '40px Arial';
                    ctx.textAlign = 'center';
                    ctx.textBaseline = 'middle';
                    ctx.fillStyle = 'rgba(74, 85, 104, 0.5)';
                    ctx.fillText(config.placeholder, pos.x + pos.w/2, pos.y + pos.h/2 - 10);
                    
                    // 空槽提示
                    ctx.font = '11px "Courier New"';
                    ctx.fillStyle = '#718096';
                    ctx.fillText(config.emptyText, pos.x + pos.w/2, pos.y + pos.h - 15);
                }
                
                // 槽位名称标签
                ctx.font = '10px "Courier New"';
                ctx.fillStyle = '#a0aec0';
                ctx.textAlign = 'center';
                ctx.fillText(config.name, pos.x + pos.w/2, pos.y + 12);
            }
        },
        
        /**
         * 圆角矩形辅助函数
         */
        _roundRect: function(ctx, x, y, w, h, r) {
            ctx.beginPath();
            ctx.moveTo(x + r, y);
            ctx.lineTo(x + w - r, y);
            ctx.quadraticCurveTo(x + w, y, x + w, y + r);
            ctx.lineTo(x + w, y + h - r);
            ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
            ctx.lineTo(x + r, y + h);
            ctx.quadraticCurveTo(x, y + h, x, y + h - r);
            ctx.lineTo(x, y + r);
            ctx.quadraticCurveTo(x, y, x + r, y);
            ctx.closePath();
        },
        
        /**
         * 更新显示
         */
        _updateDisplay: function() {
            var stats = this.calculateStats();
            
            // 更新属性显示
            var hpEl = document.getElementById('stat-hp');
            var atkEl = document.getElementById('stat-attack');
            var defEl = document.getElementById('stat-defense');
            var spdEl = document.getElementById('stat-speed');
            var critEl = document.getElementById('stat-crit');
            
            if (hpEl) hpEl.textContent = Math.floor(stats.hp);
            if (atkEl) atkEl.textContent = Math.floor(stats.attack);
            if (defEl) defEl.textContent = Math.floor(stats.defense);
            if (spdEl) spdEl.textContent = Math.floor(stats.speed);
            if (critEl) critEl.textContent = Math.floor(stats.critRate * 100) + '%';
        },
        
        /**
         * 更新战力动画
         */
        _updatePowerAnimation: function() {
            var anim = this.powerAnimation;
            var diff = anim.target - anim.current;
            
            if (Math.abs(diff) > 1) {
                anim.current += diff * 0.1;
            } else {
                anim.current = anim.target;
            }
            
            var powerEl = document.getElementById('kpi-power');
            var arrowEl = document.getElementById('kpi-arrow');
            
            if (powerEl) {
                powerEl.textContent = Math.floor(anim.current);
            }
            
            if (arrowEl) {
                if (diff > 0) {
                    arrowEl.textContent = '▲';
                    arrowEl.style.color = '#48bb78';
                } else if (diff < 0) {
                    arrowEl.textContent = '▼';
                    arrowEl.style.color = '#f56565';
                } else {
                    arrowEl.textContent = '─';
                    arrowEl.style.color = '#a0aec0';
                }
            }
        },
        
        /**
         * 更新背包显示
         */
        _updateInventory: function() {
            var gridEl = document.getElementById('drawer-grid');
            if (!gridEl) return;
            
            gridEl.innerHTML = '';
            
            // 获取背包物品
            var items = [];
            if (window.LootSystem && LootSystem.permanentInventory) {
                items = LootSystem.permanentInventory.filter(function(item) {
                    return item && item.type === 'equipment';
                });
            }
            
            // 更新计数
            var countEl = document.getElementById('inv-count-v2');
            if (countEl) {
                countEl.textContent = items.length + '/20';
            }
            
            // 生成20个格子
            var self = this;
            for (var i = 0; i < 20; i++) {
                var cell = document.createElement('div');
                cell.className = 'drawer-cell';
                
                if (items[i]) {
                    var item = items[i];
                    cell.className += ' has-item rarity-' + item.rarity;
                    cell.style.borderColor = this._getRarityColor(item.rarity);
                    cell.innerHTML = [
                        '<div class="cell-icon">' + (item.icon || '📦') + '</div>',
                        '<div class="cell-name">' + (item.name || '').slice(0, 4) + '</div>'
                    ].join('');
                    
                    (function(itemRef, idx) {
                        cell.onclick = function() {
                            self._onInventoryItemClick(itemRef, idx);
                        };
                    })(item, i);
                } else {
                    cell.className += ' empty';
                    cell.innerHTML = '<div class="cell-empty">空</div>';
                }
                
                gridEl.appendChild(cell);
            }
        },
        
        /**
         * Canvas点击处理
         */
        _handleCanvasClick: function(e) {
            var rect = this.canvas.getBoundingClientRect();
            var scaleX = this.canvas.width / rect.width;
            var scaleY = this.canvas.height / rect.height;
            var x = (e.clientX - rect.left) * scaleX;
            var y = (e.clientY - rect.top) * scaleY;
            
            var positions = this._getSlotPositions(this.canvas.width, this.canvas.height);
            
            for (var slot in positions) {
                var pos = positions[slot];
                if (x >= pos.x && x <= pos.x + pos.w && y >= pos.y && y <= pos.y + pos.h) {
                    this._onSlotClick(slot);
                    return;
                }
            }
        },
        
        /**
         * Canvas悬停处理
         */
        _handleCanvasHover: function(e) {
            var rect = this.canvas.getBoundingClientRect();
            var scaleX = this.canvas.width / rect.width;
            var scaleY = this.canvas.height / rect.height;
            var x = (e.clientX - rect.left) * scaleX;
            var y = (e.clientY - rect.top) * scaleY;
            
            var positions = this._getSlotPositions(this.canvas.width, this.canvas.height);
            var newHover = null;
            
            for (var slot in positions) {
                var pos = positions[slot];
                if (x >= pos.x && x <= pos.x + pos.w && y >= pos.y && y <= pos.y + pos.h) {
                    newHover = slot;
                    break;
                }
            }
            
            if (newHover !== this.slotHover) {
                this.slotHover = newHover;
                this.canvas.style.cursor = newHover ? 'pointer' : 'default';
            }
        },
        
        /**
         * 点击槽位
         */
        _onSlotClick: function(slotType) {
            var item = this.equipped[slotType];
            
            if (item) {
                // 卸下装备
                this.equipped[slotType] = null;
                
                if (window.LootSystem) {
                    LootSystem.permanentInventory.push(item);
                    LootSystem._savePermanent();
                }
                
                this._saveEquipment();
                this.powerAnimation.target = this._calculatePower(this.calculateStats());
                this._updateDisplay();
                this._updateInventory();
                this.applyToPlayer();
            } else {
                // 高亮可穿戴的装备
                this._highlightEquippable(slotType);
            }
        },
        
        /**
         * 高亮可穿戴装备
         */
        _highlightEquippable: function(slotType) {
            var cells = document.querySelectorAll('.drawer-cell.has-item');
            cells.forEach(function(cell) {
                cell.classList.remove('highlight');
            });
            
            // 找到对应槽位的装备并高亮
            if (window.LootSystem) {
                var items = LootSystem.permanentInventory;
                for (var i = 0; i < items.length; i++) {
                    if (items[i] && items[i].slot === slotType) {
                        var cell = document.querySelectorAll('.drawer-cell')[i];
                        if (cell) cell.classList.add('highlight');
                    }
                }
            }
        },
        
        /**
         * 点击背包物品
         */
        _onInventoryItemClick: function(item, index) {
            this.equip(item);
        },
        
        /**
         * 装备物品（公开方法）
         */
        equip: function(item) {
            if (!item) return false;
            
            var slotType = item.slot || this._guessSlot(item);
            
            if (slotType) {
                var oldItem = this.equipped[slotType];
                this.equipped[slotType] = item;
                
                if (window.LootSystem) {
                    var idx = LootSystem.permanentInventory.indexOf(item);
                    if (idx >= 0) {
                        LootSystem.permanentInventory.splice(idx, 1);
                    }
                    if (oldItem) {
                        LootSystem.permanentInventory.push(oldItem);
                    }
                    LootSystem._savePermanent();
                }
                
                this._saveEquipment();
                this.powerAnimation.target = this._calculatePower(this.calculateStats());
                this._updateDisplay();
                this._updateInventory();
                this.applyToPlayer();
                return true;
            }
            return false;
        },
        
        /**
         * 卸下装备（公开方法）
         */
        unequip: function(slotType) {
            if (!slotType || !this.equipped[slotType]) return false;
            
            var item = this.equipped[slotType];
            this.equipped[slotType] = null;
            
            if (window.LootSystem && item) {
                LootSystem.permanentInventory.push(item);
                LootSystem._savePermanent();
            }
            
            this._saveEquipment();
            this.powerAnimation.target = this._calculatePower(this.calculateStats());
            this._updateDisplay();
            this._updateInventory();
            this.applyToPlayer();
            return true;
        },
        
        /**
         * 一键换装（公开方法）
         */
        autoEquip: function() {
            this._autoEquip();
        },
        
        /**
         * 一键换装
         */
        _autoEquip: function() {
            if (!window.LootSystem) return;
            
            var slots = ['head', 'weapon', 'body', 'accessory'];
            var self = this;
            
            slots.forEach(function(slot) {
                // 找该槽位最好的装备
                var candidates = LootSystem.permanentInventory.filter(function(item) {
                    return item && item.slot === slot;
                });
                
                if (candidates.length === 0) return;
                
                // 按稀有度排序
                var rarityOrder = { UR: 5, SSR: 4, SR: 3, R: 2, N: 1 };
                candidates.sort(function(a, b) {
                    return (rarityOrder[b.rarity] || 0) - (rarityOrder[a.rarity] || 0);
                });
                
                var best = candidates[0];
                var current = self.equipped[slot];
                
                // 比较稀有度
                if (!current || (rarityOrder[best.rarity] || 0) > (rarityOrder[current.rarity] || 0)) {
                    // 替换
                    if (current) {
                        LootSystem.permanentInventory.push(current);
                    }
                    
                    var idx = LootSystem.permanentInventory.indexOf(best);
                    if (idx >= 0) {
                        LootSystem.permanentInventory.splice(idx, 1);
                    }
                    
                    self.equipped[slot] = best;
                }
            });
            
            LootSystem._savePermanent();
            this._saveEquipment();
            this.powerAnimation.target = this._calculatePower(this.calculateStats());
            this._updateDisplay();
            this._updateInventory();
            this.applyToPlayer();
        },
        
        /**
         * 猜测物品槽位
         */
        _guessSlot: function(item) {
            var name = (item.name || '').toLowerCase();
            if (name.includes('键盘') || name.includes('鼠标') || name.includes('武器')) return 'weapon';
            if (name.includes('耳机') || name.includes('帽') || name.includes('头')) return 'head';
            if (name.includes('工牌') || name.includes('西装') || name.includes('护甲')) return 'body';
            return 'accessory';
        },
        
        /**
         * 计算总属性
         */
        calculateStats: function() {
            var stats = Object.assign({}, this.baseStats);
            
            for (var slot in this.equipped) {
                var item = this.equipped[slot];
                if (item && item.stats) {
                    for (var stat in item.stats) {
                        if (stats[stat] !== undefined) {
                            stats[stat] += item.stats[stat];
                        }
                    }
                }
            }
            
            return stats;
        },
        
        /**
         * 计算战力
         */
        _calculatePower: function(stats) {
            return Math.floor(
                stats.hp * 1 +
                stats.attack * 5 +
                stats.defense * 3 +
                stats.speed * 0.5 +
                stats.critRate * 100
            );
        },
        
        /**
         * 获取稀有度颜色
         */
        _getRarityColor: function(rarity) {
            switch (rarity) {
                case 'UR': return '#ff4757';
                case 'SSR': return '#ffa502';
                case 'SR': return '#a55eea';
                case 'R': return '#3498db';
                default: return '#95a5a6';
            }
        },
        
        /**
         * 应用属性到玩家
         */
        applyToPlayer: function() {
            var stats = this.calculateStats();
            
            if (window.Player) {
                Player.maxHp = stats.hp;
                Player.bulletDamage = stats.attack;
                Player.defense = stats.defense;
                Player.speed = stats.speed;
                Player.critRate = stats.critRate;
            }
            
            if (window.CONFIG) {
                CONFIG.PLAYER.HP = stats.hp;
                CONFIG.PLAYER.BULLET_DAMAGE = stats.attack;
                CONFIG.PLAYER.SPEED = stats.speed;
            }
        },
        
        /**
         * 获取战力
         */
        getPower: function() {
            return this._calculatePower(this.calculateStats());
        }
    };

})();
