/**
 * =========================================================
 * 打工魂：阴间电梯 - 大厅场景
 * =========================================================
 * 赛博朋克办公室前台 - 职场MMO大厅
 */

(function() {
    'use strict';

    window.LobbyScene = {
        // 玩家数据（将从 localStorage 加载）
        playerData: {
            energy: 120,
            maxEnergy: 150,
            gold: 500,      // 初始金币
            diamond: 100,   // 期权/钻石
            ticket: 3,      // 猎头券
            fragments: 0    // 培训碎片
        },
        
        /**
         * 保存玩家数据
         */
        _savePlayerData: function() {
            localStorage.setItem('worksoul_player_data', JSON.stringify(this.playerData));
        },
        
        /**
         * 加载玩家数据
         */
        _loadPlayerData: function() {
            var saved = localStorage.getItem('worksoul_player_data');
            if (saved) {
                try {
                    var data = JSON.parse(saved);
                    this.playerData = Object.assign(this.playerData, data);
                } catch (e) {
                    console.warn('[LobbyScene] 加载玩家数据失败');
                }
            }
        },

        // 背景元素
        serverLights: [],
        floorTiles: null,

        // 幽灵玩家（假MMO）
        ghostPlayers: [],
        maxGhostPlayers: 5,

        // 队友NPC
        teammate: null,
        teammateBubbleTimer: 0,
        teammateBubbleText: '',

        // 动画计时器
        bannerOffset: 0,
        serverBlinkTimer: 0,

        // 聊天消息
        chatMessages: [],
        chatTimer: 0,

        /**
         * 初始化大厅
         */
        init: function() {
            // 加载玩家数据
            this._loadPlayerData();
            
            this._initServerLights();
            this._initGhostPlayers();
            this._initTeammate();
            this._initChat();
            this._bindButtonEvents();

            // 显示大厅UI
            this._showLobbyUI();
            
            // 更新资源显示
            this._updateResourceUI();

            // 检查是否需要教程
            if (!TutorialManager.isCompleted()) {
                TutorialManager.start();
            }

            console.log('[LobbyScene] 大厅初始化完成');
        },

        /**
         * 绑定按钮事件
         */
        _bindButtonEvents: function() {
            var self = this;

            // 人事按钮
            var btnChar = document.getElementById('btn-character');
            if (btnChar) {
                btnChar.addEventListener('click', function(e) {
                    e.preventDefault();
                    e.stopPropagation();
                    console.log('[Lobby] 点击人事按钮, 锁定状态:', ButtonLock.isLocked('btn-character'));
                    
                    // 如果有guide-target类，说明是教程引导中，允许点击
                    if (btnChar.classList.contains('guide-target')) {
                        console.log('[Lobby] 教程引导中，允许点击');
                        self._openCharacterPanel();
                        return;
                    }
                    
                    if (ButtonLock.isLocked('btn-character')) {
                        console.log('[Lobby] 按钮被锁定');
                        return;
                    }
                    self._openCharacterPanel();
                });
            }

            // 后勤按钮
            var btnShop = document.getElementById('btn-shop');
            if (btnShop) {
                btnShop.addEventListener('click', function(e) {
                    e.stopPropagation();
                    console.log('[Lobby] 点击后勤按钮');
                    if (ButtonLock.isLocked('btn-shop')) return;
                    self._openShopPanel();
                });
            }

            // 开始工作按钮
            var btnWork = document.getElementById('btn-start-work');
            if (btnWork) {
                btnWork.addEventListener('click', function(e) {
                    e.stopPropagation();
                    console.log('[Lobby] 点击开始工作按钮');
                    if (ButtonLock.isLocked('btn-start-work')) return;
                    self.startBattle();
                });
            }

            // 部门按钮（装备整备）
            var btnGuild = document.getElementById('btn-guild');
            if (btnGuild) {
                btnGuild.addEventListener('click', function(e) {
                    e.stopPropagation();
                    console.log('[Lobby] 点击部门按钮');
                    
                    // 教程引导中允许点击
                    if (btnGuild.classList.contains('guide-target')) {
                        self._openGuildPanel();
                        return;
                    }
                    
                    // 检查教程是否已完成或玩家已有员工（说明进度足够）
                    var hasProgress = window.StaffSystem && StaffSystem.ownedStaff.length > 0;
                    var tutorialDone = window.TutorialManager && TutorialManager.isCompleted();
                    var stepEnough = window.TutorialManager && TutorialManager.currentStep >= TutorialStep.STAFF_MANAGEMENT;
                    
                    if (tutorialDone || hasProgress || stepEnough) {
                        self._openGuildPanel();
                        return;
                    }
                    
                    if (ButtonLock.isLocked('btn-guild')) {
                        console.log('[Lobby] 部门按钮被锁定，需要先完成教程');
                        return;
                    }
                    self._openGuildPanel();
                });
            }

            // 黑市按钮
            var btnMarket = document.getElementById('btn-market');
            if (btnMarket) {
                btnMarket.addEventListener('click', function(e) {
                    e.stopPropagation();
                    console.log('[Lobby] 点击黑市按钮');
                    
                    // 如果有guide-target类，允许点击
                    if (btnMarket.classList.contains('guide-target')) {
                        self._openMarketPanel();
                        return;
                    }
                    
                    if (ButtonLock.isLocked('btn-market')) return;
                    self._openMarketPanel();
                });
            }
            
            console.log('[Lobby] 按钮事件绑定完成');
        },

        /**
         * 打开角色面板（人事部统一入口）
         */
        _openCharacterPanel: function() {
            var step = TutorialManager.currentStep;
            console.log('[Lobby] 打开人事面板，当前步骤:', step);
            
            if (step === TutorialStep.FIRST_LOBBY) {
                // 教程：首次打开人事 - 发放工牌和武器
                GuideOverlay.hide();
                HRBot.hide();
                
                // 先显示工牌
                RewardPopup.showBadge(function() {
                    // 再显示武器
                    RewardPopup.showWeapon(function() {
                        // 跳过 EQUIP_BADGE，直接到 FIRST_REAL_RUN
                        TutorialManager.playerData.hasEquippedBadge = true;
                        TutorialManager.currentStep = TutorialStep.FIRST_REAL_RUN;
                        TutorialManager._saveProgress();
                        TutorialManager._executeStep(TutorialStep.FIRST_REAL_RUN);
                    });
                });
            } else if (step === TutorialStep.STAFF_MANAGEMENT) {
                // 教程：员工管理 - 打开员工页签
                GuideOverlay.hide();
                HRBot.hide();
                if (window.PersonnelPanel) {
                    PersonnelPanel.show('staff');
                } else if (window.StaffPanel) {
                    StaffPanel.show('deploy');
                }
            } else {
                // 正常打开人事面板（统一界面）
                if (window.PersonnelPanel) {
                    PersonnelPanel.show('character');
                } else if (window.CharacterPanel) {
                    CharacterPanel.show();
                }
            }
        },

        /**
         * 打开商店面板（人才获取/抽卡）
         */
        _openShopPanel: function() {
            var step = TutorialManager.currentStep;
            
            if (step === TutorialStep.GACHA_UNLOCK) {
                // 教程：首次抽卡 - 必得队友
                GuideOverlay.hide();
                HRBot.hide();
                
                // 显示队友获得弹窗（教程模式直接给队友）
                RewardPopup.showTeammate(function() {
                    TutorialManager.completeAction('gacha_complete');
                });
            } else {
                // 打开人才获取系统
                GuideOverlay.hide();
                if (window.GachaSystem) {
                    GachaSystem.show();
                }
            }
        },

        /**
         * 打开公会面板
         */
        _openGuildPanel: function() {
            // 打开部门面板
            GuideOverlay.hide();
            if (window.DepartmentPanel) {
                DepartmentPanel.show();
            }
        },

        /**
         * 打开黑市面板
         */
        _openMarketPanel: function() {
            var step = TutorialManager.currentStep;
            
            if (step === TutorialStep.FIRST_INVESTMENT) {
                // 教程：首次投资
                GuideOverlay.hide();
                HRBot.hide();
            }
            
            // 打开黑市面板
            if (window.MarketPanel) {
                MarketPanel.show();
            }
        },

        /**
         * 进入大厅
         */
        enter: function() {
            this._showLobbyUI();
            this._refreshGhostPlayers();
            
            // 显示玩家头像按钮并更新
            var avatarBtn = document.getElementById('player-avatar-btn');
            if (avatarBtn) {
                avatarBtn.classList.remove('hidden');
            }
            if (window.ProfileSystem) {
                ProfileSystem._updateAvatarButton();
            }
            
            // 检查教程进度
            if (!TutorialManager.isCompleted()) {
                var step = TutorialManager.currentStep;
                console.log('[LobbyScene] 进入大厅，当前教程步骤:', step);
                
                // 延迟执行当前步骤（显示对话和引导）
                setTimeout(function() {
                    TutorialManager._executeStep(step);
                }, 500);
            }
            
            console.log('[LobbyScene] 进入大厅');
        },

        /**
         * 离开大厅
         */
        exit: function() {
            this._hideLobbyUI();
            console.log('[LobbyScene] 离开大厅');
        },

        /**
         * 初始化服务器灯光
         */
        _initServerLights: function() {
            this.serverLights = [];
            // 左侧服务器机柜
            for (var i = 0; i < 8; i++) {
                this.serverLights.push({
                    x: 50 + Math.random() * 60,
                    y: 200 + i * 40,
                    on: Math.random() > 0.5,
                    blinkSpeed: 0.5 + Math.random() * 2
                });
            }
            // 右侧服务器机柜
            for (var j = 0; j < 8; j++) {
                this.serverLights.push({
                    x: 610 + Math.random() * 60,
                    y: 200 + j * 40,
                    on: Math.random() > 0.5,
                    blinkSpeed: 0.5 + Math.random() * 2
                });
            }
        },

        /**
         * 初始化幽灵玩家
         */
        _initGhostPlayers: function() {
            var names = ['摸鱼王', 'Excel大师', 'PPT战神', '加班狂魔', '咖啡续命', 
                        '需求粉碎机', 'Bug制造者', '会议终结者', '摸鱼专家', '外卖达人'];
            var colors = ['#ff6b6b', '#4ecdc4', '#ffe66d', '#95e1d3', '#f38181',
                         '#aa96da', '#fcbad3', '#a8d8ea', '#ffd3b5', '#98d6a6'];

            this.ghostPlayers = [];
            for (var i = 0; i < this.maxGhostPlayers; i++) {
                this.ghostPlayers.push(this._createGhostPlayer(names, colors));
            }
        },

        _createGhostPlayer: function(names, colors) {
            return {
                x: 100 + Math.random() * 520,
                y: 500 + Math.random() * 300,
                targetX: 100 + Math.random() * 520,
                targetY: 500 + Math.random() * 300,
                name: names[Math.floor(Math.random() * names.length)],
                color: colors[Math.floor(Math.random() * colors.length)],
                scale: 0.5 + Math.random() * 0.3,
                moveTimer: Math.random() * 5,
                isMoving: false,
                direction: 1
            };
        },

        _refreshGhostPlayers: function() {
            for (var i = 0; i < this.ghostPlayers.length; i++) {
                var g = this.ghostPlayers[i];
                g.moveTimer = Math.random() * 3;
            }
        },

        /**
         * 初始化队友NPC
         */
        _initTeammate: function() {
            this.teammate = {
                x: 280,
                y: 750,
                name: '实习生小王',
                bubbleText: '',
                bubbleTimer: 0
            };
            this.teammateBubbleTimer = 3;
        },

        /**
         * 初始化聊天
         */
        _initChat: function() {
            this.chatMessages = [
                { text: '[系统] 欢迎来到阴间电梯™公司！', type: 'system' },
                { text: '[摸鱼王] 在茶水间抽到了SSR机械键盘！', type: 'player' }
            ];
            this.chatTimer = 2;
        },

        /**
         * 显示大厅UI
         */
        _showLobbyUI: function() {
            var lobbyUI = document.getElementById('lobby-ui');
            if (lobbyUI) lobbyUI.classList.remove('hidden');
            
            var battleUI = document.getElementById('ui-layer-base');
            if (battleUI) battleUI.classList.add('hidden');

            // 更新资源显示
            this._updateResourceUI();
        },

        /**
         * 隐藏大厅UI
         */
        _hideLobbyUI: function() {
            var lobbyUI = document.getElementById('lobby-ui');
            if (lobbyUI) lobbyUI.classList.add('hidden');
            
            var battleUI = document.getElementById('ui-layer-base');
            if (battleUI) battleUI.classList.remove('hidden');
        },

        /**
         * 更新资源UI
         */
        _updateResourceUI: function() {
            var energyEl = document.getElementById('lobby-energy');
            var goldEl = document.getElementById('lobby-gold');
            var premiumEl = document.getElementById('lobby-premium');

            if (energyEl) energyEl.textContent = this.playerData.energy + '/' + this.playerData.maxEnergy;
            if (goldEl) goldEl.textContent = this.playerData.gold;
            if (premiumEl) premiumEl.textContent = this.playerData.diamond;
        },

        /**
         * 更新
         */
        update: function(dt) {
            // 更新横幅滚动
            this.bannerOffset += dt * 30;
            if (this.bannerOffset > 200) this.bannerOffset = 0;

            // 更新服务器灯光
            this.serverBlinkTimer += dt;
            for (var i = 0; i < this.serverLights.length; i++) {
                var light = this.serverLights[i];
                if (Math.sin(this.serverBlinkTimer * light.blinkSpeed) > 0.7) {
                    light.on = !light.on;
                }
            }

            // 更新幽灵玩家
            this._updateGhostPlayers(dt);

            // 更新队友气泡
            this._updateTeammateBubble(dt);

            // 更新聊天
            this._updateChat(dt);
        },

        /**
         * 更新幽灵玩家
         */
        _updateGhostPlayers: function(dt) {
            for (var i = 0; i < this.ghostPlayers.length; i++) {
                var g = this.ghostPlayers[i];
                
                g.moveTimer -= dt;
                if (g.moveTimer <= 0) {
                    // 设置新目标
                    g.targetX = 100 + Math.random() * 520;
                    g.targetY = 500 + Math.random() * 300;
                    g.moveTimer = 3 + Math.random() * 5;
                    g.isMoving = true;
                }

                // 移动
                if (g.isMoving) {
                    var dx = g.targetX - g.x;
                    var dy = g.targetY - g.y;
                    var dist = Math.sqrt(dx * dx + dy * dy);

                    if (dist > 5) {
                        var speed = 50 * g.scale;
                        g.x += (dx / dist) * speed * dt;
                        g.y += (dy / dist) * speed * dt;
                        g.direction = dx > 0 ? 1 : -1;
                    } else {
                        g.isMoving = false;
                    }
                }
            }
        },

        /**
         * 更新队友气泡
         */
        _updateTeammateBubble: function(dt) {
            this.teammateBubbleTimer -= dt;

            if (this.teammateBubbleTimer <= 0) {
                var lines = [
                    '老板，咖啡泡好了。',
                    '今天的KPI完成了吗？',
                    '听说楼下有新人入职...',
                    '电梯又坏了...',
                    '什么时候下班啊...',
                    '要不要一起摸鱼？',
                    '需求又改了！',
                    '服务器炸了！'
                ];
                this.teammate.bubbleText = lines[Math.floor(Math.random() * lines.length)];
                this.teammate.bubbleTimer = 3;
                this.teammateBubbleTimer = 5 + Math.random() * 5;
            }

            if (this.teammate.bubbleTimer > 0) {
                this.teammate.bubbleTimer -= dt;
            }
        },

        /**
         * 更新聊天
         */
        _updateChat: function(dt) {
            this.chatTimer -= dt;

            if (this.chatTimer <= 0) {
                var messages = [
                    '[摸鱼王] 有人组队刷B3层吗？',
                    '[系统] 玩家[Excel大师]完成了紧急项目！',
                    '[PPT战神] 刚抽到传说键盘！',
                    '[加班狂魔] 这层好难啊...',
                    '[咖啡续命] 求带新人',
                    '[系统] 双倍加班费活动开启！',
                    '[Bug制造者] 又写出bug了',
                    '[会议终结者] 终于开完会了！'
                ];

                var msg = messages[Math.floor(Math.random() * messages.length)];
                var type = msg.startsWith('[系统]') ? 'system' : 'player';
                
                this.chatMessages.push({ text: msg, type: type });
                if (this.chatMessages.length > 8) {
                    this.chatMessages.shift();
                }

                this._updateChatUI();
                this.chatTimer = 3 + Math.random() * 4;
            }
        },

        /**
         * 更新聊天UI
         */
        _updateChatUI: function() {
            var chatEl = document.getElementById('lobby-chat');
            if (!chatEl) return;

            var html = '';
            for (var i = 0; i < this.chatMessages.length; i++) {
                var msg = this.chatMessages[i];
                var cls = msg.type === 'system' ? 'chat-system' : 'chat-player';
                html += '<div class="chat-msg ' + cls + '">' + this._escapeHtml(msg.text) + '</div>';
            }
            chatEl.innerHTML = html;
            chatEl.scrollTop = chatEl.scrollHeight;
        },

        /**
         * HTML 转义
         */
        _escapeHtml: function(text) {
            var div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        /**
         * 渲染
         */
        render: function(ctx) {
            // 清屏
            ctx.fillStyle = '#0a0a12';
            ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

            // 渲染背景
            this._renderBackground(ctx);

            // 渲染服务器机柜
            this._renderServers(ctx);

            // 渲染地板
            this._renderFloor(ctx);

            // 渲染幽灵玩家（远景）
            this._renderGhostPlayers(ctx);

            // 渲染队友
            this._renderTeammate(ctx);

            // 渲染玩家
            this._renderPlayer(ctx);

            // 渲染电子横幅
            this._renderBanner(ctx);

            // 渲染前台柜台
            this._renderCounter(ctx);
        },

        /**
         * 渲染背景
         */
        _renderBackground: function(ctx) {
            // 渐变背景
            var gradient = ctx.createLinearGradient(0, 0, 0, CONFIG.CANVAS.HEIGHT);
            gradient.addColorStop(0, '#0a0a15');
            gradient.addColorStop(0.3, '#101020');
            gradient.addColorStop(0.7, '#151525');
            gradient.addColorStop(1, '#0a0a12');
            ctx.fillStyle = gradient;
            ctx.fillRect(0, 0, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT);

            // 背景网格
            ctx.strokeStyle = 'rgba(0, 255, 100, 0.03)';
            ctx.lineWidth = 1;
            for (var x = 0; x < CONFIG.CANVAS.WIDTH; x += 40) {
                ctx.beginPath();
                ctx.moveTo(x, 0);
                ctx.lineTo(x, CONFIG.CANVAS.HEIGHT);
                ctx.stroke();
            }
            for (var y = 0; y < CONFIG.CANVAS.HEIGHT; y += 40) {
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(CONFIG.CANVAS.WIDTH, y);
                ctx.stroke();
            }
        },

        /**
         * 渲染服务器机柜
         */
        _renderServers: function(ctx) {
            // 左侧机柜
            ctx.fillStyle = '#1a1a2a';
            ctx.fillRect(30, 180, 100, 350);
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 2;
            ctx.strokeRect(30, 180, 100, 350);

            // 右侧机柜
            ctx.fillRect(590, 180, 100, 350);
            ctx.strokeRect(590, 180, 100, 350);

            // 服务器灯
            for (var i = 0; i < this.serverLights.length; i++) {
                var light = this.serverLights[i];
                if (light.on) {
                    ctx.shadowColor = '#00ff00';
                    ctx.shadowBlur = 8;
                    ctx.fillStyle = '#00ff00';
                } else {
                    ctx.shadowBlur = 0;
                    ctx.fillStyle = '#333';
                }
                ctx.beginPath();
                ctx.arc(light.x, light.y, 4, 0, Math.PI * 2);
                ctx.fill();
            }
            ctx.shadowBlur = 0;

            // 机柜标签
            ctx.fillStyle = '#00ff00';
            ctx.font = '10px "Courier New"';
            ctx.fillText('SERVER-A', 45, 200);
            ctx.fillText('SERVER-B', 605, 200);
        },

        /**
         * 渲染地板
         */
        _renderFloor: function(ctx) {
            var startY = 550;
            
            // 瓷砖地板
            ctx.fillStyle = '#252535';
            ctx.fillRect(0, startY, CONFIG.CANVAS.WIDTH, CONFIG.CANVAS.HEIGHT - startY);

            // 瓷砖纹理
            var tileSize = 60;
            for (var row = 0; row < 15; row++) {
                for (var col = 0; col < 15; col++) {
                    var tx = col * tileSize - 20;
                    var ty = startY + row * tileSize * 0.5;
                    
                    if ((row + col) % 2 === 0) {
                        ctx.fillStyle = 'rgba(40, 40, 60, 0.5)';
                    } else {
                        ctx.fillStyle = 'rgba(30, 30, 50, 0.5)';
                    }
                    ctx.fillRect(tx, ty, tileSize - 2, tileSize * 0.5 - 2);
                }
            }

            // 反光效果
            var reflectGrad = ctx.createLinearGradient(0, startY, 0, startY + 200);
            reflectGrad.addColorStop(0, 'rgba(100, 150, 255, 0.1)');
            reflectGrad.addColorStop(1, 'rgba(0, 0, 0, 0)');
            ctx.fillStyle = reflectGrad;
            ctx.fillRect(0, startY, CONFIG.CANVAS.WIDTH, 200);
        },

        /**
         * 渲染幽灵玩家
         */
        _renderGhostPlayers: function(ctx) {
            // 按Y排序
            var sorted = this.ghostPlayers.slice().sort(function(a, b) {
                return a.y - b.y;
            });

            for (var i = 0; i < sorted.length; i++) {
                var g = sorted[i];
                var scale = g.scale;

                ctx.save();
                ctx.globalAlpha = 0.6;
                ctx.translate(g.x, g.y);
                ctx.scale(g.direction * scale, scale);

                // 阴影
                ctx.fillStyle = 'rgba(0,0,0,0.3)';
                ctx.beginPath();
                ctx.ellipse(0, 25, 20, 8, 0, 0, Math.PI * 2);
                ctx.fill();

                // 身体
                ctx.fillStyle = g.color;
                ctx.beginPath();
                ctx.ellipse(0, 0, 15, 20, 0, 0, Math.PI * 2);
                ctx.fill();

                // 头
                ctx.fillStyle = '#ffe0c0';
                ctx.beginPath();
                ctx.arc(0, -30, 12, 0, Math.PI * 2);
                ctx.fill();

                ctx.restore();

                // 名字
                ctx.globalAlpha = 0.5;
                ctx.fillStyle = '#888';
                ctx.font = (10 * scale) + 'px "Courier New"';
                ctx.textAlign = 'center';
                ctx.fillText(g.name, g.x, g.y - 50 * scale);
                ctx.globalAlpha = 1;
            }
        },

        /**
         * 渲染队友
         */
        _renderTeammate: function(ctx) {
            var t = this.teammate;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(t.x, t.y + 35, 25, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // 身体（蓝色衬衫）
            ctx.fillStyle = '#6688cc';
            ctx.beginPath();
            ctx.ellipse(t.x, t.y, 20, 28, 0, 0, Math.PI * 2);
            ctx.fill();

            // 领带
            ctx.fillStyle = '#4444aa';
            ctx.beginPath();
            ctx.moveTo(t.x, t.y - 15);
            ctx.lineTo(t.x - 8, t.y + 25);
            ctx.lineTo(t.x + 8, t.y + 25);
            ctx.closePath();
            ctx.fill();

            // 头
            ctx.fillStyle = '#ffe0c0';
            ctx.beginPath();
            ctx.arc(t.x, t.y - 38, 18, 0, Math.PI * 2);
            ctx.fill();

            // 头发
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.ellipse(t.x, t.y - 52, 15, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.arc(t.x - 6, t.y - 38, 3, 0, Math.PI * 2);
            ctx.arc(t.x + 6, t.y - 38, 3, 0, Math.PI * 2);
            ctx.fill();

            // 名字标签
            ctx.fillStyle = 'rgba(0,0,0,0.6)';
            ctx.fillRect(t.x - 40, t.y - 75, 80, 16);
            ctx.fillStyle = '#4488ff';
            ctx.font = '11px "Courier New"';
            ctx.textAlign = 'center';
            ctx.fillText(t.name, t.x, t.y - 63);

            // 气泡
            if (t.bubbleTimer > 0) {
                var bubbleAlpha = Math.min(1, t.bubbleTimer);
                ctx.globalAlpha = bubbleAlpha;

                var text = t.bubbleText;
                ctx.font = '12px "Courier New"';
                var textWidth = ctx.measureText(text).width + 16;

                // 气泡背景
                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                this._roundRect(ctx, t.x - textWidth/2, t.y - 105, textWidth, 24, 8);
                ctx.fill();

                // 气泡尖角
                ctx.beginPath();
                ctx.moveTo(t.x - 8, t.y - 81);
                ctx.lineTo(t.x, t.y - 73);
                ctx.lineTo(t.x + 8, t.y - 81);
                ctx.closePath();
                ctx.fill();

                // 文字
                ctx.fillStyle = '#333';
                ctx.textAlign = 'center';
                ctx.fillText(text, t.x, t.y - 89);

                ctx.globalAlpha = 1;
            }
        },

        /**
         * 渲染玩家
         */
        _renderPlayer: function(ctx) {
            var px = 360;
            var py = 820;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.5)';
            ctx.beginPath();
            ctx.ellipse(px, py + 45, 35, 14, 0, 0, Math.PI * 2);
            ctx.fill();

            // 身体
            ctx.fillStyle = '#f0f0f0';
            ctx.beginPath();
            ctx.ellipse(px, py, 28, 38, 0, 0, Math.PI * 2);
            ctx.fill();

            // 身体阴影
            ctx.fillStyle = '#d0d0d0';
            ctx.beginPath();
            ctx.ellipse(px + 8, py + 5, 18, 28, 0.3, 0, Math.PI * 2);
            ctx.fill();

            // 领带
            ctx.fillStyle = '#cc3333';
            ctx.beginPath();
            ctx.moveTo(px, py - 20);
            ctx.lineTo(px - 12, py + 35);
            ctx.lineTo(px, py + 25);
            ctx.lineTo(px + 12, py + 35);
            ctx.closePath();
            ctx.fill();

            // 头
            ctx.fillStyle = '#ffe0c0';
            ctx.beginPath();
            ctx.arc(px, py - 50, 25, 0, Math.PI * 2);
            ctx.fill();

            // 头发
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.ellipse(px, py - 68, 22, 14, 0, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.arc(px - 9, py - 50, 4, 0, Math.PI * 2);
            ctx.arc(px + 9, py - 50, 4, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛高光
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(px - 8, py - 51, 1.5, 0, Math.PI * 2);
            ctx.arc(px + 10, py - 51, 1.5, 0, Math.PI * 2);
            ctx.fill();

            // 名字标签
            ctx.fillStyle = 'rgba(0,100,0,0.8)';
            ctx.fillRect(px - 30, py - 95, 60, 18);
            ctx.fillStyle = '#00ff00';
            ctx.font = 'bold 12px "Courier New"';
            ctx.textAlign = 'center';
            ctx.fillText('YOU', px, py - 81);
        },

        /**
         * 渲染电子横幅
         */
        _renderBanner: function(ctx) {
            var bannerY = 150;
            
            // 横幅背景
            ctx.fillStyle = '#1a0a0a';
            ctx.fillRect(140, bannerY, 440, 35);
            ctx.strokeStyle = '#ff3333';
            ctx.lineWidth = 2;
            ctx.strokeRect(140, bannerY, 440, 35);

            // 滚动文字
            ctx.save();
            ctx.beginPath();
            ctx.rect(142, bannerY + 2, 436, 31);
            ctx.clip();

            var text = '★ 狼性文化 ★ 今日不努力，明日住公司 ★ 加班是一种态度 ★ 不加班就是不敬业 ★';
            ctx.fillStyle = '#ff4444';
            ctx.font = 'bold 16px "Courier New"';
            ctx.textAlign = 'left';
            
            var textWidth = ctx.measureText(text).width;
            var x = 150 - this.bannerOffset;
            
            ctx.fillText(text, x, bannerY + 24);
            ctx.fillText(text, x + textWidth + 50, bannerY + 24);

            ctx.restore();
        },

        /**
         * 渲染前台柜台
         */
        _renderCounter: function(ctx) {
            // 柜台主体
            ctx.fillStyle = '#3a3a4a';
            ctx.fillRect(150, 950, 420, 60);

            // 柜台顶面
            ctx.fillStyle = '#4a4a5a';
            ctx.beginPath();
            ctx.moveTo(150, 950);
            ctx.lineTo(180, 920);
            ctx.lineTo(540, 920);
            ctx.lineTo(570, 950);
            ctx.closePath();
            ctx.fill();

            // 柜台装饰
            ctx.strokeStyle = '#666';
            ctx.lineWidth = 2;
            ctx.strokeRect(152, 952, 416, 56);

            // 公司LOGO
            ctx.fillStyle = '#ff0000';
            ctx.font = 'bold 14px "Courier New"';
            ctx.textAlign = 'center';
            ctx.fillText('阴间电梯™ 集团', 360, 985);
            
            ctx.fillStyle = '#888';
            ctx.font = '10px "Courier New"';
            ctx.fillText('HELL ELEVATOR CORP.', 360, 1000);
        },

        /**
         * 圆角矩形
         */
        _roundRect: function(ctx, x, y, width, height, radius) {
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.lineTo(x + width - radius, y);
            ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
            ctx.lineTo(x + width, y + height - radius);
            ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
            ctx.lineTo(x + radius, y + height);
            ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
            ctx.lineTo(x, y + radius);
            ctx.quadraticCurveTo(x, y, x + radius, y);
            ctx.closePath();
        },

        /**
         * 开始战斗
         */
        startBattle: function() {
            if (this.playerData.energy < 5) {
                HRBot.speak('精力不足。请补充咖啡后再来。');
                return;
            }

            this.playerData.energy -= 5;
            this._updateResourceUI();

            // 隐藏教程UI
            GuideOverlay.hide();
            HRBot.hide();

            // 检查是否需要显示模式选择
            if (window.ModeSelect && ModeSelect.isUnlocked) {
                ModeSelect.show();
            } else {
                SceneManager.switchTo('battle');
            }
        },

        /**
         * 同步金币到大厅
         */
        syncGold: function(goldFromBattle) {
            this.playerData.gold += goldFromBattle;
            this._savePlayerData();
            this._updateResourceUI();
            console.log('[LobbyScene] 同步金币:', goldFromBattle, '总计:', this.playerData.gold);
        },
        
        /**
         * 消费金币
         */
        spendGold: function(amount) {
            if (this.playerData.gold >= amount) {
                this.playerData.gold -= amount;
                this._savePlayerData();
                this._updateResourceUI();
                return true;
            }
            return false;
        },
        
        /**
         * 获取当前金币
         */
        getGold: function() {
            return this.playerData.gold;
        }
    };

})();


