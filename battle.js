/**
 * =========================================================
 * 打工魂：阴间电梯 - 战斗场景封装
 * =========================================================
 * 封装原有的战斗逻辑，作为独立场景
 */

(function() {
    'use strict';

    window.BattleScene = {
        isActive: false,
        isCoopMode: false,  // 是否为多人模式（实际是人机）

        /**
         * 初始化战斗场景
         */
        init: function() {
            console.log('[BattleScene] 战斗场景准备就绪');
        },

        /**
         * 进入战斗场景
         */
        enter: function() {
            this.isActive = true;
            
            // 显示战斗UI
            var uiBase = document.getElementById('ui-layer-base');
            var uiGame = document.getElementById('ui-layer-game');
            var joystick = document.getElementById('joystick-zone');
            
            if (uiBase) uiBase.classList.remove('hidden');
            if (uiGame) uiGame.classList.remove('hidden');
            if (joystick) joystick.classList.remove('hidden');
            
            // 隐藏大厅UI
            var lobbyUI = document.getElementById('lobby-ui');
            if (lobbyUI) lobbyUI.classList.add('hidden');

            // 隐藏战斗中的世界聊天框（包括战斗和大厅的）
            var worldChat = document.getElementById('world-chat-container');
            if (worldChat) worldChat.classList.add('hidden');
            var lobbyChat = document.getElementById('lobby-chat-container');
            if (lobbyChat) lobbyChat.classList.add('hidden');
            
            // 隐藏玩家头像按钮
            var avatarBtn = document.getElementById('player-avatar-btn');
            if (avatarBtn) avatarBtn.classList.add('hidden');
            
            // 隐藏所有教学UI元素，确保不阻挡输入
            if (window.HRBot) HRBot.hide();
            if (window.GuideOverlay) GuideOverlay.hide();
            var hrbotContainer = document.getElementById('hrbot-container');
            if (hrbotContainer) hrbotContainer.classList.add('hidden');
            var guideOverlay = document.getElementById('guide-overlay');
            if (guideOverlay) guideOverlay.classList.add('hidden');
            
            // 显示临时背包（战斗中可见）
            var tempInv = document.getElementById('temp-inventory');
            if (tempInv) tempInv.classList.remove('hidden');

            // 重置并开始游戏
            Game.startGame();

            console.log('[BattleScene] 进入战斗, 多人模式:', this.isCoopMode);
        },

        /**
         * 离开战斗场景
         */
        exit: function() {
            this.isActive = false;
            
            // 隐藏战斗UI
            var uiBase = document.getElementById('ui-layer-base');
            var joystick = document.getElementById('joystick-zone');
            var settlement = document.getElementById('settlement-screen');
            var gameover = document.getElementById('gameover-screen');
            
            if (uiBase) uiBase.classList.add('hidden');
            if (joystick) joystick.classList.add('hidden');
            if (settlement) settlement.classList.add('hidden');
            if (gameover) gameover.classList.add('hidden');

            // 显示世界聊天框（大厅的）
            var worldChat = document.getElementById('world-chat-container');
            if (worldChat) worldChat.classList.remove('hidden');
            var lobbyChat = document.getElementById('lobby-chat-container');
            if (lobbyChat) lobbyChat.classList.remove('hidden');
            
            // 隐藏临时背包（离开战斗时隐藏）
            var tempInv = document.getElementById('temp-inventory');
            if (tempInv) tempInv.classList.add('hidden');
            
            // 隐藏搜刮指示器
            var scavengeInd = document.getElementById('scavenge-indicator');
            if (scavengeInd) scavengeInd.classList.add('hidden');

            // 重置标记
            Game.isTutorialBattle = false;
            this.isCoopMode = false;

            console.log('[BattleScene] 离开战斗');
        },

        /**
         * 更新战斗
         */
        update: function(dt) {
            if (!this.isActive) return;
            
            // 检查游戏状态
            if (Game.state === 'playing') {
                Game.update(dt);
            }
        },

        /**
         * 渲染战斗
         */
        render: function(ctx) {
            Game.render();
        },

        /**
         * 返回大厅
         */
        returnToLobby: function() {
            console.log('[BattleScene] 返回大厅 - 当前楼层:', Game.floor, '金币:', Game.gold);
            
            var battleFloor = Game.floor;
            var battleGold = Game.gold;
            
            if (window.LobbyScene) {
                LobbyScene.syncGold(battleGold);
            }

            if (window.TutorialManager && !TutorialManager.isCompleted()) {
                console.log('[BattleScene] 调用教程检查，楼层:', battleFloor, '金币:', battleGold);
                TutorialManager.checkBattleComplete(battleFloor, battleGold);
            }

            SceneManager.switchTo('lobby');
        },

        /**
         * 设置多人模式
         */
        setCoopMode: function(enabled) {
            this.isCoopMode = enabled;
        }
    };

})();


