/**
 * =========================================================
 * 打工魂：阴间电梯 - 战利品系统
 * =========================================================
 * 五阶稀有度：N/R/SR/SSR/UR
 * 装备槽位：头部/手部/身体/饰品
 */

(function() {
    'use strict';

    // =========================================================
    // 稀有度定义
    // =========================================================
    window.LootRarity = {
        N: { 
            id: 'N', 
            name: '普通', 
            color: '#aaaaaa', 
            glowColor: 'rgba(170,170,170,0.3)',
            dropRate: 60,
            multiplier: 1.0,
            beamHeight: 0
        },
        R: { 
            id: 'R', 
            name: '稀有', 
            color: '#55aaff', 
            glowColor: 'rgba(85,170,255,0.5)',
            dropRate: 25,
            multiplier: 1.3,
            beamHeight: 40
        },
        SR: { 
            id: 'SR', 
            name: '史诗', 
            color: '#aa55ff', 
            glowColor: 'rgba(170,85,255,0.6)',
            dropRate: 10,
            multiplier: 1.8,
            beamHeight: 60
        },
        SSR: { 
            id: 'SSR', 
            name: '传说', 
            color: '#ffaa00', 
            glowColor: 'rgba(255,170,0,0.7)',
            dropRate: 4,
            multiplier: 2.5,
            beamHeight: 80
        },
        UR: { 
            id: 'UR', 
            name: '神话', 
            color: '#ff4444', 
            glowColor: 'rgba(255,68,68,0.8)',
            dropRate: 1,
            multiplier: 4.0,
            beamHeight: 100
        }
    };

    // =========================================================
    // 装备槽位
    // =========================================================
    window.EquipSlot = {
        HEAD: 'head',       // 头部
        WEAPON: 'weapon',   // 手部/武器
        BODY: 'body',       // 身体
        ACCESSORY: 'accessory'  // 饰品
    };

    // =========================================================
    // 装备模板库
    // =========================================================
    var EQUIPMENT_TEMPLATES = {
        // === 头部装备 (主加HP) ===
        head_wig_n: { id: 'head_wig_n', name: '地中海遮盖片', slot: 'head', rarity: 'N', icon: '🧢', baseStats: { hp: 10 }, desc: '聊胜于无的尊严' },
        head_cap_r: { id: 'head_cap_r', name: '程序员鸭舌帽', slot: 'head', rarity: 'R', icon: '🧢', baseStats: { hp: 25 }, desc: '遮挡发际线' },
        head_vr_sr: { id: 'head_vr_sr', name: 'VR摸鱼眼镜', slot: 'head', rarity: 'SR', icon: '🥽', baseStats: { hp: 50, speed: 5 }, desc: '看起来在开会' },
        head_crown_ssr: { id: 'head_crown_ssr', name: '黄金假发', slot: 'head', rarity: 'SSR', icon: '👑', baseStats: { hp: 100, attack: 10 }, desc: '散发王者气息' },
        head_halo_ur: { id: 'head_halo_ur', name: '资本光环', slot: 'head', rarity: 'UR', icon: '😇', baseStats: { hp: 200, attack: 20, defense: 20 }, desc: '让所有人膜拜' },

        // === 手部装备 (主加Attack) ===
        weapon_stapler_n: { id: 'weapon_stapler_n', name: '订书机', slot: 'weapon', rarity: 'N', icon: '📎', baseStats: { attack: 8 }, desc: '基础办公武器' },
        weapon_keyboard_r: { id: 'weapon_keyboard_r', name: '机械键盘', slot: 'weapon', rarity: 'R', icon: '⌨️', baseStats: { attack: 20 }, desc: '青轴，很吵' },
        weapon_golf_sr: { id: 'weapon_golf_sr', name: '高尔夫球杆', slot: 'weapon', rarity: 'SR', icon: '🏌️', baseStats: { attack: 45 }, desc: '经理标配' },
        weapon_bell_ssr: { id: 'weapon_bell_ssr', name: '上市敲钟锤', slot: 'weapon', rarity: 'SSR', icon: '🔔', baseStats: { attack: 80, critRate: 10 }, desc: '敲一下财富自由' },
        weapon_book_ur: { id: 'weapon_book_ur', name: '资本论(未删减)', slot: 'weapon', rarity: 'UR', icon: '📕', baseStats: { attack: 150, critRate: 20 }, desc: '真理的重量' },

        // === 身体装备 (主加Defense) ===
        body_shirt_n: { id: 'body_shirt_n', name: '格子衬衫', slot: 'body', rarity: 'N', icon: '👔', baseStats: { defense: 8 }, desc: '程序员制服' },
        body_suit_r: { id: 'body_suit_r', name: '淘宝西装', slot: 'body', rarity: 'R', icon: '🧥', baseStats: { defense: 20 }, desc: '假装很专业' },
        body_vest_sr: { id: 'body_vest_sr', name: '防弹背心', slot: 'body', rarity: 'SR', icon: '🦺', baseStats: { defense: 45, hp: 20 }, desc: '防止职场暴力' },
        body_armor_ssr: { id: 'body_armor_ssr', name: '黄金甲', slot: 'body', rarity: 'SSR', icon: '🛡️', baseStats: { defense: 80, hp: 50 }, desc: '闪瞎同事狗眼' },
        body_suit_ur: { id: 'body_suit_ur', name: '量子西装', slot: 'body', rarity: 'UR', icon: '🎭', baseStats: { defense: 150, hp: 100, speed: 10 }, desc: '同时在多个会议' },

        // === 饰品 (特殊效果) ===
        acc_cup_n: { id: 'acc_cup_n', name: '保温杯', slot: 'accessory', rarity: 'N', icon: '🍵', baseStats: { hp: 5 }, effect: { hpRegen: 1 }, desc: '枸杞泡水' },
        acc_headphone_r: { id: 'acc_headphone_r', name: '降噪耳机', slot: 'accessory', rarity: 'R', icon: '🎧', baseStats: { defense: 10 }, effect: { focusBonus: 10 }, desc: '屏蔽老板' },
        acc_stamp_sr: { id: 'acc_stamp_sr', name: '部门公章', slot: 'accessory', rarity: 'SR', icon: '🔏', baseStats: { attack: 15 }, effect: { goldBonus: 20 }, desc: '权力的象征' },
        acc_coffee_ssr: { id: 'acc_coffee_ssr', name: '量子咖啡机', slot: 'accessory', rarity: 'SSR', icon: '☕', baseStats: { attack: 20, speed: 10 }, effect: { attackSpeed: 20 }, desc: '无限续杯' },
        acc_card_ur: { id: 'acc_card_ur', name: '无限黑卡', slot: 'accessory', rarity: 'UR', icon: '💳', baseStats: { attack: 30, defense: 30 }, effect: { goldBonus: 100, magnetRange: 50 }, desc: '随便刷' }
    };

    // =========================================================
    // 消耗品模板（回复类）
    // =========================================================
    var CONSUMABLE_TEMPLATES = {
        food_coffee: { id: 'food_coffee', name: '速溶咖啡', icon: '☕', rarity: 'N', effect: { heal: 20 }, desc: '回复20HP' },
        food_redbull: { id: 'food_redbull', name: '功能饮料', icon: '🥤', rarity: 'R', effect: { heal: 50 }, desc: '回复50HP' },
        food_takeout: { id: 'food_takeout', name: '加班外卖', icon: '🍱', rarity: 'R', effect: { heal: 80 }, desc: '回复80HP' },
        food_hotpot: { id: 'food_hotpot', name: '团建火锅', icon: '🍲', rarity: 'SR', effect: { heal: 150, buff: 'attack' }, desc: '回复150HP+攻击提升' }
    };
    
    // =========================================================
    // 局内增益道具模板（BUFF类 - 拾取即生效）
    // =========================================================
    var BUFF_TEMPLATES = {
        // === 生命类 ===
        buff_bandage: { id: 'buff_bandage', name: '创可贴', icon: '🩹', rarity: 'N', 
            effect: { type: 'heal', value: 15 }, desc: '立即恢复15HP' },
        buff_medikit: { id: 'buff_medikit', name: '急救包', icon: '🏥', rarity: 'R', 
            effect: { type: 'heal', value: 40 }, desc: '立即恢复40HP' },
        buff_vitamin: { id: 'buff_vitamin', name: '维生素片', icon: '💊', rarity: 'R', 
            effect: { type: 'maxHp', value: 20, duration: 60 }, desc: '60秒内最大生命+20' },
        
        // === 护盾类 ===
        buff_helmet: { id: 'buff_helmet', name: '安全帽', icon: '⛑️', rarity: 'N', 
            effect: { type: 'shield', value: 20 }, desc: '获得20点护盾' },
        buff_vest: { id: 'buff_vest', name: '防刺背心', icon: '🦺', rarity: 'R', 
            effect: { type: 'shield', value: 50 }, desc: '获得50点护盾' },
        buff_barrier: { id: 'buff_barrier', name: '量子护盾', icon: '🛡️', rarity: 'SR', 
            effect: { type: 'shield', value: 100 }, desc: '获得100点护盾' },
        
        // === 速度类 ===
        buff_sneakers: { id: 'buff_sneakers', name: '跑鞋', icon: '👟', rarity: 'N', 
            effect: { type: 'speed', value: 50, duration: 15 }, desc: '15秒内移速+50' },
        buff_skate: { id: 'buff_skate', name: '滑板', icon: '🛹', rarity: 'R', 
            effect: { type: 'speed', value: 100, duration: 20 }, desc: '20秒内移速+100' },
        buff_rocket: { id: 'buff_rocket', name: '火箭靴', icon: '🚀', rarity: 'SR', 
            effect: { type: 'speed', value: 150, duration: 30 }, desc: '30秒内移速+150' },
        
        // === 攻击类 ===
        buff_rage: { id: 'buff_rage', name: '愤怒药水', icon: '😡', rarity: 'R', 
            effect: { type: 'attack', value: 15, duration: 20 }, desc: '20秒内攻击+15' },
        buff_berserk: { id: 'buff_berserk', name: '狂暴药剂', icon: '💢', rarity: 'SR', 
            effect: { type: 'attack', value: 30, duration: 30 }, desc: '30秒内攻击+30' },
        
        // === 特殊类 ===
        buff_magnet: { id: 'buff_magnet', name: '磁铁', icon: '🧲', rarity: 'R', 
            effect: { type: 'magnet', value: 100, duration: 15 }, desc: '15秒内吸金范围+100' },
        buff_invisible: { id: 'buff_invisible', name: '隐身斗篷', icon: '👻', rarity: 'SR', 
            effect: { type: 'invincible', duration: 5 }, desc: '5秒无敌' },
        buff_bomb: { id: 'buff_bomb', name: '闪光弹', icon: '💥', rarity: 'R', 
            effect: { type: 'stun', radius: 200, duration: 3 }, desc: '眩晕周围敌人3秒' }
    };

    // =========================================================
    // 战利品系统
    // =========================================================
    window.LootSystem = {
        // 临时背包（本局收集的装备）
        tempInventory: [],
        
        // 永久仓库
        permanentInventory: [],

        /**
         * 初始化
         */
        init: function() {
            this._loadInventory();
            console.log('[LootSystem] 战利品系统初始化完成');
        },

        /**
         * 根据稀有度随机生成装备
         */
        generateEquipment: function(forcedRarity, slotType) {
            var rarity = forcedRarity || this._rollRarity();
            var templates = [];

            // 筛选符合条件的模板
            for (var key in EQUIPMENT_TEMPLATES) {
                var tmpl = EQUIPMENT_TEMPLATES[key];
                if (tmpl.rarity === rarity) {
                    if (!slotType || tmpl.slot === slotType) {
                        templates.push(tmpl);
                    }
                }
            }

            if (templates.length === 0) {
                // 降级到N级
                for (var k in EQUIPMENT_TEMPLATES) {
                    if (EQUIPMENT_TEMPLATES[k].rarity === 'N') {
                        templates.push(EQUIPMENT_TEMPLATES[k]);
                    }
                }
            }

            var template = templates[Math.floor(Math.random() * templates.length)];
            return this._createEquipmentInstance(template);
        },

        /**
         * 生成消耗品
         */
        generateConsumable: function() {
            var keys = Object.keys(CONSUMABLE_TEMPLATES);
            var template = CONSUMABLE_TEMPLATES[keys[Math.floor(Math.random() * keys.length)]];
            
            return {
                instanceId: 'cons_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                templateId: template.id,
                type: 'consumable',
                name: template.name,
                icon: template.icon,
                rarity: template.rarity,
                effect: template.effect,
                desc: template.desc
            };
        },
        
        /**
         * 生成局内增益道具（拾取即生效）
         */
        generateBuff: function(forcedRarity) {
            var rarity = forcedRarity || this._rollBuffRarity();
            var templates = [];
            
            for (var key in BUFF_TEMPLATES) {
                if (BUFF_TEMPLATES[key].rarity === rarity) {
                    templates.push(BUFF_TEMPLATES[key]);
                }
            }
            
            if (templates.length === 0) {
                // 默认N级
                for (var k in BUFF_TEMPLATES) {
                    if (BUFF_TEMPLATES[k].rarity === 'N') {
                        templates.push(BUFF_TEMPLATES[k]);
                    }
                }
            }
            
            var template = templates[Math.floor(Math.random() * templates.length)];
            
            return {
                instanceId: 'buff_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                templateId: template.id,
                type: 'buff',
                name: template.name,
                icon: template.icon,
                rarity: template.rarity,
                effect: template.effect,
                desc: template.desc
            };
        },
        
        /**
         * 增益道具稀有度随机
         */
        _rollBuffRarity: function() {
            var roll = Math.random() * 100;
            if (roll < 50) return 'N';
            if (roll < 85) return 'R';
            return 'SR';
        },
        
        /**
         * 应用增益效果到玩家
         */
        applyBuff: function(buff) {
            if (!buff || !buff.effect || !window.Player) return;
            
            var effect = buff.effect;
            var applied = false;
            
            switch (effect.type) {
                case 'heal':
                    Player.hp = Math.min(Player.maxHp, Player.hp + effect.value);
                    this._showBuffPopup('❤️ +' + effect.value + ' HP', '#ff6b6b');
                    applied = true;
                    break;
                    
                case 'shield':
                    Player.shield = (Player.shield || 0) + effect.value;
                    this._showBuffPopup('🛡️ +' + effect.value + ' 护盾', '#74b9ff');
                    applied = true;
                    break;
                    
                case 'speed':
                    this._addTimedBuff('speed', effect.value, effect.duration);
                    this._showBuffPopup('⚡ 移速+' + effect.value + ' (' + effect.duration + 's)', '#ffeaa7');
                    applied = true;
                    break;
                    
                case 'attack':
                    this._addTimedBuff('attack', effect.value, effect.duration);
                    this._showBuffPopup('⚔️ 攻击+' + effect.value + ' (' + effect.duration + 's)', '#fd79a8');
                    applied = true;
                    break;
                    
                case 'maxHp':
                    this._addTimedBuff('maxHp', effect.value, effect.duration);
                    Player.maxHp += effect.value;
                    this._showBuffPopup('💪 生命+' + effect.value + ' (' + effect.duration + 's)', '#ff6b6b');
                    applied = true;
                    break;
                    
                case 'magnet':
                    this._addTimedBuff('magnet', effect.value, effect.duration);
                    this._showBuffPopup('🧲 吸金范围+' + effect.value, '#fdcb6e');
                    applied = true;
                    break;
                    
                case 'invincible':
                    Player.invincibleTime = effect.duration;
                    this._showBuffPopup('👻 无敌 ' + effect.duration + 's', '#a29bfe');
                    applied = true;
                    break;
                    
                case 'stun':
                    this._stunNearbyEnemies(effect.radius, effect.duration);
                    this._showBuffPopup('💥 眩晕敌人!', '#ff7675');
                    applied = true;
                    break;
            }
            
            return applied;
        },
        
        // 当前活跃的buff
        activeBuffs: [],
        
        /**
         * 添加限时增益
         */
        _addTimedBuff: function(type, value, duration) {
            this.activeBuffs.push({
                type: type,
                value: value,
                remainingTime: duration,
                originalValue: value
            });
        },
        
        /**
         * 更新增益（每帧调用）
         */
        updateBuffs: function(dt) {
            if (!window.Player) return;
            
            for (var i = this.activeBuffs.length - 1; i >= 0; i--) {
                var buff = this.activeBuffs[i];
                buff.remainingTime -= dt;
                
                if (buff.remainingTime <= 0) {
                    // 移除buff效果
                    switch (buff.type) {
                        case 'speed':
                            // 速度会在下一帧自动恢复
                            break;
                        case 'maxHp':
                            Player.maxHp -= buff.value;
                            if (Player.hp > Player.maxHp) Player.hp = Player.maxHp;
                            break;
                    }
                    this.activeBuffs.splice(i, 1);
                }
            }
            
            // 更新 BUFF HUD
            this._updateBuffHUD();
        },
        
        /**
         * 更新 BUFF 显示
         */
        _updateBuffHUD: function() {
            var container = document.getElementById('active-buffs');
            if (!container) return;
            
            if (this.activeBuffs.length === 0) {
                container.innerHTML = '';
                return;
            }
            
            var html = [];
            var iconMap = {
                speed: '⚡',
                attack: '⚔️',
                maxHp: '💪',
                magnet: '🧲'
            };
            
            for (var i = 0; i < this.activeBuffs.length; i++) {
                var b = this.activeBuffs[i];
                var icon = iconMap[b.type] || '✨';
                var time = Math.ceil(b.remainingTime);
                
                html.push('<div class="buff-item ' + b.type + '">');
                html.push('  <span class="buff-icon">' + icon + '</span>');
                html.push('  <span class="buff-name">+' + b.value + '</span>');
                html.push('  <span class="buff-time">' + time + 's</span>');
                html.push('</div>');
            }
            
            container.innerHTML = html.join('');
        },
        
        /**
         * 获取当前buff加成
         */
        getBuffBonus: function(type) {
            var total = 0;
            for (var i = 0; i < this.activeBuffs.length; i++) {
                if (this.activeBuffs[i].type === type) {
                    total += this.activeBuffs[i].value;
                }
            }
            return total;
        },
        
        /**
         * 眩晕附近敌人
         */
        _stunNearbyEnemies: function(radius, duration) {
            if (!window.EnemyManager || !window.Player) return;
            
            for (var i = 0; i < EnemyManager.enemies.length; i++) {
                var e = EnemyManager.enemies[i];
                if (!e.alive) continue;
                
                var dx = e.x - Player.x;
                var dy = e.y - Player.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                
                if (dist < radius) {
                    e.stunTime = duration;
                    e.state = window.EnemyState ? EnemyState.STUNNED : 'stunned';
                }
            }
        },
        
        /**
         * 显示增益获取提示
         */
        _showBuffPopup: function(text, color) {
            var popup = document.createElement('div');
            popup.style.cssText = [
                'position: fixed',
                'top: 40%',
                'left: 50%',
                'transform: translate(-50%, -50%)',
                'padding: 10px 20px',
                'background: rgba(0,0,0,0.8)',
                'border: 2px solid ' + color,
                'border-radius: 8px',
                'color: ' + color,
                'font-size: 18px',
                'font-weight: bold',
                'font-family: Courier New',
                'z-index: 9999',
                'animation: buffPop 0.3s ease-out'
            ].join(';');
            popup.textContent = text;
            
            document.body.appendChild(popup);
            
            setTimeout(function() {
                popup.style.opacity = '0';
                popup.style.transition = 'opacity 0.3s';
                setTimeout(function() { popup.remove(); }, 300);
            }, 1000);
        },
        
        /**
         * 清空局内增益（新局开始）
         */
        clearBuffs: function() {
            this.activeBuffs = [];
        },

        /**
         * 创建装备实例
         */
        _createEquipmentInstance: function(template) {
            var rarityData = LootRarity[template.rarity];
            var stats = {};
            
            // 计算最终属性
            for (var stat in template.baseStats) {
                stats[stat] = Math.floor(template.baseStats[stat] * rarityData.multiplier);
            }

            return {
                instanceId: 'equip_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
                templateId: template.id,
                type: 'equipment',
                name: template.name,
                slot: template.slot,
                rarity: template.rarity,
                icon: template.icon,
                stats: stats,
                effect: template.effect || null,
                desc: template.desc
            };
        },

        /**
         * 随机稀有度
         */
        _rollRarity: function() {
            var roll = Math.random() * 100;
            var cumulative = 0;

            for (var key in LootRarity) {
                cumulative += LootRarity[key].dropRate;
                if (roll < cumulative) {
                    return key;
                }
            }
            return 'N';
        },

        /**
         * 添加到临时背包
         */
        addToTemp: function(item) {
            this.tempInventory.push(item);
            console.log('[LootSystem] 拾取:', item.name);

            // 更新临时背包UI
            this._updateTempInventoryUI();
            
            // 显示拾取提示
            this._showLootPopup(item);

            // 高稀有度提示
            if (item.rarity === 'SSR' || item.rarity === 'UR') {
                this._showLegendaryDrop(item);
            }
        },
        
        /**
         * 更新临时背包UI
         */
        _updateTempInventoryUI: function() {
            var container = document.getElementById('temp-inv-items');
            if (!container) return;
            
            container.innerHTML = '';
            
            if (this.tempInventory.length === 0) {
                container.innerHTML = '<div id="temp-inv-empty">空</div>';
                return;
            }
            
            // 显示最近的5个物品
            var recent = this.tempInventory.slice(-5).reverse();
            recent.forEach(function(item) {
                var div = document.createElement('div');
                div.className = 'temp-inv-item rarity-' + item.rarity;
                div.innerHTML = '<span class="item-icon">' + item.icon + '</span>' +
                               '<span class="item-name">' + item.name + '</span>';
                container.appendChild(div);
            });
            
            // 如果超过5个，显示数量提示
            if (this.tempInventory.length > 5) {
                var moreDiv = document.createElement('div');
                moreDiv.style.cssText = 'color:#666;font-size:9px;text-align:center;';
                moreDiv.textContent = '+' + (this.tempInventory.length - 5) + ' 更多';
                container.appendChild(moreDiv);
            }
        },
        
        /**
         * 显示拾取提示
         */
        _showLootPopup: function(item) {
            var popup = document.getElementById('loot-popup');
            if (!popup) return;
            
            // 设置内容
            document.getElementById('loot-popup-icon').textContent = item.icon;
            document.getElementById('loot-popup-name').textContent = item.name;
            
            // 设置稀有度样式
            popup.className = 'rarity-' + item.rarity;
            
            // 显示
            popup.classList.remove('hidden');
            
            // 自动隐藏
            clearTimeout(this._lootPopupTimer);
            this._lootPopupTimer = setTimeout(function() {
                popup.classList.add('hidden');
            }, 1500);
        },

        /**
         * 显示传说掉落提示
         */
        _showLegendaryDrop: function(item) {
            var rarity = LootRarity[item.rarity];
            
            // 创建全屏提示
            var notice = document.createElement('div');
            notice.className = 'legendary-drop-notice';
            notice.innerHTML = [
                '<div class="drop-icon" style="color:' + rarity.color + '">' + item.icon + '</div>',
                '<div class="drop-rarity" style="color:' + rarity.color + '">' + rarity.name + '物品掉落！</div>',
                '<div class="drop-name">' + item.name + '</div>'
            ].join('');

            document.getElementById('game-container').appendChild(notice);

            // 屏幕震动（UR级）
            if (item.rarity === 'UR') {
                this._screenShake();
            }

            setTimeout(function() {
                notice.remove();
            }, 3000);
        },

        /**
         * 屏幕震动
         */
        _screenShake: function() {
            var container = document.getElementById('game-container');
            container.classList.add('shake-effect');
            setTimeout(function() {
                container.classList.remove('shake-effect');
            }, 500);
        },

        /**
         * 成功撤离 - 将临时背包转入永久仓库
         */
        extractSuccess: function() {
            var self = this;
            this.tempInventory.forEach(function(item) {
                self.permanentInventory.push(item);
            });
            
            var count = this.tempInventory.length;
            this.tempInventory = [];
            this._saveInventory();
            this._updateTempInventoryUI();
            
            console.log('[LootSystem] 成功撤离，保存', count, '件物品');
            return count;
        },

        /**
         * 死亡 - 清空临时背包
         */
        deathPenalty: function() {
            var lost = this.tempInventory.length;
            this.tempInventory = [];
            this._updateTempInventoryUI();
            console.log('[LootSystem] 死亡，丢失', lost, '件物品');
            return lost;
        },
        
        /**
         * 清空临时背包（新局开始时调用）
         */
        clearTemp: function() {
            this.tempInventory = [];
            this._updateTempInventoryUI();
        },

        /**
         * 获取永久仓库中的装备
         */
        getEquipmentBySlot: function(slot) {
            return this.permanentInventory.filter(function(item) {
                return item.type === 'equipment' && item.slot === slot;
            });
        },

        /**
         * 保存仓库
         */
        _saveInventory: function() {
            try {
                localStorage.setItem('worksoul_inventory', JSON.stringify(this.permanentInventory));
            } catch (e) {}
        },
        
        /**
         * 保存永久仓库（别名，供外部调用）
         */
        _savePermanent: function() {
            this._saveInventory();
        },

        /**
         * 加载仓库
         */
        _loadInventory: function() {
            try {
                var saved = localStorage.getItem('worksoul_inventory');
                if (saved) {
                    this.permanentInventory = JSON.parse(saved);
                }
            } catch (e) {
                this.permanentInventory = [];
            }
        },

        /**
         * 重置（调试用）
         */
        reset: function() {
            this.tempInventory = [];
            this.permanentInventory = [];
            localStorage.removeItem('worksoul_inventory');
        }
    };

})();


