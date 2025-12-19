/**
 * =========================================================
 * 打工魂：阴间电梯 - 装备系统
 * =========================================================
 * 管理员工的装备穿戴
 */

(function() {
    'use strict';

    window.EquipmentSystem = {
        // 当前装备的员工ID
        currentStaffId: null,

        /**
         * 初始化
         */
        init: function() {
            this._loadEquipments();
            console.log('[EquipmentSystem] 装备系统初始化完成');
        },

        /**
         * 获取员工的装备
         */
        getEquipment: function(staffId) {
            var key = 'equip_' + staffId;
            try {
                var saved = localStorage.getItem(key);
                if (saved) {
                    return JSON.parse(saved);
                }
            } catch (e) {}
            
            return {
                head: null,
                weapon: null,
                body: null,
                accessory: null
            };
        },

        /**
         * 装备物品
         */
        equip: function(staffId, item) {
            if (!item || item.type !== 'equipment') return false;

            var equipment = this.getEquipment(staffId);
            var oldItem = equipment[item.slot];

            // 卸下旧装备（放回仓库）
            if (oldItem) {
                LootSystem.permanentInventory.push(oldItem);
            }

            // 穿上新装备
            equipment[item.slot] = item;

            // 从仓库移除
            var index = LootSystem.permanentInventory.findIndex(function(i) {
                return i.instanceId === item.instanceId;
            });
            if (index >= 0) {
                LootSystem.permanentInventory.splice(index, 1);
            }

            this._saveEquipment(staffId, equipment);
            LootSystem._saveInventory();

            console.log('[EquipmentSystem] 装备:', item.name, '到', item.slot);
            return true;
        },

        /**
         * 卸下装备
         */
        unequip: function(staffId, slot) {
            var equipment = this.getEquipment(staffId);
            var item = equipment[slot];

            if (item) {
                LootSystem.permanentInventory.push(item);
                equipment[slot] = null;
                this._saveEquipment(staffId, equipment);
                LootSystem._saveInventory();
                console.log('[EquipmentSystem] 卸下:', item.name);
                return item;
            }
            return null;
        },

        /**
         * 计算装备加成后的属性
         */
        calculateStats: function(staffId, baseStats) {
            var equipment = this.getEquipment(staffId);
            var stats = Object.assign({}, baseStats);

            // 累加所有装备属性
            for (var slot in equipment) {
                var item = equipment[slot];
                if (item && item.stats) {
                    for (var stat in item.stats) {
                        stats[stat] = (stats[stat] || 0) + item.stats[stat];
                    }
                }
            }

            return stats;
        },

        /**
         * 计算总战力
         */
        calculatePower: function(staffId, baseStats) {
            var stats = this.calculateStats(staffId, baseStats);
            return Math.floor(
                (stats.hp || 0) * 0.5 +
                (stats.attack || 0) * 2 +
                (stats.defense || 0) * 1.5 +
                (stats.speed || 0) * 1
            );
        },

        /**
         * 获取装备效果
         */
        getEffects: function(staffId) {
            var equipment = this.getEquipment(staffId);
            var effects = {};

            for (var slot in equipment) {
                var item = equipment[slot];
                if (item && item.effect) {
                    for (var key in item.effect) {
                        effects[key] = (effects[key] || 0) + item.effect[key];
                    }
                }
            }

            return effects;
        },

        /**
         * 保存装备
         */
        _saveEquipment: function(staffId, equipment) {
            try {
                localStorage.setItem('equip_' + staffId, JSON.stringify(equipment));
            } catch (e) {}
        },

        /**
         * 加载装备
         */
        _loadEquipments: function() {
            // 装备按员工ID分别存储，无需统一加载
        },

        /**
         * 重置（调试用）
         */
        reset: function() {
            // 清除所有装备数据
            for (var key in localStorage) {
                if (key.startsWith('equip_')) {
                    localStorage.removeItem(key);
                }
            }
        }
    };

})();


