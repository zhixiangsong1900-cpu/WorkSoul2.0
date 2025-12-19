/**
 * =========================================================
 * 打工魂：阴间电梯 - 可交互道具实体
 * =========================================================
 * 办公资产：工位、老板椅、保险柜、外卖柜等
 */

(function() {
    'use strict';

    // =========================================================
    // 道具类型定义
    // =========================================================
    var PropType = {
        DESK: {
            id: 'desk',
            name: '工位',
            icon: '🖥️',
            width: 50,
            height: 40,
            searchTime: 1.5,  // 搜刮时间（秒）
            lootTable: { N: 70, R: 25, SR: 5, SSR: 0, UR: 0 },
            lootCount: { min: 1, max: 2 },
            colors: { base: '#5a4a3a', top: '#8b7355' }
        },
        BOSS_CHAIR: {
            id: 'boss_chair',
            name: '老板椅',
            icon: '🪑',
            width: 35,
            height: 35,
            searchTime: 2.0,
            lootTable: { N: 30, R: 40, SR: 25, SSR: 5, UR: 0 },
            lootCount: { min: 1, max: 2 },
            lootSlot: 'body',  // 主要掉落身体装备
            colors: { base: '#2a2a2a', top: '#1a1a1a', accent: '#aa0000' }
        },
        SAFE: {
            id: 'safe',
            name: '保险柜',
            icon: '🔐',
            width: 40,
            height: 45,
            searchTime: 4.0,  // 需要更长时间
            lootTable: { N: 0, R: 20, SR: 40, SSR: 30, UR: 10 },
            lootCount: { min: 2, max: 3 },
            colors: { base: '#3a3a3a', top: '#4a4a4a', accent: '#00aa00' }
        },
        FOOD_LOCKER: {
            id: 'food_locker',
            name: '外卖柜',
            icon: '🍱',
            width: 45,
            height: 50,
            searchTime: 1.0,
            lootType: 'consumable',  // 只掉落消耗品
            lootCount: { min: 1, max: 3 },
            colors: { base: '#4a5a3a', top: '#5a6a4a', accent: '#ffaa00' }
        },
        FILE_CABINET: {
            id: 'file_cabinet',
            name: '文件柜',
            icon: '🗄️',
            width: 35,
            height: 55,
            searchTime: 2.5,
            lootTable: { N: 40, R: 35, SR: 20, SSR: 5, UR: 0 },
            lootCount: { min: 1, max: 2 },
            lootSlot: 'accessory',  // 主要掉落饰品
            colors: { base: '#4a4a5a', top: '#5a5a6a' }
        }
    };

    window.PropType = PropType;

    // =========================================================
    // 道具实体类
    // =========================================================
    window.PropEntity = function(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.width = type.width;
        this.height = type.height;
        
        this.isLooted = false;      // 是否已被搜刮
        this.isBeingLooted = false; // 正在被搜刮
        this.lootProgress = 0;      // 搜刮进度 (0-1)
        
        this.interactRadius = 100;  // 交互半径（增大以便于交互）
        this.animOffset = 0;        // 动画偏移
    };

    PropEntity.prototype = {
        /**
         * 更新
         */
        update: function(dt, player) {
            if (this.isLooted) return;

            // 检测玩家是否在交互范围内且静止
            var dx = player.x - this.x;
            var dy = player.y - this.y;
            var dist = Math.sqrt(dx * dx + dy * dy);
            
            var inRange = dist < this.interactRadius;
            var playerIdle = !player.isMoving;

            if (inRange && playerIdle) {
                this.isBeingLooted = true;
                this.lootProgress += dt / this.type.searchTime;
                
                if (this.lootProgress >= 1) {
                    this._completeLoot();
                }
            } else {
                this.isBeingLooted = false;
                // 缓慢衰减进度
                if (this.lootProgress > 0) {
                    this.lootProgress = Math.max(0, this.lootProgress - dt * 0.5);
                }
            }
        },

        /**
         * 完成搜刮
         */
        _completeLoot: function() {
            this.isLooted = true;
            this.isBeingLooted = false;
            this.lootProgress = 0;

            // 检查 LootSystem 是否存在
            if (!window.LootSystem) {
                console.error('[PropEntity] LootSystem 未初始化!');
                return;
            }

            // 生成战利品
            var lootCountConfig = this.type.lootCount || { min: 1, max: 2 };
            var lootCount = lootCountConfig.min + 
                Math.floor(Math.random() * (lootCountConfig.max - lootCountConfig.min + 1));

            var loot = [];
            for (var i = 0; i < lootCount; i++) {
                var item = null;
                
                try {
                    // 30% 概率掉落 BUFF 道具
                    var buffChance = Math.random();
                    if (buffChance < 0.3 && LootSystem.generateBuff) {
                        item = LootSystem.generateBuff();
                    } else if (this.type.lootType === 'consumable') {
                        // 外卖柜只掉落消耗品
                        item = LootSystem.generateConsumable();
                    } else {
                        // 根据掉落表生成装备
                        var rarity = this._rollRarity();
                        item = LootSystem.generateEquipment(rarity, this.type.lootSlot);
                    }
                } catch (e) {
                    console.error('[PropEntity] 生成装备失败:', e);
                }
                
                if (item) {
                    loot.push(item);
                    // BUFF 道具不进背包，直接应用效果
                    if (item.type === 'buff') {
                        LootSystem.applyBuff(item);
                    } else {
                        LootSystem.addToTemp(item);
                    }
                }
            }

            // 同时掉落金币
            var goldAmount = 20 + Math.floor(Math.random() * 50);
            if (window.Game) {
                Game.gold += goldAmount;
            }

            // 显示掉落物
            this._spawnLootEntities(loot, goldAmount);
            
            // 高价值物品触发尸潮（保险箱和老板椅）
            if (this.type === PropType.SAFE || this.type === PropType.BOSS_CHAIR) {
                if (window.EnemyManager && EnemyManager.triggerHorde) {
                    EnemyManager.triggerHorde(10);
                    console.log('[PropEntity] 高价值物品！触发尸潮警报！');
                }
            }

            console.log('[PropEntity] 搜刮完成:', this.type.name, '获得', loot.length, '件物品, 金币', goldAmount);
        },

        /**
         * 根据掉落表随机稀有度
         */
        _rollRarity: function() {
            var table = this.type.lootTable || { N: 70, R: 25, SR: 5 };
            var roll = Math.random() * 100;
            var cumulative = 0;

            for (var rarity in table) {
                cumulative += table[rarity];
                if (roll < cumulative) {
                    return rarity;
                }
            }
            return 'N';
        },

        /**
         * 生成掉落物实体
         */
        _spawnLootEntities: function(loot, goldAmount) {
            var self = this;
            
            // 金币
            if (window.Game && Game.lootEntities) {
                for (var i = 0; i < Math.min(goldAmount / 10, 5); i++) {
                    var angle = Math.random() * Math.PI * 2;
                    var dist = 20 + Math.random() * 30;
                    Game.lootEntities.push({
                        x: self.x + Math.cos(angle) * dist,
                        y: self.y + Math.sin(angle) * dist,
                        type: 'gold',
                        value: Math.ceil(goldAmount / 5),
                        vx: Math.cos(angle) * 100,
                        vy: Math.sin(angle) * 100 - 50,
                        life: 0
                    });
                }
            }

            // 装备掉落物
            loot.forEach(function(item, index) {
                var angle = (index / loot.length) * Math.PI * 2;
                var dist = 30 + Math.random() * 20;
                
                if (window.Game && Game.equipDrops) {
                    Game.equipDrops.push({
                        x: self.x + Math.cos(angle) * dist,
                        y: self.y + Math.sin(angle) * dist,
                        item: item,
                        life: 0,
                        collected: false
                    });
                }
            });
        },

        /**
         * 渲染
         */
        render: function(ctx, yOffset) {
            var drawY = this.y + (yOffset || 0);
            var alpha = this.isLooted ? 0.3 : 1.0;

            ctx.globalAlpha = alpha;

            // 绘制阴影
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(this.x, drawY + this.height/2 + 5, this.width * 0.7, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // 绘制道具主体（3D效果）
            var colors = this.type.colors;
            
            // 前面（主体）
            ctx.fillStyle = colors.base;
            ctx.fillRect(
                this.x - this.width/2, 
                drawY - this.height/2 + 10, 
                this.width, 
                this.height - 10
            );
            
            // 顶部（亮面）
            ctx.fillStyle = colors.top;
            ctx.fillRect(
                this.x - this.width/2, 
                drawY - this.height/2, 
                this.width, 
                15
            );
            
            // 边框
            ctx.strokeStyle = this.isLooted ? '#333' : '#555';
            ctx.lineWidth = 2;
            ctx.strokeRect(
                this.x - this.width/2, 
                drawY - this.height/2, 
                this.width, 
                this.height
            );

            // 强调色指示灯（如果有）
            if (colors.accent && !this.isLooted) {
                ctx.fillStyle = colors.accent;
                ctx.shadowColor = colors.accent;
                ctx.shadowBlur = 8;
                ctx.beginPath();
                ctx.arc(this.x, drawY - this.height/2 + 25, 5, 0, Math.PI * 2);
                ctx.fill();
                ctx.shadowBlur = 0;
            }

            // 道具图标（更大更明显）
            ctx.font = '24px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillStyle = '#fff';
            ctx.fillText(this.type.icon, this.x, drawY);

            // 搜刮进度条
            if (this.isBeingLooted && !this.isLooted) {
                this._renderProgressBar(ctx, drawY);
            }

            // 交互提示（未搜刮时始终显示）
            if (!this.isLooted) {
                this._renderInteractHint(ctx, drawY);
            }

            ctx.globalAlpha = 1;
        },

        /**
         * 渲染进度条
         */
        _renderProgressBar: function(ctx, drawY) {
            var barWidth = 60;
            var barHeight = 10;
            var barX = this.x - barWidth/2;
            var barY = drawY - this.height/2 - 30;

            // 发光效果
            ctx.shadowColor = '#00ff00';
            ctx.shadowBlur = 10;

            // 背景
            ctx.fillStyle = 'rgba(0,0,0,0.9)';
            ctx.fillRect(barX - 3, barY - 3, barWidth + 6, barHeight + 6);

            // 进度
            var gradient = ctx.createLinearGradient(barX, barY, barX + barWidth, barY);
            gradient.addColorStop(0, '#00ff00');
            gradient.addColorStop(1, '#00ff88');
            ctx.fillStyle = gradient;
            ctx.fillRect(barX, barY, barWidth * this.lootProgress, barHeight);

            // 边框
            ctx.strokeStyle = '#00ff00';
            ctx.lineWidth = 2;
            ctx.strokeRect(barX, barY, barWidth, barHeight);

            // 文字
            ctx.fillStyle = '#00ff00';
            ctx.font = 'bold 12px Courier New';
            ctx.textAlign = 'center';
            ctx.fillText('审计中... ' + Math.floor(this.lootProgress * 100) + '%', this.x, barY - 8);
            
            ctx.shadowBlur = 0;
        },

        /**
         * 渲染交互提示
         */
        _renderInteractHint: function(ctx, drawY) {
            // 呼吸效果
            var pulse = Math.sin(Date.now() * 0.004) * 0.3 + 0.7;
            
            // 道具名称
            ctx.globalAlpha = 0.9;
            ctx.fillStyle = '#ffff00';
            ctx.font = 'bold 11px Courier New';
            ctx.textAlign = 'center';
            ctx.fillText(this.type.name, this.x, drawY - this.height/2 - 25);
            
            // 交互提示
            ctx.globalAlpha = pulse * 0.8;
            ctx.fillStyle = '#00ff00';
            ctx.font = '10px Courier New';
            ctx.fillText('[靠近停下搜刮]', this.x, drawY - this.height/2 - 12);
            
            ctx.globalAlpha = 1;
        },

        /**
         * 获取Y排序值
         */
        getSortY: function() {
            return this.y + this.height/2;
        }
    };

    // =========================================================
    // 道具管理器
    // =========================================================
    window.PropManager = {
        props: [],

        /**
         * 生成场景道具
         */
        generate: function(floorWidth, floorHeight, wallThickness, offsetX, offsetY) {
            this.props = [];
            
            // 默认值
            wallThickness = wallThickness || 20;
            offsetX = offsetX || 0;
            offsetY = offsetY || 0;
            
            var propTypes = [
                { type: PropType.DESK, weight: 40 },
                { type: PropType.BOSS_CHAIR, weight: 20 },
                { type: PropType.SAFE, weight: 10 },
                { type: PropType.FOOD_LOCKER, weight: 15 },
                { type: PropType.FILE_CABINET, weight: 15 }
            ];

            // 根据楼层大小决定道具数量
            var propCount = 8 + Math.floor(Math.random() * 4);
            var margin = wallThickness + 60;
            
            // 程序化关卡模式：在房间内生成道具
            if (window.Game && Game.useProceduralLevel && window.LevelGenerator && window.GridSystem) {
                this._generateInRooms(propTypes, propCount);
                return;
            }

            // 传统模式：随机生成
            for (var i = 0; i < propCount; i++) {
                var type = this._weightedRandom(propTypes);
                var x = offsetX + margin + Math.random() * (floorWidth - margin * 2);
                var y = offsetY + margin + Math.random() * (floorHeight - margin * 2 - 300);

                var overlap = this._checkOverlap(x, y, offsetX + floorWidth / 2, offsetY + floorHeight / 2);

                if (!overlap) {
                    this.props.push(new PropEntity(x, y, type));
                    console.log('[PropManager] 道具生成:', type.name, '位置:', Math.floor(x), Math.floor(y));
                }
            }

            console.log('[PropManager] 生成', this.props.length, '个道具');
        },
        
        /**
         * 在程序化生成的房间内放置道具
         */
        _generateInRooms: function(propTypes, targetCount) {
            var rooms = LevelGenerator.rooms || [];
            var placed = 0;
            var attempts = 0;
            var maxAttempts = targetCount * 10;
            
            while (placed < targetCount && attempts < maxAttempts) {
                attempts++;
                
                // 随机选择一个房间（跳过出生点）
                var room = rooms[Math.floor(Math.random() * rooms.length)];
                if (!room || room.type === 'spawn') continue;
                
                // 在房间内随机位置
                var cellSize = GridSystem.CELL_SIZE;
                var padding = cellSize;
                var x = GridSystem.offsetX + (room.x + 1) * cellSize + padding + 
                        Math.random() * ((room.w - 2) * cellSize - padding * 2);
                var y = GridSystem.offsetY + (room.y + 1) * cellSize + padding + 
                        Math.random() * ((room.h - 2) * cellSize - padding * 2);
                
                // 检查是否是可行走区域（检查多个点确保道具完全在可行走区域内）
                var gridPos = GridSystem.worldToGrid(x, y);
                if (!GridSystem.isWalkable(gridPos.x, gridPos.y)) continue;
                
                // 额外检查道具四角是否在可行走区域
                var halfSize = 30; // 道具半尺寸
                var corners = [
                    GridSystem.worldToGrid(x - halfSize, y - halfSize),
                    GridSystem.worldToGrid(x + halfSize, y - halfSize),
                    GridSystem.worldToGrid(x - halfSize, y + halfSize),
                    GridSystem.worldToGrid(x + halfSize, y + halfSize)
                ];
                var allWalkable = true;
                for (var c = 0; c < corners.length; c++) {
                    if (!GridSystem.isWalkable(corners[c].x, corners[c].y)) {
                        allWalkable = false;
                        break;
                    }
                }
                if (!allWalkable) continue;
                
                // 检查重叠
                var spawnPoint = LevelGenerator.getSpawnPoint();
                var spawnX = spawnPoint ? spawnPoint.x : x;
                var spawnY = spawnPoint ? spawnPoint.y : y;
                if (this._checkOverlap(x, y, spawnX, spawnY)) continue;
                
                // 根据房间类型选择道具
                var type;
                if (room.type === 'meeting') {
                    // 会议室：高价值道具更多
                    type = Math.random() < 0.4 ? PropType.SAFE : 
                           Math.random() < 0.6 ? PropType.BOSS_CHAIR : 
                           this._weightedRandom(propTypes);
                } else if (room.type === 'break_room') {
                    // 茶水间：食物柜更多
                    type = Math.random() < 0.7 ? PropType.FOOD_LOCKER : PropType.DESK;
                } else {
                    type = this._weightedRandom(propTypes);
                }
                
                this.props.push(new PropEntity(x, y, type));
                placed++;
            }
            
            console.log('[PropManager] 程序化生成', this.props.length, '个道具');
        },
        
        /**
         * 检查位置重叠
         */
        _checkOverlap: function(x, y, spawnX, spawnY) {
            // 检查与其他道具的重叠
            for (var j = 0; j < this.props.length; j++) {
                var other = this.props[j];
                var dx = x - other.x;
                var dy = y - other.y;
                if (Math.sqrt(dx*dx + dy*dy) < 80) {
                    return true;
                }
            }
            
            // 避免在玩家出生区域生成
            var distToSpawn = Math.sqrt(Math.pow(x - spawnX, 2) + Math.pow(y - spawnY, 2));
            if (distToSpawn < 120) {
                return true;
            }
            
            return false;
        },

        /**
         * 权重随机
         */
        _weightedRandom: function(items) {
            var total = items.reduce(function(sum, item) { return sum + item.weight; }, 0);
            var roll = Math.random() * total;
            var cumulative = 0;

            for (var i = 0; i < items.length; i++) {
                cumulative += items[i].weight;
                if (roll < cumulative) {
                    return items[i].type;
                }
            }
            return items[0].type;
        },

        /**
         * 更新所有道具
         */
        update: function(dt, player) {
            this.props.forEach(function(prop) {
                prop.update(dt, player);
            });
        },

        /**
         * 获取渲染列表
         */
        getRenderables: function() {
            return this.props.map(function(prop) {
                return {
                    type: 'prop',
                    entity: prop,
                    y: prop.getSortY()
                };
            });
        },

        /**
         * 清空
         */
        clear: function() {
            this.props = [];
        }
    };

})();


