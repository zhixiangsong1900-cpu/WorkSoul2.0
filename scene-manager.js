/**
 * =========================================================
 * 打工魂：阴间电梯 - 场景管理器
 * =========================================================
 * 管理大厅(Lobby)和战斗(Battle)场景的切换
 */

(function() {
    'use strict';

    var SceneType = {
        LOBBY: 'lobby',
        BATTLE: 'battle',
        TRANSITION: 'transition'
    };

    window.SceneManager = {
        currentScene: null,
        targetScene: null,
        isTransitioning: false,
        transitionProgress: 0,
        transitionDuration: 1.2,
        transitionCallback: null,

        // 场景引用
        scenes: {},

        /**
         * 初始化场景管理器
         */
        init: function() {
            this.scenes = {
                lobby: window.LobbyScene,
                battle: window.BattleScene
            };

            // 默认进入大厅
            this.currentScene = SceneType.LOBBY;
            
            if (this.scenes.lobby) {
                this.scenes.lobby.init();
            }

            console.log('[SceneManager] 初始化完成，当前场景：大厅');
        },

        /**
         * 切换场景
         */
        switchTo: function(sceneName, callback) {
            if (this.isTransitioning) return;

            this.targetScene = sceneName;
            this.isTransitioning = true;
            this.transitionProgress = 0;
            this.transitionCallback = callback;

            // 播放转场音效（如果有）
            console.log('[SceneManager] 开始转场：' + this.currentScene + ' -> ' + sceneName);
        },

        /**
         * 更新
         */
        update: function(dt) {
            // 转场动画更新
            if (this.isTransitioning) {
                this.transitionProgress += dt / this.transitionDuration;

                // 转场到一半时切换实际场景
                if (this.transitionProgress >= 0.5 && this.currentScene !== this.targetScene) {
                    // 退出旧场景
                    if (this.scenes[this.currentScene] && this.scenes[this.currentScene].exit) {
                        this.scenes[this.currentScene].exit();
                    }

                    // 进入新场景
                    this.currentScene = this.targetScene;
                    if (this.scenes[this.currentScene] && this.scenes[this.currentScene].enter) {
                        this.scenes[this.currentScene].enter();
                    }
                }

                // 转场完成
                if (this.transitionProgress >= 1) {
                    this.isTransitioning = false;
                    this.transitionProgress = 1;
                    
                    if (this.transitionCallback) {
                        this.transitionCallback();
                        this.transitionCallback = null;
                    }
                }
            }

            // 更新当前场景
            if (!this.isTransitioning || this.transitionProgress < 0.5) {
                if (this.scenes[this.currentScene] && this.scenes[this.currentScene].update) {
                    this.scenes[this.currentScene].update(dt);
                }
            } else if (this.transitionProgress >= 0.5) {
                if (this.scenes[this.targetScene] && this.scenes[this.targetScene].update) {
                    this.scenes[this.targetScene].update(dt);
                }
            }
        },

        /**
         * 渲染
         */
        render: function(ctx) {
            // 渲染当前场景
            var sceneToRender = this.transitionProgress >= 0.5 ? this.targetScene : this.currentScene;
            
            if (this.scenes[sceneToRender] && this.scenes[sceneToRender].render) {
                this.scenes[sceneToRender].render(ctx);
            }

            // 渲染转场效果
            if (this.isTransitioning) {
                this._renderTransition(ctx);
            }
        },

        /**
         * 渲染电梯门转场动画
         */
        _renderTransition: function(ctx) {
            var progress = this.transitionProgress;
            var width = CONFIG.CANVAS.WIDTH;
            var height = CONFIG.CANVAS.HEIGHT;

            // 电梯门效果
            var doorWidth;
            if (progress < 0.5) {
                // 关门 (0 -> 0.5)
                doorWidth = (progress * 2) * (width / 2);
            } else {
                // 开门 (0.5 -> 1)
                doorWidth = (1 - (progress - 0.5) * 2) * (width / 2);
            }

            ctx.fillStyle = '#2a2a2a';
            
            // 左门
            ctx.fillRect(0, 0, doorWidth, height);
            
            // 右门
            ctx.fillRect(width - doorWidth, 0, doorWidth, height);

            // 门边框
            ctx.strokeStyle = '#444';
            ctx.lineWidth = 4;
            ctx.strokeRect(0, 0, doorWidth, height);
            ctx.strokeRect(width - doorWidth, 0, doorWidth, height);

            // 电梯门把手
            if (doorWidth > 20) {
                ctx.fillStyle = '#666';
                ctx.fillRect(doorWidth - 15, height / 2 - 30, 8, 60);
                ctx.fillRect(width - doorWidth + 7, height / 2 - 30, 8, 60);
            }

            // 电梯楼层指示
            if (progress > 0.3 && progress < 0.7) {
                ctx.fillStyle = '#ff0000';
                ctx.font = 'bold 48px "Courier New"';
                ctx.textAlign = 'center';
                var floorText = this.targetScene === 'battle' ? 'B1' : 'L';
                ctx.fillText(floorText, width / 2, 80);
                
                // 箭头
                ctx.fillStyle = this.targetScene === 'battle' ? '#ff0000' : '#00ff00';
                ctx.font = '36px "Courier New"';
                ctx.fillText(this.targetScene === 'battle' ? '▼' : '▲', width / 2, 130);
            }
        },

        /**
         * 获取当前场景
         */
        getCurrent: function() {
            return this.currentScene;
        },

        /**
         * 是否在大厅
         */
        isInLobby: function() {
            return this.currentScene === SceneType.LOBBY;
        },

        /**
         * 是否在战斗
         */
        isInBattle: function() {
            return this.currentScene === SceneType.BATTLE;
        }
    };

    // 导出场景类型
    window.SceneType = SceneType;

})();


