/**
 * =========================================================
 * 打工魂：阴间电梯 - 配置中心
 * =========================================================
 */

(function() {
    'use strict';

    window.CONFIG = {
        // 画布设置
        CANVAS: {
            WIDTH: 720,
            HEIGHT: 1280,
            BG_COLOR: '#1a1a1a'
        },

        // 电梯/游戏区域 (实际可移动范围)
        // 注意：3D模式下Y会被缩放0.55，所以实际显示高度是 HEIGHT * 0.55
        ELEVATOR: {
            X: 20,
            Y: 180,           // 逻辑Y起点，显示为 180*0.55 = 99px
            WIDTH: 680,
            HEIGHT: 1800,     // 逻辑高度，显示为 990px
            WALL_THICKNESS: 20  // 墙壁厚度
        },

        // 玩家配置
        PLAYER: {
            SPEED: 320,              // 移动速度 (像素/秒)
            SIZE: 40,                // 玩家尺寸
            HP: 100,                 // 生命值
            SCAVENGE_RADIUS: 150,    // 搜刮磁吸半径
            SCAVENGE_SPEED: 200,     // 金币吸取速度
            FIRE_RATE: 0.18,         // 射击间隔 (秒)
            BULLET_SPEED: 800,       // 子弹速度
            BULLET_DAMAGE: 25,       // 子弹伤害
            INVINCIBLE_TIME: 0.5     // 受伤无敌时间
        },

        // 敌人配置 (高压力版本：增加挑战性)
        ENEMY: {
            // 僵尸员工 (普通小怪) - 群体压制
            ZOMBIE: {
                SIZE: 36,
                SPEED: 120,           // 更快 (100->120)
                HP: 120,              // 更肉 (80->120)
                DAMAGE: 20,           // 更疼 (15->20)
                SCORE: 10,
                DROP_RATE: 0.6,
                DROP_AMOUNT: [2, 4]
            },
            // 饼图怪 (Boss) - 高威胁精英
            PIE_CHART: {
                SIZE: 100,
                SPEED: 60,            // 更快 (50->60)
                HP: 800,              // 更肉 (600->800)
                DAMAGE: 45,           // 更疼 (35->45)
                SCORE: 100,
                DROP_RATE: 1.0,
                DROP_AMOUNT: [25, 50]
            },
            // 文件怪 (快速小怪) - 骚扰型
            FILE_MONSTER: {
                SIZE: 28,
                SPEED: 180,           // 极速 (160->180)
                HP: 50,               // 稍肉 (30->50)
                DAMAGE: 12,           // 更疼 (8->12)
                SCORE: 5,
                DROP_RATE: 0.4,
                DROP_AMOUNT: [1, 2]
            }
        },

        // 游戏阶段配置 (高压版本)
        PHASES: {
            // 阶段1: 早高峰 (战斗) - 持续压力
            RUSH_HOUR: {
                DURATION: 45,              // 延长战斗时间 (30->45秒)
                SPAWN_INTERVAL: 0.8,       // 更快刷怪 (1.5->0.8秒)
                MAX_ENEMIES: 25,           // 更多敌人 (15->25)
                SPAWN_TYPES: ['ZOMBIE', 'FILE_MONSTER'],
                ELITE_SPAWN_CHANCE: 0.1    // 10%几率刷精英怪
            },
            // 阶段2: KPI检查 (拾取+威胁)
            KPI_CHECK: {
                DURATION: 25,              // 拾取时间
                SPAWN_INTERVAL: 2,         // 持续有怪 (5->2秒)
                MAX_ENEMIES: 8,            // 保持威胁 (3->8)
                LOOT_SPAWN_COUNT: 12,
                FOG_CLOSE_SPEED: 50
            },
            // 阶段3: 下班 (选择)
            CLOCK_OUT: {
                // 选择界面, 无时间限制
            }
        },

        // 楼层难度缩放 (渐进式难度提升)
        FLOOR_SCALING: {
            HP_MULTIPLIER: 1.25,           // 每层敌人血量 +25%
            DAMAGE_MULTIPLIER: 1.15,       // 每层敌人伤害 +15%
            SPEED_MULTIPLIER: 1.08,        // 每层敌人速度 +8%
            SPAWN_RATE_MULTIPLIER: 0.88,   // 每层生成间隔 -12% (更快刷新)
            MAX_ENEMIES_BONUS: 2           // 每层最大敌人数 +2
        },

        // 颜色配置
        COLORS: {
            BG: '#1a1a1a',
            FLOOR_TILE: '#252525',
            FLOOR_LINE: '#333333',
            FOG: 'rgba(0,0,0,0.85)',
            PLAYER: '#ffffff',
            PLAYER_TIE: '#ff4444',
            BULLET: '#00ff00',
            GOLD: '#FFD700',
            ENEMY_ZOMBIE: '#4a6b4a',
            ENEMY_PIE: '#ff6666',
            ENEMY_FILE: '#8888aa',
            SCAVENGE_RING: 'rgba(255,215,0,0.3)',
            DAMAGE_FLASH: 'rgba(255,0,0,0.3)'
        },

        // 粒子效果
        PARTICLES: {
            ENEMY_DEATH: {
                COUNT: 8,
                SPEED: 150,
                LIFETIME: 0.4,
                SIZE: 6
            },
            BULLET_HIT: {
                COUNT: 4,
                SPEED: 100,
                LIFETIME: 0.2,
                SIZE: 4
            },
            GOLD_PICKUP: {
                COUNT: 5,
                SPEED: 80,
                LIFETIME: 0.3,
                SIZE: 5
            }
        },

        // UI配置
        UI: {
            JOYSTICK: {
                BASE_SIZE: 180,
                STICK_SIZE: 80,
                MAX_DISTANCE: 60
            }
        },

        // 调试配置
        DEBUG: {
            SHOW_FPS: true,
            SHOW_HITBOX: false,
            SHOW_GRID: false,  // 显示网格调试信息
            INVINCIBLE: false
        },

        // 网格系统配置
        GRID: {
            CELL_SIZE: 32,      // 每个网格单元的像素大小
            MIN_ROOM_SIZE: 5,   // 最小房间尺寸（格子数）- 增大防止卡住
            MAX_ROOM_SIZE: 10,  // 最大房间尺寸（格子数）
            BSP_DEPTH: 4,       // BSP分割深度
            CORRIDOR_WIDTH: 3   // 走廊宽度（格子数）- 增大防止卡住
        },

        // 门系统配置
        DOOR: {
            HP: 100,            // 门的耐久度
            OPEN_DISTANCE: 50,  // 自动开门距离（像素）
            CLOSE_DISTANCE: 80, // 自动关门距离（像素）
            CLOSE_DELAY: 2.0    // 关门延迟（秒）
        },

        // 刷怪配置（区域触发）
        SPAWNING: {
            DORMANT_ENEMIES_PER_ROOM: 3,  // 每个房间预生成的休眠敌人数
            HORDE_DURATION: 10,           // 尸潮持续时间（秒）
            HORDE_MULTIPLIER: 3,          // 尸潮刷怪倍率
            ALARM_SPAWN_BOOST: 5          // 警报触发后额外刷怪数
        },

        // 战争迷雾配置
        FOG: {
            VISION_RADIUS: 10,      // 视野半径（格子数）
            EXPLORED_ALPHA: 0.15,   // 已探索区域暗度（轻微变暗）
            UNEXPLORED_ALPHA: 0.35  // 未探索区域暗度（适度变暗，不全黑）
        },

        // 撤离点配置
        EXTRACTION: {
            EARLY_EXIT_TAX: 0.5,        // 提前撤离扣税比例
            MAIN_CHARGE_TIME: 30,       // 主电梯充能时间（秒）
            FINAL_STAND_SPAWN_RATE: 0.5 // 最终防守战刷怪间隔
        }
    };

})();
