/**
 * =========================================================
 * 打工魂：阴间电梯 - 武器系统
 * =========================================================
 * 多种武器类型：远程/近战/散射/激光
 */

(function() {
    'use strict';

    // 武器类型
    window.WeaponType = {
        RANGED: 'ranged',       // 远程单发
        SHOTGUN: 'shotgun',     // 散射
        MELEE: 'melee',         // 近战
        LASER: 'laser',         // 激光
        EXPLOSIVE: 'explosive'  // 爆炸
    };

    // 武器模板库
    var WEAPON_TEMPLATES = {
        // === 远程类（默认） ===
        pencil: {
            id: 'pencil',
            name: '2B铅笔',
            type: WeaponType.RANGED,
            icon: '✏️',
            rarity: 'N',
            damage: 20,
            fireRate: 0.2,       // 射击间隔(秒)
            bulletSpeed: 800,
            bulletSize: 4,
            bulletColor: '#ffeb3b',
            range: 500,
            desc: '基础办公武器，稳定输出'
        },
        stapler: {
            id: 'stapler',
            name: '订书机',
            type: WeaponType.RANGED,
            icon: '📎',
            rarity: 'N',
            damage: 25,
            fireRate: 0.25,
            bulletSpeed: 700,
            bulletSize: 5,
            bulletColor: '#95a5a6',
            range: 450,
            desc: '一订解千愁'
        },
        keyboard: {
            id: 'keyboard',
            name: '机械键盘',
            type: WeaponType.SHOTGUN,
            icon: '⌨️',
            rarity: 'R',
            damage: 15,
            fireRate: 0.5,
            bulletSpeed: 600,
            bulletSize: 4,
            bulletColor: '#00ff00',
            bulletCount: 5,      // 散射数量
            spreadAngle: 30,     // 散射角度
            range: 300,
            desc: '青轴，噼里啪啦，敌人懵逼'
        },
        tie: {
            id: 'tie',
            name: '领带鞭',
            type: WeaponType.MELEE,
            icon: '👔',
            rarity: 'R',
            damage: 40,
            fireRate: 0.4,
            attackRange: 120,    // 近战范围
            attackAngle: 90,     // 攻击角度
            bulletColor: '#e74c3c',
            desc: '抽打同事的正确方式'
        },
        mouse: {
            id: 'mouse',
            name: '无线鼠标',
            type: WeaponType.RANGED,
            icon: '🖱️',
            rarity: 'R',
            damage: 30,
            fireRate: 0.15,
            bulletSpeed: 900,
            bulletSize: 6,
            bulletColor: '#3498db',
            range: 550,
            desc: '高DPI精准打击'
        },
        monitor: {
            id: 'monitor',
            name: '显示器',
            type: WeaponType.EXPLOSIVE,
            icon: '🖥️',
            rarity: 'SR',
            damage: 60,
            fireRate: 1.0,
            bulletSpeed: 400,
            bulletSize: 15,
            bulletColor: '#9b59b6',
            explosionRadius: 100,
            range: 400,
            desc: '砸过去！范围伤害'
        },
        laser_pointer: {
            id: 'laser_pointer',
            name: '激光笔',
            type: WeaponType.LASER,
            icon: '🔦',
            rarity: 'SR',
            damage: 8,           // 每帧伤害
            fireRate: 0,         // 持续射击
            laserWidth: 6,
            laserColor: '#ff0000',
            range: 600,
            desc: '持续照射，穿透敌人'
        },
        coffee_cannon: {
            id: 'coffee_cannon',
            name: '咖啡炮',
            type: WeaponType.SHOTGUN,
            icon: '☕',
            rarity: 'SR',
            damage: 25,
            fireRate: 0.6,
            bulletSpeed: 500,
            bulletSize: 8,
            bulletColor: '#6f4e37',
            bulletCount: 7,
            spreadAngle: 45,
            range: 250,
            desc: '滚烫咖啡，灼烧敌人'
        },
        briefcase: {
            id: 'briefcase',
            name: '公文包重锤',
            type: WeaponType.MELEE,
            icon: '💼',
            rarity: 'SSR',
            damage: 80,
            fireRate: 0.8,
            attackRange: 150,
            attackAngle: 120,
            bulletColor: '#f39c12',
            knockback: 100,      // 击退距离
            desc: '装满文件的重击'
        },
        projector: {
            id: 'projector',
            name: 'PPT投影仪',
            type: WeaponType.LASER,
            icon: '📽️',
            rarity: 'SSR',
            damage: 15,
            fireRate: 0,
            laserWidth: 20,
            laserColor: '#00ffff',
            range: 800,
            piercing: true,      // 穿透
            desc: '播放PPT洗脑敌人'
        },
        golden_keyboard: {
            id: 'golden_keyboard',
            name: '黄金机械键盘',
            type: WeaponType.SHOTGUN,
            icon: '⌨️',
            rarity: 'UR',
            damage: 35,
            fireRate: 0.3,
            bulletSpeed: 800,
            bulletSize: 6,
            bulletColor: '#ffd700',
            bulletCount: 9,
            spreadAngle: 60,
            range: 400,
            desc: '土豪专属，弹幕地狱'
        }
    };

    window.WeaponSystem = {
        currentWeapon: null,
        weapons: {},
        
        /**
         * 初始化
         */
        init: function() {
            // 默认武器
            this.currentWeapon = this._createWeaponInstance(WEAPON_TEMPLATES.pencil);
            this._updateWeaponHUD();
            console.log('[WeaponSystem] 武器系统初始化完成');
        },
        
        /**
         * 创建武器实例
         */
        _createWeaponInstance: function(template) {
            return {
                id: template.id,
                name: template.name,
                type: template.type,
                icon: template.icon,
                rarity: template.rarity,
                damage: template.damage,
                fireRate: template.fireRate,
                bulletSpeed: template.bulletSpeed || 0,
                bulletSize: template.bulletSize || 5,
                bulletColor: template.bulletColor || '#00ff00',
                bulletCount: template.bulletCount || 1,
                spreadAngle: template.spreadAngle || 0,
                attackRange: template.attackRange || 0,
                attackAngle: template.attackAngle || 0,
                laserWidth: template.laserWidth || 0,
                laserColor: template.laserColor || '#ff0000',
                explosionRadius: template.explosionRadius || 0,
                range: template.range || 500,
                knockback: template.knockback || 0,
                piercing: template.piercing || false,
                desc: template.desc
            };
        },
        
        /**
         * 随机生成武器
         */
        generateWeapon: function(forcedRarity) {
            var rarity = forcedRarity || this._rollRarity();
            var candidates = [];
            
            for (var key in WEAPON_TEMPLATES) {
                if (WEAPON_TEMPLATES[key].rarity === rarity) {
                    candidates.push(WEAPON_TEMPLATES[key]);
                }
            }
            
            if (candidates.length === 0) {
                candidates.push(WEAPON_TEMPLATES.pencil);
            }
            
            var template = candidates[Math.floor(Math.random() * candidates.length)];
            return this._createWeaponInstance(template);
        },
        
        /**
         * 稀有度随机
         */
        _rollRarity: function() {
            var roll = Math.random() * 100;
            if (roll < 40) return 'N';
            if (roll < 70) return 'R';
            if (roll < 90) return 'SR';
            if (roll < 99) return 'SSR';
            return 'UR';
        },
        
        /**
         * 装备武器
         */
        equip: function(weapon) {
            this.currentWeapon = weapon;
            console.log('[WeaponSystem] 装备武器:', weapon.name);
            
            // 更新HUD显示
            this._updateWeaponHUD();
        },
        
        /**
         * 更新武器HUD
         */
        _updateWeaponHUD: function() {
            var hudEl = document.getElementById('current-weapon');
            if (hudEl && this.currentWeapon) {
                var rarityColors = {
                    'N': '#888888',
                    'R': '#55aaff',
                    'SR': '#aa55ff',
                    'SSR': '#ffaa00',
                    'UR': '#ff5555'
                };
                var color = rarityColors[this.currentWeapon.rarity] || '#00ff88';
                hudEl.innerHTML = '<span style="color:' + color + '">' + 
                    this.currentWeapon.icon + ' ' + this.currentWeapon.name + '</span>';
            }
        },
        
        /**
         * 获取当前武器
         */
        getCurrent: function() {
            return this.currentWeapon || this._createWeaponInstance(WEAPON_TEMPLATES.pencil);
        },
        
        /**
         * 发射武器
         */
        fire: function(x, y, angle) {
            var weapon = this.getCurrent();
            
            switch (weapon.type) {
                case WeaponType.RANGED:
                    return this._fireRanged(x, y, angle, weapon);
                    
                case WeaponType.SHOTGUN:
                    return this._fireShotgun(x, y, angle, weapon);
                    
                case WeaponType.MELEE:
                    return this._fireMelee(x, y, angle, weapon);
                    
                case WeaponType.LASER:
                    return this._fireLaser(x, y, angle, weapon);
                    
                case WeaponType.EXPLOSIVE:
                    return this._fireExplosive(x, y, angle, weapon);
                    
                default:
                    return this._fireRanged(x, y, angle, weapon);
            }
        },
        
        /**
         * 远程单发
         */
        _fireRanged: function(x, y, angle, weapon) {
            return [{
                x: x,
                y: y,
                vx: Math.cos(angle) * weapon.bulletSpeed,
                vy: Math.sin(angle) * weapon.bulletSpeed,
                damage: weapon.damage,
                size: weapon.bulletSize,
                color: weapon.bulletColor,
                range: weapon.range,
                traveled: 0,
                type: 'normal'
            }];
        },
        
        /**
         * 散射
         */
        _fireShotgun: function(x, y, angle, weapon) {
            var bullets = [];
            var count = weapon.bulletCount || 5;
            var spread = (weapon.spreadAngle || 30) * Math.PI / 180;
            var startAngle = angle - spread / 2;
            var step = spread / (count - 1);
            
            for (var i = 0; i < count; i++) {
                var bulletAngle = startAngle + step * i;
                bullets.push({
                    x: x,
                    y: y,
                    vx: Math.cos(bulletAngle) * weapon.bulletSpeed,
                    vy: Math.sin(bulletAngle) * weapon.bulletSpeed,
                    damage: weapon.damage,
                    size: weapon.bulletSize,
                    color: weapon.bulletColor,
                    range: weapon.range,
                    traveled: 0,
                    type: 'normal'
                });
            }
            
            return bullets;
        },
        
        /**
         * 近战
         */
        _fireMelee: function(x, y, angle, weapon) {
            return [{
                x: x,
                y: y,
                angle: angle,
                damage: weapon.damage,
                range: weapon.attackRange,
                attackAngle: (weapon.attackAngle || 90) * Math.PI / 180,
                color: weapon.bulletColor,
                knockback: weapon.knockback || 0,
                type: 'melee',
                lifetime: 0.2  // 近战判定持续时间
            }];
        },
        
        /**
         * 激光
         */
        _fireLaser: function(x, y, angle, weapon) {
            return [{
                x: x,
                y: y,
                angle: angle,
                damage: weapon.damage,
                range: weapon.range,
                width: weapon.laserWidth,
                color: weapon.laserColor,
                piercing: weapon.piercing || false,
                type: 'laser'
            }];
        },
        
        /**
         * 爆炸物
         */
        _fireExplosive: function(x, y, angle, weapon) {
            return [{
                x: x,
                y: y,
                vx: Math.cos(angle) * weapon.bulletSpeed,
                vy: Math.sin(angle) * weapon.bulletSpeed,
                damage: weapon.damage,
                size: weapon.bulletSize,
                color: weapon.bulletColor,
                range: weapon.range,
                explosionRadius: weapon.explosionRadius,
                traveled: 0,
                type: 'explosive'
            }];
        },
        
        /**
         * 获取所有武器模板
         */
        getAllTemplates: function() {
            return WEAPON_TEMPLATES;
        }
    };

    console.log('[WeaponSystem] 模块加载完成');
})();
