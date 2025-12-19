/**
 * =========================================================
 * 打工魂：阴间电梯 - 游戏主循环
 * =========================================================
 * 3D俯视角版本 - 类似参考图效果
 */

(function() {
    'use strict';

    var GameState = {
        MENU: 'menu',
        PLAYING: 'playing',
        PAUSED: 'paused',
        SETTLEMENT: 'settlement',
        GAMEOVER: 'gameover'
    };

    var GamePhase = {
        RUSH_HOUR: 'rush_hour',
        KPI_CHECK: 'kpi_check',
        CLOCK_OUT: 'clock_out'
    };

    window.Game = {
        canvas: null,
        ctx: null,

        state: GameState.MENU,
        phase: GamePhase.RUSH_HOUR,

        lastTime: 0,
        deltaTime: 0,
        gameTime: 0,
        phaseTimer: 0,

        floor: 1,
        gold: 0,
        totalGold: 0,
        kills: 0,

        spawnTimer: 0,
        spawnInterval: 1.5,

        // 光照系统
        lightRadius: 350,
        lightBaseRadius: 350,
        lightTargetRadius: 350,
        lightFlicker: 0,
        lightFlickerIntensity: 0,

        fpsTimer: 0,
        fpsCount: 0,
        fps: 60,

        scavengeShakeTimer: 0,

        // 3D渲染参数
        yScale: 0.55,

        // 教程模式
        isTutorialBattle: false,
        
        // 程序化关卡生成模式（默认关闭，保持原有游戏体验）
        useProceduralLevel: false,

        init: function() {
            this.canvas = document.getElementById('game-canvas');
            this.ctx = this.canvas.getContext('2d');

            this.canvas.width = CONFIG.CANVAS.WIDTH;
            this.canvas.height = CONFIG.CANVAS.HEIGHT;

            this.yScale = Renderer3D.Y_SCALE;

            // Input.init() 由 main.js 调用，避免重复
            ProjectileManager.init();
            LootManager.init();
            
            // 初始化网格系统
            if (window.GridSystem) {
                var elevator = CONFIG.ELEVATOR;
                GridSystem.init(elevator.WIDTH, elevator.HEIGHT, elevator.X, elevator.Y);
            }
            
            WallManager.init();
            EnemyManager.init();
            TeammateManager.init();
            Player.init();
            
            WorldChat.init();
            ChatBubbleSystem.init();

            this._bindUIEvents();
            // 屏幕适配由 main.js 处理

            console.log('[Game] 战斗系统初始化完成');
        },

        _bindUIEvents: function() {
            // 事件绑定现在由 main.js 和场景管理器处理
        },

        startGame: function() {
            // 由 BattleScene.enter() 调用
            this.resetGame();
            this.state = GameState.PLAYING;
            this.startPhase(GamePhase.RUSH_HOUR);
            
            // 重置输入状态
            if (window.Input) {
                Input.reset();
            }
            
            // 启动战斗教学
            if (window.CombatTutorial) {
                CombatTutorial.init();
                CombatTutorial.start();
            }
        },

        resetGame: function() {
            this.floor = 1;
            this.gold = 0;
            this.totalGold = 0;
            this.kills = 0;
            this.gameTime = 0;
            this.lightRadius = 350;
            this.lightBaseRadius = 350;
            this.lightTargetRadius = 350;
            
            // 装备掉落物
            this.equipDrops = [];

            Player.reset();
            ProjectileManager.clear();
            ProjectileManager.lasers = [];  // 清空激光
            LootManager.clear();
            EnemyManager.clear();
            ParticleSystem.clear();
            
            // 清空局内 BUFF
            if (window.LootSystem && LootSystem.clearBuffs) {
                LootSystem.clearBuffs();
            }
            
            // 重置武器系统
            if (window.WeaponSystem) {
                WeaponSystem.init();
            }
            
            // 重置网格系统
            if (window.GridSystem) {
                var elevator = CONFIG.ELEVATOR;
                GridSystem.init(elevator.WIDTH, elevator.HEIGHT, elevator.X, elevator.Y);
            }
            
            // 程序化关卡生成
            if (this.useProceduralLevel && window.LevelGenerator && window.GridSystem) {
                LevelGenerator.generate(GridSystem.width, GridSystem.height);
                WallManager.setGridMode(true);
                
                // 初始化门管理器
                if (window.DoorManager) {
                    DoorManager.init();
                    // 从关卡生成器创建门
                    var doors = LevelGenerator.doors;
                    for (var di = 0; di < doors.length; di++) {
                        var doorData = doors[di];
                        DoorManager.add(doorData.gridX, doorData.gridY, doorData.isLocked);
                    }
                }
                
                // 在房间内预生成休眠敌人
                var enemiesPerRoom = CONFIG.SPAWNING ? CONFIG.SPAWNING.DORMANT_ENEMIES_PER_ROOM : 3;
                var rooms = LevelGenerator.rooms;
                for (var ri = 0; ri < rooms.length; ri++) {
                    var room = rooms[ri];
                    // 跳过出生点和茶水间
                    if (room.type === 'spawn' || room.type === 'break_room') continue;
                    // 会议室敌人更多
                    var count = room.type === 'meeting' ? enemiesPerRoom + 2 : enemiesPerRoom;
                    EnemyManager.preSpawnInRoom(room, count);
                }
                
                // 初始化迷雾系统
                if (window.FogSystem) {
                    FogSystem.init(GridSystem.width, GridSystem.height);
                }
                
                // 初始化撤离点
                if (window.ExtractionManager) {
                    ExtractionManager.init(
                        CONFIG.ELEVATOR.WIDTH,
                        CONFIG.ELEVATOR.HEIGHT,
                        CONFIG.ELEVATOR.X,
                        CONFIG.ELEVATOR.Y
                    );
                }
                
                // 设置玩家出生点
                var spawnPoint = LevelGenerator.getSpawnPoint();
                if (spawnPoint && Player.setPosition) {
                    Player.setPosition(spawnPoint.x, spawnPoint.y);
                    console.log('[Game] 玩家出生点:', Math.floor(spawnPoint.x), Math.floor(spawnPoint.y));
                }
            } else {
                WallManager.setGridMode(false);
            }
            
            WallManager.init();
            TeammateManager.clear();
            
            // 生成场景道具
            if (window.PropManager) {
                PropManager.generate(
                    CONFIG.ELEVATOR.WIDTH, 
                    CONFIG.ELEVATOR.HEIGHT, 
                    CONFIG.ELEVATOR.WALL_THICKNESS,
                    CONFIG.ELEVATOR.X,
                    CONFIG.ELEVATOR.Y
                );
            }
            
            // 清空临时背包
            if (window.LootSystem) {
                LootSystem.clearTemp();
            }

            var elevator = CONFIG.ELEVATOR;
            
            // 根据实际编队生成队友
            TeammateManager.init();
            if (window.StaffSystem) {
                var squadMembers = StaffSystem.getSquadMembers();
                var spawnOffsets = [
                    { x: -60, y: 50 },
                    { x: 60, y: 50 },
                    { x: 0, y: 80 }
                ];
                
                squadMembers.forEach(function(member, index) {
                    if (member) {
                        var offset = spawnOffsets[index] || { x: 0, y: 60 };
                        var stats = member.stats || member.baseStats || { hp: 80, attack: 15 };
                        var appearance = member.appearance || {};
                        var rarityColor = (member.rarity && member.rarity.color) ? member.rarity.color : '#4444ff';
                        
                        TeammateManager.spawn(
                            elevator.X + elevator.WIDTH / 2 + offset.x,
                            elevator.Y + elevator.HEIGHT / 2 + offset.y,
                            { 
                                name: member.name || '队友', 
                                hp: stats.hp || 80,
                                bulletDamage: stats.attack || 15,
                                tieColor: rarityColor,
                                avatar: appearance.avatar || '😐',
                                instanceId: member.instanceId
                            }
                        );
                    }
                });
                
                console.log('[Game] 生成', TeammateManager.teammates.length, '个编队队友');
            }
            
            // 如果没有编队队友，不生成任何队友（纯单人模式）
            if (TeammateManager.teammates.length === 0) {
                console.log('[Game] 纯单人模式，无队友');
            }
            
            WorldChat.init();
            ChatBubbleSystem.init();

            if (window.KPIProjectileManager) {
                KPIProjectileManager.clear();
            }

            this._updateHUD();
        },

        restartGame: function() {
            // 重启战斗
            document.getElementById('gameover-screen').classList.add('hidden');
            document.getElementById('settlement-screen').classList.add('hidden');
            this.resetGame();
            this.state = GameState.PLAYING;
            this.startPhase(GamePhase.RUSH_HOUR);
        },

        startPhase: function(phase) {
            this.phase = phase;
            var phaseConfig;

            switch (phase) {
                case GamePhase.RUSH_HOUR:
                    phaseConfig = CONFIG.PHASES.RUSH_HOUR;
                    this.phaseTimer = phaseConfig.DURATION;
                    this.spawnInterval = phaseConfig.SPAWN_INTERVAL * 
                        Math.pow(CONFIG.FLOOR_SCALING.SPAWN_RATE_MULTIPLIER, this.floor - 1);
                    this.spawnTimer = 0;
                    this.lightBaseRadius = 350;
                    this.lightTargetRadius = 350;
                    this._showPhaseAnnounce('早高峰', '与队友一起击败敌人！');
                    
                    // 教程模式：首次战斗生成初始金币
                    if (this.isTutorialBattle || this.floor === 1) {
                        this._spawnStarterLoot();
                    }
                    break;

                case GamePhase.KPI_CHECK:
                    phaseConfig = CONFIG.PHASES.KPI_CHECK;
                    this.phaseTimer = phaseConfig.DURATION;
                    this.spawnInterval = phaseConfig.SPAWN_INTERVAL;
                    this.lightBaseRadius = 250;
                    this.lightTargetRadius = 250;
                    LootManager.spawnInArea(CONFIG.ELEVATOR, phaseConfig.LOOT_SPAWN_COUNT);
                    this._showPhaseAnnounce('KPI检查', '收集加班费！别忘了救队友');
                    break;

                case GamePhase.CLOCK_OUT:
                    this._showSettlement();
                    break;
            }
        },

        _showPhaseAnnounce: function(title, subtitle) {
            var announce = document.getElementById('phase-announce');
            document.getElementById('phase-title').textContent = title;
            document.getElementById('phase-subtitle').textContent = subtitle;
            announce.classList.remove('hidden');
            setTimeout(function() { announce.classList.add('hidden'); }, 2000);
        },

        /**
         * 生成初始金币（帮助新手快速获得加班费）
         */
        _spawnStarterLoot: function() {
            var elevator = CONFIG.ELEVATOR;
            var centerX = elevator.X + elevator.WIDTH / 2;
            var centerY = elevator.Y + elevator.HEIGHT / 2;

            // 在玩家周围生成一些初始金币
            for (var i = 0; i < 8; i++) {
                var angle = (i / 8) * Math.PI * 2;
                var dist = 150 + Math.random() * 100;
                var x = centerX + Math.cos(angle) * dist;
                var y = centerY + Math.sin(angle) * dist;
                
                LootManager.spawn(x, y, Utils.randomInt(2, 4), 'gold');
            }

            console.log('[Game] 生成初始金币帮助新手');
        },

        /**
         * 更新装备掉落物
         */
        _updateEquipDrops: function(dt) {
            var self = this;
            if (!this.equipDrops) return;
            
            this.equipDrops.forEach(function(drop) {
                if (drop.collected) return;
                
                drop.life += dt;
                
                // 检测玩家拾取
                var dx = Player.x - drop.x;
                var dy = Player.y - drop.y;
                var dist = Math.sqrt(dx * dx + dy * dy);
                
                // 玩家靠近且静止时自动拾取
                if (dist < Player.scavengeRadius && Player.isScavenging) {
                    drop.collected = true;
                    // 物品已经在搜刮时添加到临时背包了
                }
            });
            
            // 移除已收集的掉落物
            this.equipDrops = this.equipDrops.filter(function(drop) {
                return !drop.collected;
            });
        },

        _showSettlement: function() {
            this.state = GameState.SETTLEMENT;
            document.getElementById('stat-kills').textContent = this.kills;
            document.getElementById('stat-gold').textContent = this.gold;
            document.getElementById('stat-time').textContent = Math.floor(this.gameTime) + 's';
            document.getElementById('settlement-screen').classList.remove('hidden');
        },

        nextFloor: function() {
            document.getElementById('settlement-screen').classList.add('hidden');
            this.floor++;
            this.totalGold += this.gold;
            this.gold = 0;
            this.kills = 0;

            EnemyManager.clear();
            ProjectileManager.clear();
            LootManager.clear();
            WallManager.init();
            
            var elevator = CONFIG.ELEVATOR;
            Player.x = elevator.X + elevator.WIDTH / 2;
            Player.y = elevator.Y + elevator.HEIGHT / 2;

            var teammates = TeammateManager.getAll();
            for (var i = 0; i < teammates.length; i++) {
                var t = teammates[i];
                t.hp = t.maxHp;
                t.state = 'follow';
                t.x = Player.x - 60;
                t.y = Player.y + 50;
            }

            this.state = GameState.PLAYING;
            this.startPhase(GamePhase.RUSH_HOUR);
            this._updateHUD();
        },

        clockOut: function() {
            // 返回大厅由 BattleScene.returnToLobby() 处理
            document.getElementById('settlement-screen').classList.add('hidden');
            this.totalGold += this.gold;
            this.state = GameState.GAMEOVER;
            
            // 成功撤离 - 保存战利品到永久仓库
            if (window.LootSystem) {
                var itemCount = LootSystem.extractSuccess();
                console.log('[Game] 成功撤离，保存', itemCount, '件装备');
            }
            
            // 记录统计并给予经验值
            if (window.ProfileSystem) {
                ProfileSystem.recordStat('battles', 1);
                ProfileSystem.recordStat('wins', 1);
                ProfileSystem.recordStat('kills', this.kills);
                
                // 经验值 = 基础50 + 击杀*5 + 楼层*20 + 金币*0.5
                var expGain = 50 + this.kills * 5 + this.floor * 20 + Math.floor(this.gold * 0.5);
                ProfileSystem.addExp(expGain);
                console.log('[Game] 成功撤离，获得经验:', expGain);
            }
            
            // 切换回大厅
            if (window.BattleScene) {
                BattleScene.returnToLobby();
            }
        },

        gameOver: function() {
            this.state = GameState.GAMEOVER;
            this.totalGold += this.gold;
            
            // 死亡惩罚 - 丢失临时背包物品
            if (window.LootSystem) {
                var lostCount = LootSystem.deathPenalty();
                console.log('[Game] 死亡，丢失', lostCount, '件装备');
            }
            
            // 记录统计并给予少量经验值（失败也有参与经验）
            if (window.ProfileSystem) {
                ProfileSystem.recordStat('battles', 1);
                ProfileSystem.recordStat('kills', this.kills);
                
                // 失败经验 = 基础20 + 击杀*3
                var expGain = 20 + this.kills * 3;
                ProfileSystem.addExp(expGain);
                console.log('[Game] 战斗失败，获得经验:', expGain);
            }
            
            document.getElementById('gameover-title').textContent = '系统崩溃';
            document.getElementById('gameover-subtitle').textContent = 'ERROR: TEAM_WIPE_EXCEPTION';
            document.getElementById('final-floor').textContent = 'B' + this.floor;
            document.getElementById('final-gold').textContent = this.totalGold;
            
            // 添加养成引导提示
            this._showDeathGuidance();
            
            document.getElementById('gameover-screen').classList.remove('hidden');
        },
        
        /**
         * 显示死亡后的养成引导
         */
        _showDeathGuidance: function() {
            var tipEl = document.getElementById('gameover-tip');
            if (!tipEl) {
                // 创建引导提示元素
                var gameoverBox = document.querySelector('#gameover-screen');
                if (gameoverBox) {
                    tipEl = document.createElement('div');
                    tipEl.id = 'gameover-tip';
                    tipEl.style.cssText = [
                        'margin-top: 20px',
                        'padding: 15px',
                        'background: rgba(0,100,0,0.3)',
                        'border: 2px solid #00ff00',
                        'text-align: center',
                        'font-size: 14px',
                        'color: #88ff88'
                    ].join(';');
                    
                    // 在按钮区域之前插入
                    var btnArea = gameoverBox.querySelector('.gameover-actions') || gameoverBox.querySelector('button');
                    if (btnArea) {
                        btnArea.parentNode.insertBefore(tipEl, btnArea);
                    } else {
                        gameoverBox.appendChild(tipEl);
                    }
                }
            }
            
            if (tipEl) {
                // 随机选择一个引导提示
                var tips = [
                    { text: '💼 招募更多员工，增强团队战力！', action: 'gacha' },
                    { text: '⚔️ 穿戴装备可大幅提升战斗力！', action: 'equip' },
                    { text: '👥 编队更多队友，分担伤害压力！', action: 'staff' },
                    { text: '📈 强化角色属性，挑战更高层！', action: 'character' }
                ];
                var tip = tips[Math.floor(Math.random() * tips.length)];
                
                tipEl.innerHTML = [
                    '<div style="margin-bottom:10px;font-size:16px;color:#ffff00;">⚠️ 战斗提示</div>',
                    '<div>' + tip.text + '</div>',
                    '<button id="btn-goto-' + tip.action + '" style="',
                    'margin-top:10px;padding:8px 20px;background:#006600;',
                    'border:2px solid #00ff00;color:#00ff00;cursor:pointer;',
                    'font-family:Courier New">前往强化 →</button>'
                ].join('');
                
                // 绑定按钮事件
                var btn = document.getElementById('btn-goto-' + tip.action);
                if (btn) {
                    btn.onclick = function() {
                        // 返回大厅并打开对应面板
                        if (window.BattleScene) {
                            BattleScene.returnToLobby();
                        }
                        setTimeout(function() {
                            switch (tip.action) {
                                case 'gacha':
                                    if (window.GachaSystem) GachaSystem.show();
                                    break;
                                case 'staff':
                                    if (window.StaffPanel) StaffPanel.show();
                                    break;
                                case 'equip':
                                case 'character':
                                    if (window.CharacterPanel) CharacterPanel.show();
                                    else if (window.EquipPanel) EquipPanel.show();
                                    break;
                            }
                        }, 500);
                    };
                }
            }
        },

        loop: function(timestamp) {
            // 游戏循环现在由场景管理器驱动
            // 此方法保留用于兼容性
        },

        _updateFPS: function() {
            this.fpsCount++;
            this.fpsTimer += this.deltaTime;
            if (this.fpsTimer >= 1) {
                this.fps = this.fpsCount;
                this.fpsCount = 0;
                this.fpsTimer = 0;
                if (CONFIG.DEBUG.SHOW_FPS) {
                    document.getElementById('fps-counter').textContent = 'FPS: ' + this.fps;
                }
            }
        },

        update: function(dt) {
            this.gameTime += dt;
            Utils.screenShake.update(dt);

            Player.update(dt);
            Player.autoFire();
            
            // 更新 BUFF 效果
            if (window.LootSystem && LootSystem.updateBuffs) {
                LootSystem.updateBuffs(dt);
                
                // 应用速度 BUFF
                var speedBonus = LootSystem.getBuffBonus('speed');
                if (speedBonus > 0) {
                    Player.speed = CONFIG.PLAYER.SPEED + speedBonus;
                } else {
                    Player.speed = CONFIG.PLAYER.SPEED;
                }
            }

            if (Player.isScavenging && LootManager.count() > 0) {
                this.lightTargetRadius = this.lightBaseRadius * 0.7;
                this.scavengeShakeTimer += dt;
                if (this.scavengeShakeTimer > 0.1) {
                    this.scavengeShakeTimer = 0;
                    Utils.screenShake.trigger(2, 0.05);
                }
            } else {
                this.lightTargetRadius = this.lightBaseRadius;
                this.scavengeShakeTimer = 0;
            }

            TeammateManager.update(dt, Player.x, Player.y, Player.isScavenging);
            TeammateManager.checkEnemyCollision();

            EnemyManager.update(dt, Player.x, Player.y);
            ProjectileManager.update(dt);
            
            // 更新门系统
            if (window.DoorManager && this.useProceduralLevel) {
                DoorManager.update(dt, Player, EnemyManager.getAlive());
            }
            
            // 更新场景道具
            if (window.PropManager) {
                PropManager.update(dt, Player);
            }
            
            // 更新装备掉落物
            this._updateEquipDrops(dt);

            var collectedGold = LootManager.update(dt, Player.x, Player.y, Player.isScavenging, Player.scavengeRadius);
            if (collectedGold > 0) this.gold += collectedGold;

            ParticleSystem.update(dt);

            var hits = ProjectileManager.checkCollisions(EnemyManager.getAlive());
            for (var i = 0; i < hits.length; i++) {
                if (EnemyManager.damage(hits[i].enemy, hits[i].projectile.damage)) {
                    this.kills++;
                }
            }

            var drops = EnemyManager.removeDeadAndGetDrops();
            for (var j = 0; j < drops.length; j++) {
                LootManager.spawnMultiple(drops[j].x, drops[j].y, drops[j].minAmount, drops[j].maxAmount, 'gold');
            }

            var hitEnemy = EnemyManager.checkPlayerCollision(Player.x, Player.y, Player.radius);
            if (hitEnemy && Player.takeDamage(hitEnemy.damage)) {
                this.gameOver();
                return;
            }

            if (window.KPIProjectileManager) {
                KPIProjectileManager.update(dt);
                if (KPIProjectileManager.checkPlayerCollision(Player.x, Player.y, Player.radius)) {
                    if (Player.takeDamage(15)) {
                        this.gameOver();
                        return;
                    }
                }
            }

            this._updatePhase(dt);
            this._updateSpawning(dt);
            this._updateLighting(dt);

            Player.updateUI();
            this._updateHUD();

            WorldChat.update(dt);
            ChatBubbleSystem.update(dt, TeammateManager.getAll());
            
            // 更新迷雾系统
            if (window.FogSystem && this.useProceduralLevel) {
                FogSystem.update(Player.x, Player.y);
            }
            
            // 更新撤离点系统
            if (window.ExtractionManager && this.useProceduralLevel) {
                var extractResult = ExtractionManager.update(dt, Player, this.phaseTimer);
                if (extractResult) {
                    this._handleExtraction(extractResult);
                }
            }
            
            // 更新战斗教学
            if (window.CombatTutorial && CombatTutorial.isActive) {
                CombatTutorial.update(dt);
            }
        },
        
        // 撤离确认状态
        earlyExitPending: false,
        earlyExitResult: null,
        
        /**
         * 处理撤离
         */
        _handleExtraction: function(result) {
            if (result.type === 'early_exit') {
                // 如果已经在等待确认，不重复触发
                if (this.earlyExitPending) return;
                
                // 计算扣税金额
                var taxedGold = Math.floor(this.gold * result.taxRate);
                
                // 显示确认弹窗
                this.earlyExitPending = true;
                this.earlyExitResult = result;
                this._showExitConfirm(taxedGold, result.taxRate);
                return;
                
            } else if (result.type === 'main_exit') {
                // 主电梯撤离 - 无扣税
                console.log('[Game] 主电梯撤离，全额保留金币');
                
                this._showPhaseAnnounce('成功撤离', '全额到账！老板今天没扣工资');
                
                var self = this;
                setTimeout(function() {
                    self.clockOut();
                }, 1500);
            }
        },
        
        /**
         * 显示撤离确认弹窗
         */
        _showExitConfirm: function(taxedGold, taxRate) {
            var self = this;
            
            // 暂停游戏更新
            this.state = GameState.PAUSED;
            
            // 创建弹窗
            var overlay = document.createElement('div');
            overlay.id = 'exit-confirm-overlay';
            overlay.style.cssText = [
                'position: fixed',
                'top: 0',
                'left: 0',
                'width: 100%',
                'height: 100%',
                'background: rgba(0,0,0,0.8)',
                'display: flex',
                'justify-content: center',
                'align-items: center',
                'z-index: 9999',
                'font-family: Courier New, monospace'
            ].join(';');
            
            var popup = document.createElement('div');
            popup.style.cssText = [
                'background: linear-gradient(180deg, #2d3436, #1a1a2e)',
                'border: 3px solid #ff6600',
                'border-radius: 15px',
                'padding: 25px 30px',
                'text-align: center',
                'max-width: 320px',
                'box-shadow: 0 0 30px rgba(255,102,0,0.5)'
            ].join(';');
            
            popup.innerHTML = [
                '<div style="font-size: 40px; margin-bottom: 10px;">⚠️</div>',
                '<div style="font-size: 18px; color: #ff6600; font-weight: bold; margin-bottom: 15px;">紧急撤离警告</div>',
                '<div style="font-size: 14px; color: #aaa; margin-bottom: 10px;">选择消防通道撤离将被扣除</div>',
                '<div style="font-size: 28px; color: #ff4444; font-weight: bold; margin-bottom: 5px;">-' + taxedGold + ' 💰</div>',
                '<div style="font-size: 12px; color: #888; margin-bottom: 20px;">（' + Math.round(taxRate * 100) + '% 税款）</div>',
                '<div style="font-size: 13px; color: #ffcc00; margin-bottom: 20px;">当前加班费: ' + this.gold + ' → ' + (this.gold - taxedGold) + '</div>',
                '<div style="display: flex; gap: 15px; justify-content: center;">',
                '  <button id="exit-confirm-btn" style="padding: 12px 25px; background: linear-gradient(180deg, #ff6600, #cc4400); border: 2px solid #ff8800; color: #fff; font-size: 14px; font-family: Courier New; cursor: pointer; border-radius: 8px;">确认撤离</button>',
                '  <button id="exit-cancel-btn" style="padding: 12px 25px; background: linear-gradient(180deg, #444, #333); border: 2px solid #666; color: #aaa; font-size: 14px; font-family: Courier New; cursor: pointer; border-radius: 8px;">继续战斗</button>',
                '</div>'
            ].join('');
            
            overlay.appendChild(popup);
            document.body.appendChild(overlay);
            
            // 绑定按钮事件
            document.getElementById('exit-confirm-btn').onclick = function() {
                self._confirmEarlyExit();
                overlay.remove();
            };
            
            document.getElementById('exit-cancel-btn').onclick = function() {
                self._cancelEarlyExit();
                overlay.remove();
            };
        },
        
        /**
         * 确认紧急撤离
         */
        _confirmEarlyExit: function() {
            if (!this.earlyExitResult) return;
            
            var taxedGold = Math.floor(this.gold * this.earlyExitResult.taxRate);
            console.log('[Game] 确认提前撤离，扣税', taxedGold, '金币');
            this.gold -= taxedGold;
            
            // 恢复游戏状态
            this.state = GameState.PLAYING;
            this.earlyExitPending = false;
            this.earlyExitResult = null;
            
            // 显示撤离提示
            this._showPhaseAnnounce('紧急撤离', '税务局扣押了 ' + taxedGold + ' 加班费！');
            
            // 延迟后执行撤离
            var self = this;
            setTimeout(function() {
                self.clockOut();
            }, 1500);
        },
        
        /**
         * 取消紧急撤离
         */
        _cancelEarlyExit: function() {
            console.log('[Game] 取消提前撤离');
            this.state = GameState.PLAYING;
            this.earlyExitPending = false;
            this.earlyExitResult = null;
        },

        _updatePhase: function(dt) {
            if (this.phase === GamePhase.CLOCK_OUT) return;
            this.phaseTimer -= dt;
            if (this.phaseTimer <= 0) {
                if (this.phase === GamePhase.RUSH_HOUR) this.startPhase(GamePhase.KPI_CHECK);
                else if (this.phase === GamePhase.KPI_CHECK) this.startPhase(GamePhase.CLOCK_OUT);
            }
        },

        _updateSpawning: function(dt) {
            var phaseConfig = this.phase === GamePhase.RUSH_HOUR ? CONFIG.PHASES.RUSH_HOUR : CONFIG.PHASES.KPI_CHECK;
            if (EnemyManager.count() >= phaseConfig.MAX_ENEMIES) return;

            this.spawnTimer += dt;
            if (this.spawnTimer >= this.spawnInterval) {
                this.spawnTimer = 0;
                var types = phaseConfig.SPAWN_TYPES || ['ZOMBIE'];
                var type = Utils.randomChoice(types);
                if (this.phase === GamePhase.RUSH_HOUR && Math.random() < 0.05 && this.floor > 1) {
                    type = 'PIE_CHART';
                }
                EnemyManager.spawn(type, this.floor);
            }
        },

        _updateLighting: function(dt) {
            this.lightRadius = Utils.lerp(this.lightRadius, this.lightTargetRadius, dt * 3);
            this.lightFlicker += dt;
            if (this.lightFlicker > 0.1) {
                this.lightFlicker = 0;
                this.lightFlickerIntensity = (Math.random() - 0.5) * 12;
            }
        },

        _updateHUD: function() {
            document.getElementById('floor-number').textContent = 'B' + this.floor;
            document.getElementById('time-remaining').textContent = Math.ceil(this.phaseTimer);
            document.getElementById('gold-count').textContent = this.gold;
            
            var aliveCount = TeammateManager.aliveCount() + 1;
            var totalCount = TeammateManager.getAll().length + 1;
            var squadStatus = document.getElementById('squad-status');
            if (squadStatus) {
                squadStatus.textContent = aliveCount + '/' + totalCount;
                squadStatus.style.color = aliveCount === totalCount ? '#00ff00' : '#ffff00';
            }
        },

        // ============== 3D 俯视角渲染 ==============
        render: function() {
            var ctx = this.ctx;
            var shake = Utils.screenShake;
            var yScale = this.yScale;

            ctx.save();
            ctx.translate(shake.offsetX, shake.offsetY);

            // 背景
            ctx.fillStyle = '#1a1815';
            ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

            // 3D 地面
            this._renderFloor3D(ctx);

            // Y-Sorting 收集并排序
            var renderables = this._collectRenderables();
            renderables.sort(function(a, b) { return a.sortY - b.sortY; });

            // 渲染所有对象
            for (var i = 0; i < renderables.length; i++) {
                this._renderObject3D(ctx, renderables[i]);
            }

            // 子弹
            this._renderProjectiles3D(ctx);

            // 粒子
            this._renderParticles3D(ctx);

            // KPI弹幕
            if (window.KPIProjectileManager) {
                this._renderKPIProjectiles3D(ctx);
            }

            // 头顶UI
            this._renderOverheadUI(ctx);

            // 聊天气泡
            this._renderChatBubbles3D(ctx);

            // 光照/手电筒（不使用程序化关卡时）
            if (!this.useProceduralLevel) {
                this._renderFlashlight3D(ctx);
            }
            
            // 战争迷雾（使用程序化关卡时）
            if (window.FogSystem && this.useProceduralLevel) {
                FogSystem.render(ctx, this.yScale);
            }
            
            // 网格调试渲染
            if (window.GridSystem && this.useProceduralLevel) {
                GridSystem.debugRender(ctx, this.yScale);
            }
            
            // 战斗教学高亮渲染
            if (window.CombatTutorial && CombatTutorial.isActive) {
                CombatTutorial.render(ctx);
            }

            // 受伤红闪
            if (Player.invincibleTimer > 0) {
                ctx.fillStyle = 'rgba(255,0,0,0.2)';
                ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);
            }

            ctx.restore();
        },

        _renderFloor3D: function(ctx) {
            var elevator = CONFIG.ELEVATOR;
            var yScale = this.yScale;
            
            // 地面基础色 - 办公室地毯
            var floorGradient = ctx.createLinearGradient(0, elevator.Y * yScale, 0, (elevator.Y + elevator.HEIGHT) * yScale);
            floorGradient.addColorStop(0, '#3a3530');
            floorGradient.addColorStop(0.5, '#2a2520');
            floorGradient.addColorStop(1, '#1a1815');
            ctx.fillStyle = floorGradient;
            ctx.fillRect(elevator.X, elevator.Y * yScale, elevator.WIDTH, elevator.HEIGHT * yScale);

            // 地毯纹理 - 小方格
            var tileSize = 60;
            for (var row = 0; row < Math.ceil(elevator.HEIGHT / tileSize); row++) {
                for (var col = 0; col < Math.ceil(elevator.WIDTH / tileSize); col++) {
                    var tx = elevator.X + col * tileSize;
                    var ty = elevator.Y * yScale + row * tileSize * yScale;
                    var tw = tileSize - 2;
                    var th = tileSize * yScale - 2;
                    
                    // 交替色块
                    if ((row + col) % 2 === 0) {
                        ctx.fillStyle = 'rgba(50,45,40,0.3)';
                    } else {
                        ctx.fillStyle = 'rgba(30,25,20,0.3)';
                    }
                    ctx.fillRect(tx + 1, ty + 1, tw, th);
                }
            }

            // 网格线 (微弱)
            ctx.strokeStyle = 'rgba(60,55,50,0.2)';
            ctx.lineWidth = 1;

            for (var row = 0; row <= Math.ceil(elevator.HEIGHT / tileSize); row++) {
                var screenY = elevator.Y * yScale + row * tileSize * yScale;
                ctx.beginPath();
                ctx.moveTo(elevator.X, screenY);
                ctx.lineTo(elevator.X + elevator.WIDTH, screenY);
                ctx.stroke();
            }

            for (var col = 0; col <= Math.ceil(elevator.WIDTH / tileSize); col++) {
                var screenX = elevator.X + col * tileSize;
                ctx.beginPath();
                ctx.moveTo(screenX, elevator.Y * yScale);
                ctx.lineTo(screenX, (elevator.Y + elevator.HEIGHT) * yScale);
                ctx.stroke();
            }

            // 地面随机污渍和细节
            ctx.fillStyle = 'rgba(0,0,0,0.06)';
            for (var i = 0; i < 25; i++) {
                var sx = elevator.X + 30 + Math.random() * (elevator.WIDTH - 60);
                var sy = elevator.Y * yScale + 30 + Math.random() * (elevator.HEIGHT * yScale - 60);
                ctx.beginPath();
                ctx.ellipse(sx, sy, 8 + Math.random() * 25, 4 + Math.random() * 12, Math.random() * Math.PI, 0, Math.PI * 2);
                ctx.fill();
            }

            // 地面高光条
            ctx.fillStyle = 'rgba(255,255,255,0.02)';
            for (var j = 0; j < 5; j++) {
                var lx = elevator.X + Math.random() * elevator.WIDTH * 0.8;
                var ly = elevator.Y * yScale + Math.random() * elevator.HEIGHT * yScale * 0.5;
                ctx.fillRect(lx, ly, 3, 80);
            }
        },

        _collectRenderables: function() {
            var list = [];
            var yScale = this.yScale;

            // 墙体和家具
            var walls = WallManager.getAll();
            for (var i = 0; i < walls.length; i++) {
                list.push({ type: 'wall', data: walls[i], sortY: walls[i].sortY * yScale });
            }
            
            // 场景道具
            if (window.PropManager) {
                var props = PropManager.props;
                for (var p = 0; p < props.length; p++) {
                    list.push({ type: 'prop', data: props[p], sortY: props[p].getSortY() * yScale });
                }
            }
            
            // 门
            if (window.DoorManager && this.useProceduralLevel) {
                var doors = DoorManager.getAll();
                for (var d = 0; d < doors.length; d++) {
                    list.push({ type: 'door', data: doors[d], sortY: doors[d].getSortY() * yScale });
                }
            }
            
            // 撤离点
            if (window.ExtractionManager && this.useProceduralLevel) {
                var extractPoints = ExtractionManager.getAll();
                for (var ep = 0; ep < extractPoints.length; ep++) {
                    var point = extractPoints[ep];
                    list.push({ type: 'extraction', data: point.entity, sortY: point.sortY * yScale });
                }
            }

            // 掉落物
            var loots = LootManager.loots;
            for (var j = 0; j < loots.length; j++) {
                list.push({ type: 'loot', data: loots[j], sortY: (loots[j].y + 10) * yScale });
            }
            
            // 装备掉落物
            if (this.equipDrops) {
                for (var e = 0; e < this.equipDrops.length; e++) {
                    var ed = this.equipDrops[e];
                    list.push({ type: 'equipDrop', data: ed, sortY: (ed.y + 10) * yScale });
                }
            }

            // 敌人（迷雾中不可见的敌人不渲染）
            var enemies = EnemyManager.getAlive();
            for (var k = 0; k < enemies.length; k++) {
                var enemy = enemies[k];
                
                // 如果使用迷雾系统，检查敌人是否可见
                if (this.useProceduralLevel && window.FogSystem) {
                    if (!FogSystem.isVisibleAt(enemy.x, enemy.y)) {
                        continue; // 跳过不可见的敌人
                    }
                }
                
                list.push({ type: 'enemy', data: enemy, sortY: (enemy.y + enemy.radius) * yScale });
            }

            // 队友
            var teammates = TeammateManager.getAll();
            for (var m = 0; m < teammates.length; m++) {
                list.push({ type: 'teammate', data: teammates[m], sortY: (teammates[m].y + 20) * yScale });
            }

            // 玩家
            list.push({ type: 'player', data: Player, sortY: (Player.y + Player.radius) * yScale });

            return list;
        },

        _renderObject3D: function(ctx, obj) {
            switch (obj.type) {
                case 'wall':
                    WallManager.renderWall(ctx, obj.data);
                    break;
                case 'door':
                    obj.data.render(ctx, this.yScale);
                    break;
                case 'extraction':
                    obj.data.render(ctx, this.yScale);
                    break;
                case 'prop':
                    this._renderProp3D(ctx, obj.data);
                    break;
                case 'loot':
                    this._renderLoot3D(ctx, obj.data);
                    break;
                case 'equipDrop':
                    this._renderEquipDrop3D(ctx, obj.data);
                    break;
                case 'enemy':
                    this._renderEnemy3D(ctx, obj.data);
                    break;
                case 'teammate':
                    this._renderTeammate3D(ctx, obj.data);
                    break;
                case 'player':
                    this._renderPlayer3D(ctx, obj.data);
                    break;
            }
        },
        
        /**
         * 渲染场景道具
         */
        _renderProp3D: function(ctx, prop) {
            var yScale = this.yScale;
            prop.render(ctx, (prop.y * yScale) - prop.y);
        },
        
        /**
         * 渲染装备掉落物
         */
        _renderEquipDrop3D: function(ctx, drop) {
            var yScale = this.yScale;
            var groundY = drop.y * yScale;
            var item = drop.item;
            var rarity = window.LootRarity ? LootRarity[item.rarity] : { color: '#aaa', beamHeight: 0 };
            
            // 光柱效果
            if (rarity.beamHeight > 0) {
                var gradient = ctx.createLinearGradient(drop.x, groundY - rarity.beamHeight, drop.x, groundY);
                gradient.addColorStop(0, 'transparent');
                gradient.addColorStop(1, rarity.glowColor);
                
                ctx.fillStyle = gradient;
                ctx.fillRect(drop.x - 10, groundY - rarity.beamHeight, 20, rarity.beamHeight);
            }
            
            // 底座光圈
            ctx.fillStyle = rarity.glowColor;
            ctx.beginPath();
            ctx.ellipse(drop.x, groundY, 20, 8, 0, 0, Math.PI * 2);
            ctx.fill();
            
            // 物品图标
            var bobY = Math.sin(drop.life * 3) * 5;
            ctx.font = '28px Arial';
            ctx.textAlign = 'center';
            ctx.fillText(item.icon, drop.x, groundY - 20 + bobY);
            
            // 物品名称
            ctx.font = '10px Courier New';
            ctx.fillStyle = rarity.color;
            ctx.fillText(item.name, drop.x, groundY + 15);
        },

        _renderPlayer3D: function(ctx, player) {
            var yScale = this.yScale;
            var groundY = player.y * yScale;
            var sprite = player.sprite;
            var charHeight = 75;

            if (player.invincibleTimer > 0) {
                ctx.globalAlpha = 0.5 + Math.sin(player.invincibleTimer * 30) * 0.3;
            }

            // 搜刮范围圈 (在地面上的椭圆)
            if (player.isScavenging) {
                ctx.strokeStyle = '#00ff00';
                ctx.lineWidth = 3;
                ctx.setLineDash([10, 5]);
                ctx.globalAlpha = 0.6;
                ctx.beginPath();
                ctx.ellipse(player.x, groundY, player.scavengeRadius, player.scavengeRadius * yScale, 0, 0, Math.PI * 2);
                ctx.stroke();
                ctx.setLineDash([]);
                
                // 内圈发光
                ctx.globalAlpha = 0.2;
                ctx.fillStyle = '#00ff00';
                ctx.beginPath();
                ctx.ellipse(player.x, groundY, player.scavengeRadius * 0.8, player.scavengeRadius * yScale * 0.8, 0, 0, Math.PI * 2);
                ctx.fill();
                
                ctx.globalAlpha = 1;
            }

            // 长阴影 (向后延伸)
            var shadowGradient = ctx.createRadialGradient(player.x, groundY + 8, 5, player.x, groundY + 25, 45);
            shadowGradient.addColorStop(0, 'rgba(0,0,0,0.5)');
            shadowGradient.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = shadowGradient;
            ctx.beginPath();
            ctx.ellipse(player.x, groundY + 15, 30, 18, 0, 0, Math.PI * 2);
            ctx.fill();

            // 角色
            if (sprite) {
                ctx.drawImage(sprite, player.x - 30, groundY - charHeight, 60, charHeight);
            } else {
                // 回退绘制
                ctx.fillStyle = '#fff';
                ctx.beginPath();
                ctx.ellipse(player.x, groundY - charHeight * 0.4, 18, 25, 0, 0, Math.PI * 2);
                ctx.fill();
                ctx.beginPath();
                ctx.arc(player.x, groundY - charHeight * 0.75, 15, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.globalAlpha = 1;
        },

        _renderEnemy3D: function(ctx, enemy) {
            var yScale = this.yScale;
            var groundY = enemy.y * yScale;
            var sprite = EnemyManager.sprites[enemy.type];
            var size = enemy.size;
            var charHeight = size * 1.5;

            // 长阴影
            var shadowGradient = ctx.createRadialGradient(enemy.x, groundY + 6, 3, enemy.x, groundY + 20, size * 0.9);
            shadowGradient.addColorStop(0, 'rgba(0,0,0,0.45)');
            shadowGradient.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = shadowGradient;
            ctx.beginPath();
            ctx.ellipse(enemy.x, groundY + 12, size * 0.75, size * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();

            if (enemy.hitFlash > 0) {
                ctx.globalAlpha = 0.5 + Math.sin(enemy.hitFlash * 50) * 0.5;
            }

            if (sprite) {
                ctx.save();
                ctx.translate(enemy.x, groundY - charHeight * 0.45);
                if (enemy.type === 'PIE_CHART') {
                    ctx.rotate(enemy.spinAngle || 0);
                    // Boss发光效果
                    ctx.shadowColor = '#ff0000';
                    ctx.shadowBlur = 15;
                }
                ctx.drawImage(sprite, -size, -size, size * 2, size * 2);
                ctx.restore();
            } else {
                ctx.fillStyle = '#4a6a4a';
                ctx.beginPath();
                ctx.ellipse(enemy.x, groundY - charHeight * 0.5, size * 0.7, charHeight * 0.5, 0, 0, Math.PI * 2);
                ctx.fill();
            }

            ctx.globalAlpha = 1;
            ctx.shadowBlur = 0;

            // 血条
            var barWidth = size * 1.2;
            var barHeight = 5;
            var barX = enemy.x - barWidth / 2;
            var barY = groundY - charHeight - 10;

            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(barX, barY, barWidth, barHeight);
            
            var hpPercent = enemy.hp / enemy.maxHp;
            ctx.fillStyle = hpPercent > 0.3 ? '#00ff00' : '#ff0000';
            ctx.fillRect(barX, barY, barWidth * hpPercent, barHeight);
        },

        _renderTeammate3D: function(ctx, teammate) {
            var yScale = this.yScale;
            var groundY = teammate.y * yScale;
            var charHeight = 68;

            if (teammate.state === 'dead' || teammate.state === 'reviving') {
                // 辞职信墓碑 - 3D效果
                ctx.fillStyle = 'rgba(0,0,0,0.35)';
                ctx.beginPath();
                ctx.ellipse(teammate.x, groundY + 8, 28, 10, 0, 0, Math.PI * 2);
                ctx.fill();

                // 信纸3D效果
                ctx.fillStyle = '#e8dcc8';
                ctx.beginPath();
                ctx.moveTo(teammate.x - 24, groundY - 40);
                ctx.lineTo(teammate.x + 24, groundY - 40);
                ctx.lineTo(teammate.x + 24, groundY - 5);
                ctx.lineTo(teammate.x - 24, groundY - 5);
                ctx.closePath();
                ctx.fill();

                ctx.strokeStyle = '#aa9977';
                ctx.lineWidth = 2;
                ctx.strokeRect(teammate.x - 24, groundY - 40, 48, 35);

                // 红色印章
                ctx.fillStyle = '#cc0000';
                ctx.font = 'bold 20px "Courier New"';
                ctx.textAlign = 'center';
                ctx.fillText('辞', teammate.x, groundY - 18);

                if (teammate.state === 'reviving') {
                    var progress = teammate.reviveProgress / teammate.reviveTime;
                    ctx.fillStyle = 'rgba(0,0,0,0.7)';
                    ctx.fillRect(teammate.x - 32, groundY - 58, 64, 10);
                    ctx.fillStyle = '#00ff00';
                    ctx.fillRect(teammate.x - 32, groundY - 58, 64 * progress, 10);
                    ctx.strokeStyle = '#00ff00';
                    ctx.lineWidth = 1;
                    ctx.strokeRect(teammate.x - 32, groundY - 58, 64, 10);
                }
                return;
            }

            // 长阴影
            var shadowGradient = ctx.createRadialGradient(teammate.x, groundY + 8, 3, teammate.x, groundY + 18, 35);
            shadowGradient.addColorStop(0, 'rgba(0,0,0,0.45)');
            shadowGradient.addColorStop(1, 'rgba(0,0,0,0)');
            ctx.fillStyle = shadowGradient;
            ctx.beginPath();
            ctx.ellipse(teammate.x, groundY + 12, 25, 12, 0, 0, Math.PI * 2);
            ctx.fill();

            // 身体 (蓝色衬衫区分)
            ctx.fillStyle = '#c8d0e8';
            ctx.beginPath();
            ctx.ellipse(teammate.x, groundY - charHeight * 0.38, 15, 21, 0, 0, Math.PI * 2);
            ctx.fill();

            // 身体阴影
            ctx.fillStyle = '#a8b0c8';
            ctx.beginPath();
            ctx.ellipse(teammate.x + 4, groundY - charHeight * 0.35, 10, 16, 0.3, 0, Math.PI * 2);
            ctx.fill();

            // 蓝领带
            ctx.fillStyle = teammate.tieColor || '#4444ff';
            ctx.beginPath();
            ctx.moveTo(teammate.x, groundY - charHeight * 0.58);
            ctx.lineTo(teammate.x - 6, groundY - charHeight * 0.18);
            ctx.lineTo(teammate.x, groundY - charHeight * 0.22);
            ctx.lineTo(teammate.x + 6, groundY - charHeight * 0.18);
            ctx.closePath();
            ctx.fill();

            // 领带结
            ctx.fillStyle = '#3333aa';
            ctx.beginPath();
            ctx.arc(teammate.x, groundY - charHeight * 0.56, 4, 0, Math.PI * 2);
            ctx.fill();

            // 头
            ctx.fillStyle = '#ffe0c0';
            ctx.beginPath();
            ctx.arc(teammate.x, groundY - charHeight * 0.74, 13, 0, Math.PI * 2);
            ctx.fill();

            // 头发
            ctx.fillStyle = '#444';
            ctx.beginPath();
            ctx.ellipse(teammate.x, groundY - charHeight * 0.84, 11, 7, 0, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.arc(teammate.x - 5, groundY - charHeight * 0.74, 2.5, 0, Math.PI * 2);
            ctx.arc(teammate.x + 5, groundY - charHeight * 0.74, 2.5, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛高光
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(teammate.x - 4, groundY - charHeight * 0.75, 1, 0, Math.PI * 2);
            ctx.arc(teammate.x + 6, groundY - charHeight * 0.75, 1, 0, Math.PI * 2);
            ctx.fill();
        },

        _renderLoot3D: function(ctx, loot) {
            var yScale = this.yScale;
            var groundY = loot.y * yScale;
            var size = 22 * loot.scale;
            var bobOffset = Math.sin(loot.bobPhase) * 4;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.25)';
            ctx.beginPath();
            ctx.ellipse(loot.x, groundY + 6, 12, 5, 0, 0, Math.PI * 2);
            ctx.fill();

            if (loot.beingSucked) {
                ctx.shadowColor = '#FFD700';
                ctx.shadowBlur = 20;
                // 吸取时添加光线效果
                ctx.strokeStyle = 'rgba(255,215,0,0.3)';
                ctx.lineWidth = 2;
                ctx.beginPath();
                ctx.moveTo(loot.x, groundY - size - 5 + bobOffset);
                ctx.lineTo(Player.x, Player.y * yScale);
                ctx.stroke();
            }

            var sprite = LootManager.sprite;
            if (sprite) {
                ctx.drawImage(sprite, loot.x - size/2, groundY - size - 12 + bobOffset, size, size);
            } else {
                ctx.fillStyle = '#FFD700';
                ctx.beginPath();
                ctx.arc(loot.x, groundY - size/2 - 12 + bobOffset, size/2, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.shadowBlur = 0;
        },

        _renderProjectiles3D: function(ctx) {
            var yScale = this.yScale;
            var projectiles = ProjectileManager.projectiles;
            var sprite = ProjectileManager.sprite;

            for (var i = 0; i < projectiles.length; i++) {
                var p = projectiles[i];
                var screenY = p.y * yScale;

                if (sprite) {
                    ctx.drawImage(sprite, p.x - 6, screenY - 12, 12, 12);
                } else {
                    ctx.fillStyle = '#00ff00';
                    ctx.beginPath();
                    ctx.arc(p.x, screenY - 6, 5, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
        },

        _renderParticles3D: function(ctx) {
            var yScale = this.yScale;
            var particles = ParticleSystem.particles;

            for (var i = 0; i < particles.length; i++) {
                var p = particles[i];
                var alpha = p.life / p.maxLife;
                var screenY = p.y * yScale;

                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, screenY, p.size * alpha, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.globalAlpha = 1;
        },

        _renderKPIProjectiles3D: function(ctx) {
            var yScale = this.yScale;
            var projectiles = KPIProjectileManager.projectiles;

            ctx.font = 'bold 14px "Courier New"';
            ctx.textAlign = 'center';

            for (var i = 0; i < projectiles.length; i++) {
                var p = projectiles[i];
                var screenY = p.y * yScale;

                ctx.fillStyle = '#ff4444';
                ctx.fillRect(p.x - 25, screenY - 18, 50, 20);
                ctx.strokeStyle = '#fff';
                ctx.lineWidth = 1;
                ctx.strokeRect(p.x - 25, screenY - 18, 50, 20);
                ctx.fillStyle = '#fff';
                ctx.fillText(p.text, p.x, screenY - 5);
            }
        },

        _renderOverheadUI: function(ctx) {
            var yScale = this.yScale;

            // 玩家
            var py = Player.y * yScale - 85;
            this._drawNameTag(ctx, Player.x, py, 'YOU', '#00ff00');
            this._drawHPBar(ctx, Player.x, py + 15, Player.hp, Player.maxHp);

            // 队友
            var teammates = TeammateManager.getAll();
            for (var i = 0; i < teammates.length; i++) {
                var t = teammates[i];
                if (t.state === 'dead' || t.state === 'reviving') continue;
                var ty = t.y * yScale - 80;
                this._drawNameTag(ctx, t.x, ty, t.name, '#4488ff');
                this._drawHPBar(ctx, t.x, ty + 15, t.hp, t.maxHp);
            }
        },

        _drawNameTag: function(ctx, x, y, name, color) {
            ctx.font = 'bold 11px "Courier New"';
            var textWidth = ctx.measureText(name).width + 8;

            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(x - textWidth/2, y - 7, textWidth, 14);

            ctx.fillStyle = color;
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText(name, x, y);
        },

        _drawHPBar: function(ctx, x, y, hp, maxHp) {
            var barWidth = 36;
            var barHeight = 4;

            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(x - barWidth/2 - 1, y - 1, barWidth + 2, barHeight + 2);

            var hpPercent = hp / maxHp;
            ctx.fillStyle = hpPercent > 0.5 ? '#00ff00' : (hpPercent > 0.25 ? '#ffff00' : '#ff0000');
            ctx.fillRect(x - barWidth/2, y, barWidth * hpPercent, barHeight);
        },

        _renderChatBubbles3D: function(ctx) {
            var yScale = this.yScale;
            var bubbles = ChatBubbleSystem.bubbles;

            for (var i = 0; i < bubbles.length; i++) {
                var bubble = bubbles[i];
                var e = bubble.entity;
                var alpha = Math.min(1, bubble.lifetime / 0.5);

                var screenY = e.y * yScale - 95;

                ctx.globalAlpha = alpha;
                ctx.font = '11px "Courier New"';
                var textWidth = ctx.measureText(bubble.text).width + 12;

                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                ctx.beginPath();
                ctx.roundRect(e.x - textWidth/2, screenY - 10, textWidth, 20, 5);
                ctx.fill();

                ctx.fillStyle = '#333';
                ctx.textAlign = 'center';
                ctx.fillText(bubble.text, e.x, screenY + 3);

                ctx.globalAlpha = 1;
            }
        },

        _renderFlashlight3D: function(ctx) {
            var yScale = this.yScale;
            var playerScreenY = Player.y * yScale;

            var lightCanvas = document.createElement('canvas');
            lightCanvas.width = CONFIG.CANVAS.WIDTH;
            lightCanvas.height = CONFIG.CANVAS.HEIGHT;
            var lightCtx = lightCanvas.getContext('2d');

            // 更暗的阴影效果，营造紧张氛围
            lightCtx.fillStyle = 'rgba(0,0,0,0.7)';
            lightCtx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

            var radius = this.lightRadius + this.lightFlickerIntensity;
            var radiusY = radius * 0.65; // 椭圆形光照

            lightCtx.globalCompositeOperation = 'destination-out';
            
            // 主光源
            var gradient = lightCtx.createRadialGradient(
                Player.x, playerScreenY, 0, 
                Player.x, playerScreenY, radius
            );
            gradient.addColorStop(0, 'rgba(255,255,255,1)');
            gradient.addColorStop(0.4, 'rgba(255,255,255,0.9)');
            gradient.addColorStop(0.7, 'rgba(255,255,255,0.5)');
            gradient.addColorStop(1, 'rgba(255,255,255,0)');

            lightCtx.fillStyle = gradient;
            lightCtx.beginPath();
            lightCtx.ellipse(Player.x, playerScreenY, radius, radiusY, 0, 0, Math.PI * 2);
            lightCtx.fill();

            // 队友周围也有微弱光源
            var teammates = TeammateManager.getAll();
            for (var i = 0; i < teammates.length; i++) {
                var t = teammates[i];
                if (t.state === 'dead' || t.state === 'reviving') continue;
                
                var tScreenY = t.y * yScale;
                var tRadius = 80;
                
                var tGradient = lightCtx.createRadialGradient(
                    t.x, tScreenY, 0,
                    t.x, tScreenY, tRadius
                );
                tGradient.addColorStop(0, 'rgba(255,255,255,0.5)');
                tGradient.addColorStop(1, 'rgba(255,255,255,0)');
                
                lightCtx.fillStyle = tGradient;
                lightCtx.beginPath();
                lightCtx.ellipse(t.x, tScreenY, tRadius, tRadius * 0.6, 0, 0, Math.PI * 2);
                lightCtx.fill();
            }

            ctx.drawImage(lightCanvas, 0, 0);

            // 边缘渐变效果
            var edgeGrad = ctx.createRadialGradient(
                CONFIG.CANVAS.WIDTH / 2, CONFIG.CANVAS.HEIGHT / 2, 200,
                CONFIG.CANVAS.WIDTH / 2, CONFIG.CANVAS.HEIGHT / 2, 700
            );
            edgeGrad.addColorStop(0, 'rgba(0,0,0,0)');
            edgeGrad.addColorStop(1, 'rgba(0,0,0,0.3)');
            ctx.fillStyle = edgeGrad;
            ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);
        }
    };

})();
