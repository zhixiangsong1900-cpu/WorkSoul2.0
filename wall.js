/**
 * =========================================================
 * 打工魂：阴间电梯 - 墙体实体 (3D俯视角版)
 * =========================================================
 */

(function() {
    'use strict';

    window.WallManager = {
        walls: [],
        furniture: [],
        useGridGeneration: false,  // 是否使用网格生成模式

        init: function() {
            this.walls = [];
            this.furniture = [];
            
            // 如果网格系统和关卡生成器都存在，使用新的生成方式
            if (window.GridSystem && window.LevelGenerator && this.useGridGeneration) {
                this._generateFromGrid();
            } else {
                // 使用传统的电梯墙生成
                this._generateElevatorWalls();
                this._addOfficeFurniture();
            }
        },

        /**
         * 启用/禁用网格生成模式
         */
        setGridMode: function(enabled) {
            this.useGridGeneration = enabled;
        },

        /**
         * 从网格系统生成墙体
         */
        _generateFromGrid: function() {
            if (!window.GridSystem || !window.LevelGenerator) return;
            
            var cellSize = GridSystem.CELL_SIZE;
            var wallHeight = 60;
            var halfWallHeight = 30;
            
            // 遍历网格，合并相邻墙体以减少渲染对象
            var processedWalls = this._mergeWalls();
            
            // 创建墙体对象
            for (var i = 0; i < processedWalls.length; i++) {
                var pw = processedWalls[i];
                var worldPos = {
                    x: GridSystem.offsetX + pw.x * cellSize,
                    y: GridSystem.offsetY + pw.y * cellSize
                };
                
                var height = pw.type === CellType.HALF_WALL ? halfWallHeight : wallHeight;
                var wallType = pw.type === CellType.HALF_WALL ? 'half_wall' : 'wall';
                
                this.addWall(
                    worldPos.x,
                    worldPos.y,
                    pw.w * cellSize,
                    pw.h * cellSize,
                    height,
                    wallType
                );
            }
            
            // 添加边界墙
            this._addBoundaryWalls();
            
            console.log('[WallManager] 从网格生成 ' + this.walls.length + ' 个墙体');
        },

        /**
         * 合并相邻的墙体格子
         */
        _mergeWalls: function() {
            var merged = [];
            var visited = [];
            
            // 初始化访问标记
            for (var y = 0; y < GridSystem.height; y++) {
                visited[y] = [];
                for (var x = 0; x < GridSystem.width; x++) {
                    visited[y][x] = false;
                }
            }
            
            // 遍历所有格子
            for (var y = 0; y < GridSystem.height; y++) {
                for (var x = 0; x < GridSystem.width; x++) {
                    var cell = GridSystem.getCell(x, y);
                    
                    if (visited[y][x]) continue;
                    if (cell !== CellType.WALL && cell !== CellType.HALF_WALL) continue;
                    
                    // 贪心扩展：尽可能向右和向下扩展
                    var w = 1;
                    var h = 1;
                    
                    // 向右扩展
                    while (x + w < GridSystem.width && 
                           GridSystem.getCell(x + w, y) === cell &&
                           !visited[y][x + w]) {
                        w++;
                    }
                    
                    // 向下扩展
                    var canExpandDown = true;
                    while (canExpandDown && y + h < GridSystem.height) {
                        for (var tx = x; tx < x + w; tx++) {
                            if (GridSystem.getCell(tx, y + h) !== cell || visited[y + h][tx]) {
                                canExpandDown = false;
                                break;
                            }
                        }
                        if (canExpandDown) h++;
                    }
                    
                    // 标记已访问
                    for (var ty = y; ty < y + h; ty++) {
                        for (var tx = x; tx < x + w; tx++) {
                            visited[ty][tx] = true;
                        }
                    }
                    
                    merged.push({ x: x, y: y, w: w, h: h, type: cell });
                }
            }
            
            return merged;
        },

        /**
         * 添加边界墙
         */
        _addBoundaryWalls: function() {
            var elevator = CONFIG.ELEVATOR;
            var thickness = 25;
            var height = 60;
            
            // 顶部墙
            this.addWall(elevator.X - thickness, elevator.Y - thickness, 
                        elevator.WIDTH + thickness * 2, thickness, height, 'wall');
            // 底部墙
            this.addWall(elevator.X - thickness, elevator.Y + elevator.HEIGHT, 
                        elevator.WIDTH + thickness * 2, thickness, height, 'wall');
            // 左侧墙
            this.addWall(elevator.X - thickness, elevator.Y, 
                        thickness, elevator.HEIGHT, height, 'wall');
            // 右侧墙
            this.addWall(elevator.X + elevator.WIDTH, elevator.Y, 
                        thickness, elevator.HEIGHT, height, 'wall');
        },

        _generateElevatorWalls: function() {
            var elevator = CONFIG.ELEVATOR;
            var thickness = 25;
            var height = 60;

            // 顶部墙
            this.addWall(elevator.X, elevator.Y - thickness, elevator.WIDTH, thickness, height, 'wall');

            // 底部墙
            this.addWall(elevator.X, elevator.Y + elevator.HEIGHT, elevator.WIDTH, thickness, height, 'wall');

            // 左侧墙 (分段)
            this.addWall(elevator.X - thickness, elevator.Y, thickness, elevator.HEIGHT * 0.35, height, 'wall');
            this.addWall(elevator.X - thickness, elevator.Y + elevator.HEIGHT * 0.65, thickness, elevator.HEIGHT * 0.35, height, 'wall');

            // 右侧墙 (分段)
            this.addWall(elevator.X + elevator.WIDTH, elevator.Y, thickness, elevator.HEIGHT * 0.35, height, 'wall');
            this.addWall(elevator.X + elevator.WIDTH, elevator.Y + elevator.HEIGHT * 0.65, thickness, elevator.HEIGHT * 0.35, height, 'wall');
        },

        _addOfficeFurniture: function() {
            var elevator = CONFIG.ELEVATOR;

            // 办公桌
            this.addFurniture(elevator.X + 80, elevator.Y + 200, 100, 50, 'desk');
            this.addFurniture(elevator.X + elevator.WIDTH - 180, elevator.Y + 200, 100, 50, 'desk');
            this.addFurniture(elevator.X + elevator.WIDTH/2 - 50, elevator.Y + elevator.HEIGHT - 300, 100, 50, 'desk');

            // 文件柜
            this.addFurniture(elevator.X + 30, elevator.Y + 450, 45, 35, 'cabinet');
            this.addFurniture(elevator.X + elevator.WIDTH - 75, elevator.Y + 450, 45, 35, 'cabinet');

            // 木箱/纸箱
            this.addFurniture(elevator.X + 150, elevator.Y + 550, 40, 40, 'crate');
            this.addFurniture(elevator.X + elevator.WIDTH - 190, elevator.Y + 600, 35, 35, 'crate');
        },

        addWall: function(x, y, width, depth, height, type) {
            this.walls.push({
                x: x,
                y: y,
                width: width,
                depth: depth,
                height: height || 60,
                type: type || 'wall',
                sortY: y + depth
            });
        },

        addFurniture: function(x, y, width, depth, type) {
            var heights = {
                'desk': 40,
                'cabinet': 80,
                'crate': 35
            };

            this.furniture.push({
                x: x,
                y: y,
                width: width,
                depth: depth,
                height: heights[type] || 40,
                type: type,
                sortY: y + depth
            });
        },

        checkCollision: function(x, y, radius) {
            // 检测墙体碰撞
            var allObstacles = this.walls.concat(this.furniture);
            
            for (var i = 0; i < allObstacles.length; i++) {
                var w = allObstacles[i];
                
                var closestX = Utils.clamp(x, w.x, w.x + w.width);
                var closestY = Utils.clamp(y, w.y, w.y + w.depth);
                
                var distX = x - closestX;
                var distY = y - closestY;
                var distSq = distX * distX + distY * distY;

                if (distSq < radius * radius) {
                    return w;
                }
            }
            return null;
        },

        getAll: function() {
            return this.walls.concat(this.furniture);
        },

        renderWall: function(ctx, wall) {
            var yScale = Renderer3D.Y_SCALE;

            if (wall.type === 'wall') {
                this._renderWall3D(ctx, wall, yScale);
            } else if (wall.type === 'half_wall') {
                this._renderHalfWall3D(ctx, wall, yScale);
            } else if (wall.type === 'desk') {
                this._renderDesk3D(ctx, wall, yScale);
            } else if (wall.type === 'cabinet') {
                this._renderCabinet3D(ctx, wall, yScale);
            } else if (wall.type === 'crate') {
                this._renderCrate(ctx, wall);
            }
        },

        /**
         * 渲染半高隔断（可射击穿过）
         */
        _renderHalfWall3D: function(ctx, wall, yScale) {
            var x = wall.x;
            var screenY = wall.y * yScale;
            var w = wall.width;
            var d = wall.depth * yScale;
            var h = wall.height;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.2)';
            ctx.beginPath();
            ctx.ellipse(x + w/2, screenY + d + 5, w * 0.5, d * 0.25, 0, 0, Math.PI * 2);
            ctx.fill();

            // 顶面 (灰色办公隔断)
            ctx.fillStyle = '#7a7570';
            ctx.beginPath();
            ctx.moveTo(x, screenY - h);
            ctx.lineTo(x + w, screenY - h);
            ctx.lineTo(x + w, screenY - h + d);
            ctx.lineTo(x, screenY - h + d);
            ctx.closePath();
            ctx.fill();

            // 正面 (织物纹理)
            ctx.fillStyle = '#5a5855';
            ctx.fillRect(x, screenY - h + d, w, h);
            
            // 织物纹理线条
            ctx.strokeStyle = 'rgba(100,100,100,0.3)';
            ctx.lineWidth = 1;
            for (var i = 0; i < h; i += 4) {
                ctx.beginPath();
                ctx.moveTo(x, screenY - h + d + i);
                ctx.lineTo(x + w, screenY - h + d + i);
                ctx.stroke();
            }

            // 金属边框
            ctx.strokeStyle = '#888';
            ctx.lineWidth = 2;
            ctx.strokeRect(x, screenY - h + d, w, h);
        },

        _renderWall3D: function(ctx, wall, yScale) {
            var x = wall.x;
            var screenY = wall.y * yScale;
            var w = wall.width;
            var d = wall.depth * yScale;
            var h = wall.height;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(x + w/2, screenY + d + 10, w * 0.6, d * 0.3, 0, 0, Math.PI * 2);
            ctx.fill();

            // 顶面
            ctx.fillStyle = '#5a5550';
            ctx.beginPath();
            ctx.moveTo(x, screenY - h);
            ctx.lineTo(x + w, screenY - h);
            ctx.lineTo(x + w, screenY - h + d);
            ctx.lineTo(x, screenY - h + d);
            ctx.closePath();
            ctx.fill();

            // 正面
            ctx.fillStyle = '#3a3835';
            ctx.fillRect(x, screenY - h + d, w, h);

            // 边框高光
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, screenY - h + d, w, h);
        },

        _renderDesk3D: function(ctx, desk, yScale) {
            var x = desk.x;
            var screenY = desk.y * yScale;
            var w = desk.width;
            var d = desk.depth * yScale;
            var legH = 30;
            var topH = 6;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.ellipse(x + w/2, screenY + d + 8, w * 0.5, d * 0.25, 0, 0, Math.PI * 2);
            ctx.fill();

            // 桌腿
            ctx.fillStyle = '#4a4035';
            ctx.fillRect(x + 8, screenY + d - legH, 6, legH);
            ctx.fillRect(x + w - 14, screenY + d - legH, 6, legH);

            // 桌面顶部
            ctx.fillStyle = '#7a6a5a';
            ctx.beginPath();
            ctx.moveTo(x, screenY - legH);
            ctx.lineTo(x + w, screenY - legH);
            ctx.lineTo(x + w, screenY - legH + d);
            ctx.lineTo(x, screenY - legH + d);
            ctx.closePath();
            ctx.fill();

            // 桌面正面
            ctx.fillStyle = '#5a4a3a';
            ctx.fillRect(x, screenY - legH + d, w, topH);

            // 桌上物品 - 显示器
            ctx.fillStyle = '#333';
            ctx.fillRect(x + 10, screenY - legH - 18, 22, 16);
            ctx.fillStyle = '#4488aa';
            ctx.fillRect(x + 12, screenY - legH - 16, 18, 12);

            // 键盘
            ctx.fillStyle = '#555';
            ctx.fillRect(x + 38, screenY - legH - 5, 28, 6);
        },

        _renderCabinet3D: function(ctx, cab, yScale) {
            var x = cab.x;
            var screenY = cab.y * yScale;
            var w = cab.width;
            var d = cab.depth * yScale;
            var h = cab.height;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.ellipse(x + w/2, screenY + d + 8, w * 0.5, d * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // 顶面
            ctx.fillStyle = '#666';
            ctx.beginPath();
            ctx.moveTo(x, screenY - h);
            ctx.lineTo(x + w, screenY - h);
            ctx.lineTo(x + w, screenY - h + d);
            ctx.lineTo(x, screenY - h + d);
            ctx.closePath();
            ctx.fill();

            // 正面
            ctx.fillStyle = '#4a4a4a';
            ctx.fillRect(x, screenY - h + d, w, h);

            // 抽屉
            var drawerH = h / 3 - 2;
            for (var i = 0; i < 3; i++) {
                var dy = screenY - h + d + i * (drawerH + 2) + 2;
                ctx.fillStyle = '#555';
                ctx.fillRect(x + 3, dy, w - 6, drawerH);
                // 把手
                ctx.fillStyle = '#888';
                ctx.fillRect(x + w/2 - 6, dy + drawerH/2 - 2, 12, 4);
            }
        },

        _renderCrate: function(ctx, crate) {
            var yScale = Renderer3D.Y_SCALE;
            var x = crate.x;
            var screenY = crate.y * yScale;
            var w = crate.width;
            var d = crate.depth * yScale;
            var h = crate.height;

            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.ellipse(x + w/2, screenY + d + 6, w * 0.5, d * 0.25, 0, 0, Math.PI * 2);
            ctx.fill();

            // 顶面 (木色)
            ctx.fillStyle = '#9b8365';
            ctx.beginPath();
            ctx.moveTo(x, screenY - h);
            ctx.lineTo(x + w, screenY - h);
            ctx.lineTo(x + w, screenY - h + d);
            ctx.lineTo(x, screenY - h + d);
            ctx.closePath();
            ctx.fill();

            // 顶面木条
            ctx.strokeStyle = '#6b5345';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(x, screenY - h + d * 0.5);
            ctx.lineTo(x + w, screenY - h + d * 0.5);
            ctx.stroke();

            // 正面
            ctx.fillStyle = '#7b6345';
            ctx.fillRect(x, screenY - h + d, w, h);

            // 正面木条
            ctx.strokeStyle = '#5b4335';
            ctx.beginPath();
            ctx.moveTo(x, screenY - h + d + h * 0.5);
            ctx.lineTo(x + w, screenY - h + d + h * 0.5);
            ctx.stroke();

            // 边框
            ctx.strokeStyle = 'rgba(0,0,0,0.2)';
            ctx.lineWidth = 1;
            ctx.strokeRect(x, screenY - h + d, w, h);
        },

        clear: function() {
            this.walls = [];
            this.furniture = [];
        }
    };

})();


