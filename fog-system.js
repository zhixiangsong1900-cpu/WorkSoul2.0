/**
 * =========================================================
 * 打工魂：阴间电梯 - 战争迷雾系统 (Fog of War)
 * =========================================================
 * 阶段5: 基于网格的视野系统，未探索区域全黑
 */

(function() {
    'use strict';

    // 可见性状态
    var VisibilityState = {
        UNEXPLORED: 0,  // 未探索（完全黑暗）
        EXPLORED: 1,    // 已探索但视野外（变暗）
        VISIBLE: 2      // 当前可见
    };

    window.FogSystem = {
        // 可见性网格
        visibility: [],
        
        // 网格尺寸
        width: 0,
        height: 0,
        
        // 配置
        visionRadius: 8,        // 视野半径（格子数）
        exploredAlpha: 0.15,    // 已探索区域暗度（轻微变暗）
        unexploredAlpha: 0.35,  // 未探索区域暗度（适度变暗，不全黑）
        
        // 渲染缓存
        fogCanvas: null,
        fogCtx: null,
        needsUpdate: true,

        /**
         * 初始化迷雾系统
         */
        init: function(gridWidth, gridHeight) {
            this.width = gridWidth;
            this.height = gridHeight;
            
            // 从配置读取参数
            if (CONFIG.FOG) {
                this.visionRadius = CONFIG.FOG.VISION_RADIUS || 8;
                this.exploredAlpha = CONFIG.FOG.EXPLORED_ALPHA || 0.5;
                this.unexploredAlpha = CONFIG.FOG.UNEXPLORED_ALPHA || 1.0;
            }
            
            // 初始化可见性数组
            this.visibility = [];
            for (var y = 0; y < gridHeight; y++) {
                this.visibility[y] = [];
                for (var x = 0; x < gridWidth; x++) {
                    this.visibility[y][x] = VisibilityState.UNEXPLORED;
                }
            }
            
            // 创建离屏Canvas用于渲染迷雾
            this.fogCanvas = document.createElement('canvas');
            this.fogCanvas.width = CONFIG.CANVAS.WIDTH;
            this.fogCanvas.height = CONFIG.CANVAS.HEIGHT;
            this.fogCtx = this.fogCanvas.getContext('2d');
            
            this.needsUpdate = true;
            
            console.log('[FogSystem] 初始化完成: ' + gridWidth + 'x' + gridHeight);
        },

        /**
         * 更新可见性（以玩家位置为中心）
         */
        update: function(playerX, playerY) {
            if (!window.GridSystem) return;
            
            var playerGrid = GridSystem.worldToGrid(playerX, playerY);
            var radius = this.visionRadius;
            
            // 重置当前可见为已探索
            for (var y = 0; y < this.height; y++) {
                for (var x = 0; x < this.width; x++) {
                    if (this.visibility[y][x] === VisibilityState.VISIBLE) {
                        this.visibility[y][x] = VisibilityState.EXPLORED;
                    }
                }
            }
            
            // 从玩家位置进行射线投射
            var numRays = 360; // 360度，每度一条射线
            var maxDist = radius;
            
            for (var i = 0; i < numRays; i++) {
                var angle = (i / numRays) * Math.PI * 2;
                this._castRay(playerGrid.x, playerGrid.y, angle, maxDist);
            }
            
            // 确保玩家所在格子可见
            this._setVisible(playerGrid.x, playerGrid.y);
            
            this.needsUpdate = true;
        },

        /**
         * 射线投射
         */
        _castRay: function(startX, startY, angle, maxDist) {
            var dx = Math.cos(angle);
            var dy = Math.sin(angle);
            
            for (var dist = 0; dist <= maxDist; dist += 0.5) {
                var x = Math.floor(startX + dx * dist);
                var y = Math.floor(startY + dy * dist);
                
                // 检查边界
                if (x < 0 || x >= this.width || y < 0 || y >= this.height) {
                    break;
                }
                
                // 标记为可见
                this._setVisible(x, y);
                
                // 检查是否被墙阻挡
                if (window.GridSystem && GridSystem.blocksLineOfSight(x, y)) {
                    break; // 射线被阻挡，停止
                }
            }
        },

        /**
         * 设置格子为可见
         */
        _setVisible: function(gridX, gridY) {
            if (gridX >= 0 && gridX < this.width && gridY >= 0 && gridY < this.height) {
                this.visibility[gridY][gridX] = VisibilityState.VISIBLE;
            }
        },

        /**
         * 检查格子是否可见
         */
        isVisible: function(gridX, gridY) {
            if (gridX < 0 || gridX >= this.width || gridY < 0 || gridY >= this.height) {
                return false;
            }
            return this.visibility[gridY][gridX] === VisibilityState.VISIBLE;
        },

        /**
         * 检查格子是否已探索
         */
        isExplored: function(gridX, gridY) {
            if (gridX < 0 || gridX >= this.width || gridY < 0 || gridY >= this.height) {
                return false;
            }
            return this.visibility[gridY][gridX] !== VisibilityState.UNEXPLORED;
        },

        /**
         * 检查世界坐标是否可见
         */
        isVisibleAt: function(worldX, worldY) {
            if (!window.GridSystem) return true;
            var grid = GridSystem.worldToGrid(worldX, worldY);
            return this.isVisible(grid.x, grid.y);
        },

        /**
         * 渲染迷雾
         */
        render: function(ctx, yScale) {
            if (!window.GridSystem) return;
            
            yScale = yScale || 1;
            var cellSize = GridSystem.CELL_SIZE;
            
            // 如果需要更新，重新绘制迷雾到离屏Canvas
            if (this.needsUpdate) {
                this._updateFogCanvas(yScale);
                this.needsUpdate = false;
            }
            
            // 将迷雾Canvas绘制到主Canvas
            ctx.drawImage(this.fogCanvas, 0, 0);
        },

        /**
         * 更新迷雾离屏Canvas
         */
        _updateFogCanvas: function(yScale) {
            var ctx = this.fogCtx;
            var cellSize = GridSystem.CELL_SIZE;
            
            // 清空
            ctx.clearRect(0, 0, this.fogCanvas.width, this.fogCanvas.height);
            
            // 遍历所有格子，使用更大的渲染单位减少锯齿
            var blockSize = 2; // 每2x2格子一起渲染
            
            for (var y = 0; y < this.height; y += blockSize) {
                for (var x = 0; x < this.width; x += blockSize) {
                    // 检查这个区块内的最低可见度
                    var minState = VisibilityState.VISIBLE;
                    for (var by = 0; by < blockSize && y + by < this.height; by++) {
                        for (var bx = 0; bx < blockSize && x + bx < this.width; bx++) {
                            var state = this.visibility[y + by][x + bx];
                            if (state < minState) minState = state;
                        }
                    }
                    
                    // 只渲染非完全可见的区块
                    if (minState === VisibilityState.VISIBLE) continue;
                    
                    var worldX = GridSystem.offsetX + x * cellSize;
                    var worldY = (GridSystem.offsetY + y * cellSize) * yScale;
                    var drawWidth = cellSize * blockSize;
                    var drawHeight = cellSize * yScale * blockSize;
                    
                    // 使用半透明蓝黑色，更有"迷雾"感
                    if (minState === VisibilityState.UNEXPLORED) {
                        ctx.fillStyle = 'rgba(10, 15, 25, ' + this.unexploredAlpha + ')';
                    } else {
                        ctx.fillStyle = 'rgba(10, 15, 25, ' + this.exploredAlpha + ')';
                    }
                    
                    ctx.fillRect(worldX, worldY, drawWidth, drawHeight);
                }
            }
            
            // 简化边缘效果
            this._softEdges(ctx, yScale);
        },

        /**
         * 边缘柔化效果 - 简化版
         */
        _softEdges: function(ctx, yScale) {
            // 简化版边缘柔化，只在玩家周围添加光晕
            if (!window.Player) return;
            
            var playerScreenY = Player.y * yScale;
            var radius = this.visionRadius * GridSystem.CELL_SIZE * 1.2;
            
            ctx.globalCompositeOperation = 'destination-out';
            
            // 玩家周围的柔和光晕
            var gradient = ctx.createRadialGradient(
                Player.x, playerScreenY, radius * 0.3,
                Player.x, playerScreenY, radius
            );
            gradient.addColorStop(0, 'rgba(255,255,255,0.8)');
            gradient.addColorStop(0.5, 'rgba(255,255,255,0.3)');
            gradient.addColorStop(1, 'rgba(255,255,255,0)');
            
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.ellipse(Player.x, playerScreenY, radius, radius * 0.6, 0, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.globalCompositeOperation = 'source-over';
        },

        /**
         * 揭示整个房间
         */
        revealRoom: function(roomId) {
            if (!window.GridSystem) return;
            
            var cells = GridSystem.getCellsByRoomId(roomId);
            for (var i = 0; i < cells.length; i++) {
                this._setVisible(cells[i].x, cells[i].y);
            }
            
            this.needsUpdate = true;
        },

        /**
         * 揭示整个地图
         */
        revealAll: function() {
            for (var y = 0; y < this.height; y++) {
                for (var x = 0; x < this.width; x++) {
                    this.visibility[y][x] = VisibilityState.VISIBLE;
                }
            }
            this.needsUpdate = true;
        },

        /**
         * 重置迷雾
         */
        reset: function() {
            for (var y = 0; y < this.height; y++) {
                for (var x = 0; x < this.width; x++) {
                    this.visibility[y][x] = VisibilityState.UNEXPLORED;
                }
            }
            this.needsUpdate = true;
        },

        /**
         * 清空
         */
        clear: function() {
            this.visibility = [];
            this.needsUpdate = true;
        }
    };

    // 导出可见性状态
    window.VisibilityState = VisibilityState;

    console.log('[FogSystem] 模块加载完成');
})();
