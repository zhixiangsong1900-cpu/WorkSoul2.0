/**
 * =========================================================
 * 打工魂：阴间电梯 - 主入口
 * =========================================================
 * 场景管理器驱动的游戏循环
 */

(function() {
    'use strict';

    var canvas, ctx;
    var lastTime = 0;

    /**
     * 初始化游戏
     */
    function init() {
        console.log('[Main] 游戏启动中...');
        
        // ========== 存档保留模式 ==========
        // 刷新不再清除存档，可通过玩家界面手动重置
        console.log('[Main] 加载已保存的存档数据...');
        // ================================================

        // 初始化画布
        canvas = document.getElementById('game-canvas');
        ctx = canvas.getContext('2d');
        canvas.width = CONFIG.CANVAS.WIDTH;
        canvas.height = CONFIG.CANVAS.HEIGHT;

        // 初始化资源
        Loader.init();

        // 初始化输入
        Input.init();

        // 初始化战斗系统（预加载）
        Game.init();
        
        // ========== 启用程序化关卡系统 ==========
        Game.useProceduralLevel = true;
        console.log('[Main] 程序化关卡系统已启用');
        // =========================================

        // 初始化UI面板系统
        StaffSystem.init();
        StaffPanel.init();
        MarketPanel.init();
        ModeSelect.init();
        GachaSystem.init();
        
        // 初始化战利品和装备系统
        LootSystem.init();
        EquipmentSystem.init();
        EquipPanel.init();
        CharacterPanel.init();
        ProfileSystem.init();
        PersonnelPanel.init();
        DepartmentPanel.init();
        WeaponSystem.init();

        // 初始化教程系统
        ButtonLock.init();
        TaskBoard.init();
        GuideOverlay.init();
        HRBot.init();
        RewardPopup.init();
        TutorialManager.init();

        // 初始化场景管理器
        SceneManager.init();

        // 绑定事件
        _bindEvents();

        // 适配屏幕
        _resizeCanvas();
        window.addEventListener('resize', _resizeCanvas);

        // 开始游戏循环
        lastTime = performance.now();
        requestAnimationFrame(gameLoop);

        console.log('[Main] 游戏初始化完成');
    }

    /**
     * 游戏主循环
     */
    function gameLoop(timestamp) {
        var dt = (timestamp - lastTime) / 1000;
        lastTime = timestamp;

        // 限制 deltaTime
        if (dt > 0.1) dt = 0.1;

        // 更新 FPS
        _updateFPS(dt);

        // 更新教程系统
        HRBot.update(dt);
        GuideOverlay.update(dt);
        TaskBoard.update(dt);

        // 更新场景
        SceneManager.update(dt);

        // 渲染场景
        SceneManager.render(ctx);

        requestAnimationFrame(gameLoop);
    }

    /**
     * FPS 计算
     */
    var fpsTimer = 0;
    var fpsCount = 0;
    var fps = 60;

    function _updateFPS(dt) {
        fpsCount++;
        fpsTimer += dt;
        if (fpsTimer >= 1) {
            fps = fpsCount;
            fpsCount = 0;
            fpsTimer = 0;
            var el = document.getElementById('fps-counter');
            if (el) el.textContent = 'FPS: ' + fps;
        }
    }

    /**
     * 屏幕适配
     */
    function _resizeCanvas() {
        var container = document.getElementById('game-container');
        var windowWidth = window.innerWidth;
        var windowHeight = window.innerHeight;

        var gameRatio = CONFIG.CANVAS.WIDTH / CONFIG.CANVAS.HEIGHT;
        var windowRatio = windowWidth / windowHeight;

        var scale = windowRatio > gameRatio ? 
            windowHeight / CONFIG.CANVAS.HEIGHT : 
            windowWidth / CONFIG.CANVAS.WIDTH;

        container.style.transform = 'translate(-50%, -50%) scale(' + scale + ')';
    }

    /**
     * 绑定UI事件
     */
    function _bindEvents() {
        // 下一层按钮
        var btnNextFloor = document.getElementById('btn-next-floor');
        if (btnNextFloor) {
            btnNextFloor.addEventListener('click', function() {
                Game.nextFloor();
            });
        }

        // 返回岗位按钮 (结算界面)
        var btnClockOut = document.getElementById('btn-clock-out');
        if (btnClockOut) {
            btnClockOut.addEventListener('click', function() {
                BattleScene.returnToLobby();
            });
        }

        // 返回岗位按钮 (游戏结束)
        var btnRestart = document.getElementById('btn-restart');
        if (btnRestart) {
            btnRestart.addEventListener('click', function() {
                BattleScene.returnToLobby();
            });
        }

        // 阻止默认手势
        document.addEventListener('touchmove', function(e) {
            e.preventDefault();
        }, { passive: false });

        document.addEventListener('dblclick', function(e) {
            e.preventDefault();
        });
    }

    // 页面加载完成后初始化
    document.addEventListener('DOMContentLoaded', init);

    // 全局错误处理
    window.onerror = function(msg, url, line, col, error) {
        console.error('[Error]', msg, 'at', url, line + ':' + col);
        if (error && error.stack) {
            console.error('[Error Stack]', error.stack);
        }
        return true;
    };
    
    // 捕获未处理的Promise错误
    window.addEventListener('unhandledrejection', function(event) {
        console.error('[Unhandled Promise]', event.reason);
    });

})();
