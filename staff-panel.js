/**
 * =========================================================
 * 打工魂：阴间电梯 - 员工卡牌界面
 * =========================================================
 * 复古档案风格的人事管理界面
 */

(function() {
    'use strict';

    window.StaffPanel = {
        isVisible: false,
        selectedStaff: null,
        mode: 'roster',  // 'roster' | 'deploy'
        
        // Canvas 渲染
        canvas: null,
        ctx: null,
        
        // UI 状态
        scrollOffset: 0,
        cardPositions: [],

        /**
         * 初始化
         */
        init: function() {
            this._createElements();
            this._bindEvents();
        },

        /**
         * 创建DOM元素
         */
        _createElements: function() {
            if (document.getElementById('staff-panel')) return;

            var panel = document.createElement('div');
            panel.id = 'staff-panel';
            panel.className = 'staff-panel hidden';
            panel.innerHTML = [
                '<div class="staff-panel-bg">',
                '  <div class="staff-header">',
                '    <div class="staff-title">📁 人才档案库</div>',
                '    <button class="staff-close-btn" id="staff-close">✕</button>',
                '  </div>',
                '  <div class="staff-stats-bar">',
                '    <span class="staff-count">人才数量: <span id="staff-total">0</span></span>',
                '    <span class="staff-power">总战力: <span id="staff-power">0</span></span>',
                '  </div>',
                '  <div class="staff-squad-section">',
                '    <div class="squad-title">📋 当前编队</div>',
                '    <div class="squad-slots" id="squad-slots"></div>',
                '  </div>',
                '  <div class="staff-roster-section">',
                '    <div class="roster-title">👥 候补人才</div>',
                '    <div class="roster-grid" id="roster-grid"></div>',
                '  </div>',
                '</div>',
                '<div class="staff-detail-popup hidden" id="staff-detail">',
                '  <div class="detail-card">',
                '    <div class="detail-portrait" id="detail-portrait"></div>',
                '    <div class="detail-name" id="detail-name">员工名</div>',
                '    <div class="detail-rarity" id="detail-rarity">稀有度</div>',
                '    <div class="detail-stats" id="detail-stats"></div>',
                '    <div class="detail-skills" id="detail-skills"></div>',
                '    <div class="detail-buttons">',
                '      <button class="detail-btn deploy-btn" id="btn-deploy">[ 上岗 ]</button>',
                '      <button class="detail-btn remove-btn" id="btn-remove">[ 解雇 ]</button>',
                '    </div>',
                '    <button class="detail-close" id="detail-close">关闭</button>',
                '  </div>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(panel);
        },

        /**
         * 绑定事件
         */
        _bindEvents: function() {
            var self = this;

            document.getElementById('staff-close').addEventListener('click', function() {
                self.hide();
            });

            document.getElementById('detail-close').addEventListener('click', function() {
                self._hideDetail();
            });

            document.getElementById('btn-deploy').addEventListener('click', function() {
                self._deploySelected();
            });

            document.getElementById('btn-remove').addEventListener('click', function() {
                self._removeSelected();
            });
        },

        /**
         * 显示面板
         */
        show: function(mode) {
            this.isVisible = true;
            this.mode = mode || 'roster';
            
            var panel = document.getElementById('staff-panel');
            panel.classList.remove('hidden');
            
            this._render();
        },

        /**
         * 隐藏面板
         */
        hide: function() {
            this.isVisible = false;
            var panel = document.getElementById('staff-panel');
            panel.classList.add('hidden');
            this._hideDetail();
        },

        /**
         * 渲染界面
         */
        _render: function() {
            this._renderStats();
            this._renderSquadSlots();
            this._renderRoster();
        },

        /**
         * 渲染统计信息
         */
        _renderStats: function() {
            var owned = StaffSystem.getOwnedStaff();
            document.getElementById('staff-total').textContent = owned.length;
            document.getElementById('staff-power').textContent = StaffSystem.calculateTotalPower();
        },

        /**
         * 渲染编队槽位
         */
        _renderSquadSlots: function() {
            var self = this;
            var container = document.getElementById('squad-slots');
            container.innerHTML = '';

            var squadMembers = StaffSystem.getSquadMembers();
            
            for (var i = 0; i < StaffSystem.maxSquadSize; i++) {
                var slot = document.createElement('div');
                slot.className = 'squad-slot';
                slot.dataset.slotIndex = i;
                
                var member = squadMembers[i];
                if (member) {
                    slot.innerHTML = this._renderMiniCard(member, true);
                    slot.classList.add('filled');
                } else {
                    slot.innerHTML = '<div class="slot-empty">+ 空位</div>';
                    slot.classList.add('empty');
                }
                
                slot.addEventListener('click', function(e) {
                    var slotIndex = parseInt(this.dataset.slotIndex);
                    var memberId = squadMembers[slotIndex] ? squadMembers[slotIndex].instanceId : null;
                    
                    if (memberId) {
                        self._showDetail(memberId, slotIndex);
                    } else {
                        // 空位点击 - 跳转到后勤抽卡界面
                        self.hide();
                        if (window.GachaSystem) {
                            GachaSystem.show();
                        }
                    }
                });
                
                container.appendChild(slot);
            }
        },

        /**
         * 渲染候补名单
         */
        _renderRoster: function() {
            var self = this;
            var container = document.getElementById('roster-grid');
            container.innerHTML = '';

            var owned = StaffSystem.getOwnedStaff();
            var undeployed = owned.filter(function(s) { return !s.isDeployed; });

            if (undeployed.length === 0) {
                container.innerHTML = '<div class="roster-empty">暂无候补人才<br>去茶水间招募吧！</div>';
                return;
            }

            undeployed.forEach(function(staff) {
                var card = document.createElement('div');
                card.className = 'roster-card';
                card.dataset.instanceId = staff.instanceId;
                card.innerHTML = self._renderMiniCard(staff, false);
                
                card.addEventListener('click', function() {
                    self._showDetail(staff.instanceId, -1);
                });
                
                container.appendChild(card);
            });
        },

        /**
         * 渲染迷你卡牌
         */
        _renderMiniCard: function(staff, isDeployed) {
            // 获取稀有度信息
            var rarityName = 'N';
            var rarityColor = '#888888';
            
            if (staff.rarity) {
                if (typeof staff.rarity === 'string') {
                    rarityName = staff.rarity;
                    var colorMap = { N: '#aaaaaa', R: '#55aaff', SR: '#aa55ff', SSR: '#ffaa00', UR: '#ff5555' };
                    rarityColor = colorMap[staff.rarity] || '#888888';
                } else if (staff.rarity.name) {
                    rarityName = staff.rarity.name;
                    rarityColor = staff.rarity.color || '#888888';
                }
            }
            
            var power = StaffSystem.calculatePower(staff);
            var statusText = isDeployed ? '在岗' : '待业';
            var statusClass = isDeployed ? 'status-active' : 'status-idle';
            
            // 支持抽卡系统的avatar字段
            var faceIcon = '😐';
            if (staff.appearance) {
                if (staff.appearance.avatar) {
                    faceIcon = staff.appearance.avatar;
                } else if (staff.appearance.hasGlasses) {
                    faceIcon = '🤓';
                }
            }
            
            // 根据稀有度设置不同的背景色
            var bodyColor = (staff.appearance && staff.appearance.bodyColor) ? staff.appearance.bodyColor : '#666';
            
            // 根据稀有度设置卡片背景渐变
            var bgGradient = 'linear-gradient(135deg, #fff, #f0e8d8)';
            if (rarityName === 'R') bgGradient = 'linear-gradient(135deg, #e8f4ff, #d0e8ff)';
            if (rarityName === 'SR') bgGradient = 'linear-gradient(135deg, #f4e8ff, #e0d0ff)';
            if (rarityName === 'SSR') bgGradient = 'linear-gradient(135deg, #fff8e0, #ffe8a0)';
            if (rarityName === 'UR') bgGradient = 'linear-gradient(135deg, #ffe8e8, #ffc0c0)';
            
            // 卡片边框发光效果（高稀有度）
            var glowStyle = '';
            if (rarityName === 'SSR') glowStyle = 'box-shadow: 0 0 10px rgba(255,170,0,0.5);';
            if (rarityName === 'UR') glowStyle = 'box-shadow: 0 0 15px rgba(255,85,85,0.7);';
            
            // 显示名字（截取显示）
            var displayName = staff.name || '未知';
            if (displayName.length > 8) {
                displayName = displayName.substring(0, 7) + '…';
            }
            
            return [
                '<div class="mini-card" style="border-color:' + rarityColor + '; background:' + bgGradient + ';' + glowStyle + '">',
                '  <div class="mini-portrait" style="background:' + bodyColor + '; border: 2px solid ' + rarityColor + ';">',
                '    <div class="mini-face">' + faceIcon + '</div>',
                '  </div>',
                '  <div class="mini-info">',
                '    <div class="mini-name" title="' + staff.name + '">' + displayName + '</div>',
                '    <div class="mini-rarity" style="color:' + rarityColor + '">' + rarityName + '</div>',
                '    <div class="mini-power">战力: ' + power + '</div>',
                '    <div class="mini-status ' + statusClass + '">' + statusText + '</div>',
                '  </div>',
                '</div>'
            ].join('');
        },

        /**
         * 显示详情弹窗
         */
        _showDetail: function(instanceId, fromSlot) {
            var staff = StaffSystem.getStaff(instanceId);
            if (!staff) return;

            this.selectedStaff = staff;
            this.selectedSlot = fromSlot;

            var popup = document.getElementById('staff-detail');
            popup.classList.remove('hidden');

            // 兼容两种数据格式
            var appearance = staff.appearance || {};
            var stats = staff.stats || staff.baseStats || { hp: 50, attack: 10, defense: 10, speed: 100 };
            var rarity = staff.rarity || { name: 'N', color: '#888' };
            var skills = staff.skills || ['无'];

            // 渲染头像
            var portrait = document.getElementById('detail-portrait');
            portrait.style.background = appearance.bodyColor || '#666';
            var faceIcon = appearance.avatar || (appearance.hasGlasses ? '🤓' : '😐');
            portrait.innerHTML = '<div class="portrait-face">' + faceIcon + '</div>';

            // 名字和稀有度
            document.getElementById('detail-name').textContent = staff.name;
            var rarityEl = document.getElementById('detail-rarity');
            rarityEl.textContent = rarity.name + ' 级员工';
            rarityEl.style.color = rarity.color;

            // 属性
            var statsEl = document.getElementById('detail-stats');
            statsEl.innerHTML = [
                '<div class="stat-row"><span>生命值:</span><span>' + stats.hp + '</span></div>',
                '<div class="stat-row"><span>内卷力(攻击):</span><span>' + stats.attack + '</span></div>',
                '<div class="stat-row"><span>摸鱼力(防御):</span><span>' + stats.defense + '</span></div>',
                '<div class="stat-row"><span>速度:</span><span>' + stats.speed + '</span></div>',
                '<div class="stat-row total"><span>综合战力:</span><span>' + StaffSystem.calculatePower(staff) + '</span></div>'
            ].join('');

            // 技能
            var skillsEl = document.getElementById('detail-skills');
            skillsEl.innerHTML = '<div class="skills-title">技能:</div>' +
                skills.map(function(s) { return '<span class="skill-tag">' + s + '</span>'; }).join('');

            // 按钮状态
            var deployBtn = document.getElementById('btn-deploy');
            var removeBtn = document.getElementById('btn-remove');
            
            if (staff.isDeployed) {
                deployBtn.textContent = '[ 下岗 ]';
                deployBtn.classList.add('undeploy');
            } else {
                deployBtn.textContent = '[ 上岗 ]';
                deployBtn.classList.remove('undeploy');
            }
        },

        /**
         * 隐藏详情弹窗
         */
        _hideDetail: function() {
            var popup = document.getElementById('staff-detail');
            popup.classList.add('hidden');
            this.selectedStaff = null;
        },

        /**
         * 部署/下岗选中员工
         */
        _deploySelected: function() {
            if (!this.selectedStaff) return;

            if (this.selectedStaff.isDeployed) {
                // 下岗
                var slotIndex = StaffSystem.squad.indexOf(this.selectedStaff.instanceId);
                if (slotIndex >= 0) {
                    StaffSystem.removeFromSquad(slotIndex);
                }
            } else {
                // 上岗 - 找第一个空槽位
                var emptySlot = -1;
                for (var i = 0; i < StaffSystem.maxSquadSize; i++) {
                    if (!StaffSystem.squad[i]) {
                        emptySlot = i;
                        break;
                    }
                }

                if (emptySlot >= 0) {
                    StaffSystem.deployToSquad(this.selectedStaff.instanceId, emptySlot);
                    
                    // 触发教程事件
                    if (window.TutorialManager && !TutorialManager.isCompleted()) {
                        this._hideDetail();
                        this.hide();  // 关闭面板
                        TutorialManager.completeAction('staff_deployed');
                        return;  // 教程模式下直接返回
                    }
                } else {
                    alert('编队已满！请先让其他员工下岗。');
                    return;
                }
            }

            this._hideDetail();
            this._render();
        },

        /**
         * 解雇选中员工
         */
        _removeSelected: function() {
            if (!this.selectedStaff) return;

            if (confirm('确定要解雇 ' + this.selectedStaff.name + ' 吗？\n（此操作不可撤销）')) {
                StaffSystem.removeStaff(this.selectedStaff.instanceId);
                this._hideDetail();
                this._render();
            }
        }
    };

})();


