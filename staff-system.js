/**
 * =========================================================
 * 打工魂：阴间电梯 - 员工卡牌数据系统
 * =========================================================
 * 管理所有员工卡牌的数据、状态和编队
 */

(function() {
    'use strict';

    // 员工类型枚举
    window.StaffType = {
        INTERN: 'intern',       // 实习生
        CLEANER: 'cleaner',     // 保洁
        MANAGER: 'manager',     // 经理
        CFO: 'cfo',             // 财务总监
        HACKER: 'hacker',       // 程序员
        SALES: 'sales'          // 销售
    };

    // 员工稀有度
    window.StaffRarity = {
        N: { name: 'N', color: '#888888', multiplier: 1.0 },
        R: { name: 'R', color: '#55aaff', multiplier: 1.2 },
        SR: { name: 'SR', color: '#aa55ff', multiplier: 1.5 },
        SSR: { name: 'SSR', color: '#ffaa00', multiplier: 2.0 }
    };

    // 员工模板库
    var STAFF_TEMPLATES = {
        'intern_xiaowang': {
            id: 'intern_xiaowang',
            name: '实习生·小王',
            type: StaffType.INTERN,
            rarity: StaffRarity.R,
            baseStats: {
                hp: 80,
                attack: 15,
                defense: 10,
                speed: 100
            },
            skills: ['自动攻击', '背锅'],
            appearance: {
                bodyColor: '#4488ff',
                tieColor: '#2255aa',
                hasGlasses: false,
                hairStyle: 'short'
            },
            quotes: [
                '老板，咖啡泡好了。',
                '收到，马上处理！',
                '加班？没问题！',
                '我先跑了...'
            ]
        },
        'cleaner_ayi': {
            id: 'cleaner_ayi',
            name: '保洁·阿姨',
            type: StaffType.CLEANER,
            rarity: StaffRarity.N,
            baseStats: {
                hp: 60,
                attack: 8,
                defense: 20,
                speed: 60
            },
            skills: ['清扫', '发现秘密'],
            appearance: {
                bodyColor: '#88aa66',
                tieColor: '#557744',
                hasGlasses: false,
                hairStyle: 'bun'
            },
            quotes: [
                '这里脏死了！',
                '年轻人要多吃饭。',
                '小心地滑。'
            ]
        },
        'manager_laoli': {
            id: 'manager_laoli',
            name: '经理·老李',
            type: StaffType.MANAGER,
            rarity: StaffRarity.SR,
            baseStats: {
                hp: 100,
                attack: 25,
                defense: 15,
                speed: 80
            },
            skills: ['画饼', '甩锅', '开会'],
            appearance: {
                bodyColor: '#334455',
                tieColor: '#aa0000',
                hasGlasses: true,
                hairStyle: 'bald'
            },
            quotes: [
                '这个季度的目标...',
                '我们要有狼性！',
                '周末开个会。'
            ]
        },
        'cfo_laozhang': {
            id: 'cfo_laozhang',
            name: 'CFO·老张',
            type: StaffType.CFO,
            rarity: StaffRarity.SSR,
            baseStats: {
                hp: 70,
                attack: 30,
                defense: 8,
                speed: 70
            },
            skills: ['财务分析', '股票内幕', '成本削减'],
            appearance: {
                bodyColor: '#222222',
                tieColor: '#ffd700',
                hasGlasses: true,
                hairStyle: 'slick'
            },
            quotes: [
                '预算超了。',
                '这笔账不太对...',
                '买入！'
            ]
        },
        'hacker_xiaoming': {
            id: 'hacker_xiaoming',
            name: '程序员·小明',
            type: StaffType.HACKER,
            rarity: StaffRarity.R,
            baseStats: {
                hp: 50,
                attack: 35,
                defense: 5,
                speed: 90
            },
            skills: ['代码攻击', '调试', '摸鱼'],
            appearance: {
                bodyColor: '#333333',
                tieColor: '#00ff00',
                hasGlasses: true,
                hairStyle: 'messy'
            },
            quotes: [
                '又是一个Bug...',
                '这代码谁写的？',
                '我在重构。'
            ]
        },
        'sales_xiaomei': {
            id: 'sales_xiaomei',
            name: '销售·小美',
            type: StaffType.SALES,
            rarity: StaffRarity.SR,
            baseStats: {
                hp: 65,
                attack: 20,
                defense: 12,
                speed: 110
            },
            skills: ['话术', '拉客', '返点'],
            appearance: {
                bodyColor: '#ff6699',
                tieColor: '#cc3366',
                hasGlasses: false,
                hairStyle: 'long'
            },
            quotes: [
                '亲，了解一下？',
                '这个月业绩要冲！',
                '合同签了吗？'
            ]
        }
    };

    window.StaffSystem = {
        // 玩家拥有的员工列表
        ownedStaff: [],
        
        // 当前编队（最多3人）
        squad: [null, null, null],
        
        // 编队槽位数
        maxSquadSize: 3,

        /**
         * 初始化
         */
        init: function() {
            this._loadData();
            console.log('[StaffSystem] 初始化完成，拥有员工:', this.ownedStaff.length);
        },

        /**
         * 加载数据
         */
        _loadData: function() {
            try {
                var saved = localStorage.getItem('worksoul_staff');
                if (saved) {
                    var data = JSON.parse(saved);
                    this.ownedStaff = data.ownedStaff || [];
                    this.squad = data.squad || [null, null, null];
                    
                    // 修复旧数据格式
                    this.ownedStaff = this.ownedStaff.map(function(staff) {
                        // 确保有stats
                        if (!staff.stats && !staff.baseStats) {
                            staff.stats = { hp: 50, attack: 10, defense: 10, speed: 100 };
                        }
                        // 确保有appearance
                        if (!staff.appearance) {
                            staff.appearance = { bodyColor: '#666', avatar: '😐' };
                        }
                        // 确保rarity格式正确
                        if (typeof staff.rarity === 'string') {
                            var colorMap = { N: '#aaaaaa', R: '#55aaff', SR: '#aa55ff', SSR: '#ffaa00', UR: '#ff5555' };
                            var multMap = { N: 1.0, R: 1.2, SR: 1.5, SSR: 2.0, UR: 3.0 };
                            staff.rarity = {
                                name: staff.rarity,
                                color: colorMap[staff.rarity] || '#888',
                                multiplier: multMap[staff.rarity] || 1.0
                            };
                        }
                        return staff;
                    });
                }
            } catch (e) {
                console.warn('[StaffSystem] 加载失败:', e);
            }
        },

        /**
         * 保存数据
         */
        _saveData: function() {
            try {
                localStorage.setItem('worksoul_staff', JSON.stringify({
                    ownedStaff: this.ownedStaff,
                    squad: this.squad
                }));
            } catch (e) {
                console.warn('[StaffSystem] 保存失败:', e);
            }
        },

        /**
         * 获取员工模板
         */
        getTemplate: function(templateId) {
            return STAFF_TEMPLATES[templateId] || null;
        },

        /**
         * 获取所有模板
         */
        getAllTemplates: function() {
            return STAFF_TEMPLATES;
        },

        /**
         * 添加员工
         */
        addStaff: function(templateId) {
            var template = STAFF_TEMPLATES[templateId];
            if (!template) {
                console.warn('[StaffSystem] 未知员工模板:', templateId);
                return null;
            }

            // 创建员工实例
            var staff = {
                instanceId: 'staff_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9),
                templateId: templateId,
                name: template.name,
                type: template.type,
                rarity: template.rarity,
                level: 1,
                exp: 0,
                stats: Object.assign({}, template.baseStats),
                appearance: Object.assign({}, template.appearance),
                skills: template.skills.slice(),
                quotes: template.quotes.slice(),
                isDeployed: false,
                acquiredTime: Date.now()
            };

            this.ownedStaff.push(staff);
            this._saveData();

            console.log('[StaffSystem] 添加员工:', staff.name);
            return staff;
        },

        /**
         * 移除员工
         */
        removeStaff: function(instanceId) {
            var index = this.ownedStaff.findIndex(function(s) {
                return s.instanceId === instanceId;
            });

            if (index >= 0) {
                // 如果在编队中，先移除
                for (var i = 0; i < this.squad.length; i++) {
                    if (this.squad[i] === instanceId) {
                        this.squad[i] = null;
                    }
                }
                
                this.ownedStaff.splice(index, 1);
                this._saveData();
                return true;
            }
            return false;
        },

        /**
         * 获取员工
         */
        getStaff: function(instanceId) {
            return this.ownedStaff.find(function(s) {
                return s.instanceId === instanceId;
            }) || null;
        },

        /**
         * 获取所有已拥有员工
         */
        getOwnedStaff: function() {
            return this.ownedStaff;
        },

        /**
         * 获取编队中的员工
         */
        getSquadMembers: function() {
            var self = this;
            return this.squad.map(function(id) {
                return id ? self.getStaff(id) : null;
            });
        },
        
        /**
         * 获取实际编队人数（非空槽位）
         */
        getActiveSquadCount: function() {
            return this.squad.filter(function(id) { return id !== null; }).length;
        },

        /**
         * 部署员工到编队槽位
         */
        deployToSquad: function(instanceId, slotIndex) {
            if (slotIndex < 0 || slotIndex >= this.maxSquadSize) return false;

            var staff = this.getStaff(instanceId);
            if (!staff) return false;

            // 如果员工已在其他槽位，先移除
            for (var i = 0; i < this.squad.length; i++) {
                if (this.squad[i] === instanceId) {
                    this.squad[i] = null;
                }
            }

            // 如果槽位已有人，标记为未部署
            if (this.squad[slotIndex]) {
                var oldStaff = this.getStaff(this.squad[slotIndex]);
                if (oldStaff) oldStaff.isDeployed = false;
            }

            // 部署新员工
            this.squad[slotIndex] = instanceId;
            staff.isDeployed = true;
            
            this._saveData();
            console.log('[StaffSystem] 部署员工:', staff.name, '到槽位', slotIndex);
            return true;
        },

        /**
         * 从编队移除员工
         */
        removeFromSquad: function(slotIndex) {
            if (slotIndex < 0 || slotIndex >= this.maxSquadSize) return false;

            var instanceId = this.squad[slotIndex];
            if (instanceId) {
                var staff = this.getStaff(instanceId);
                if (staff) staff.isDeployed = false;
            }

            this.squad[slotIndex] = null;
            this._saveData();
            return true;
        },
        
        /**
         * 将候补人才添加到编队（通过索引）
         * @param {number} employeeIndex - ownedStaff数组中的索引
         */
        addToSquad: function(employeeIndex) {
            if (employeeIndex < 0 || employeeIndex >= this.ownedStaff.length) return false;
            
            var employee = this.ownedStaff[employeeIndex];
            if (!employee) return false;
            
            // 检查是否已在编队
            if (employee.isDeployed) {
                console.log('[StaffSystem] 员工已在编队中');
                return false;
            }
            
            // 找到空位
            var emptySlot = -1;
            for (var i = 0; i < this.squad.length; i++) {
                if (!this.squad[i]) {
                    emptySlot = i;
                    break;
                }
            }
            
            if (emptySlot < 0) {
                console.log('[StaffSystem] 编队已满');
                return false;
            }
            
            // 部署
            this.squad[emptySlot] = employee.instanceId;
            employee.isDeployed = true;
            
            this._saveData();
            console.log('[StaffSystem] 员工上阵:', employee.name, '到槽位', emptySlot);
            return true;
        },

        /**
         * 检查员工是否已部署
         */
        isDeployed: function(instanceId) {
            return this.squad.indexOf(instanceId) >= 0;
        },

        /**
         * 获取已部署员工数量
         */
        getDeployedCount: function() {
            return this.squad.filter(function(id) { return id !== null; }).length;
        },

        /**
         * 计算员工战斗力
         */
        calculatePower: function(staff) {
            if (!staff) return 0;
            // 支持stats和baseStats两种格式
            var s = staff.stats || staff.baseStats || { hp: 50, attack: 10, defense: 10, speed: 100 };
            
            // 获取稀有度倍率
            var rarityMult = 1.0;
            if (staff.rarity) {
                if (typeof staff.rarity === 'string') {
                    // 稀有度是字符串，使用映射
                    var multMap = { N: 1.0, R: 1.2, SR: 1.5, SSR: 2.0, UR: 3.0 };
                    rarityMult = multMap[staff.rarity] || 1.0;
                } else if (staff.rarity.multiplier) {
                    rarityMult = staff.rarity.multiplier;
                } else if (staff.rarity.name) {
                    // 有name但没有multiplier，根据name计算
                    var multMap = { N: 1.0, R: 1.2, SR: 1.5, SSR: 2.0, UR: 3.0 };
                    rarityMult = multMap[staff.rarity.name] || 1.0;
                }
            }
            
            var level = staff.level || 1;
            var hp = s.hp || 50;
            var attack = s.attack || 10;
            var defense = s.defense || 10;
            var speed = s.speed || 100;
            return Math.floor((hp + attack * 3 + defense * 2 + speed) * rarityMult * level);
        },

        /**
         * 计算总战斗力
         */
        calculateTotalPower: function() {
            var self = this;
            var total = 0;
            this.squad.forEach(function(id) {
                if (id) {
                    var staff = self.getStaff(id);
                    if (staff) {
                        total += self.calculatePower(staff);
                    }
                }
            });
            return total;
        },

        /**
         * 重置数据（调试用）
         */
        reset: function() {
            this.ownedStaff = [];
            this.squad = [null, null, null];
            localStorage.removeItem('worksoul_staff');
            console.log('[StaffSystem] 数据已重置');
        }
    };

})();


