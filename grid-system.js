/**
 * =========================================================
 * 打工魂：阴间电梯 - 网格系统 (Grid System)
 * =========================================================
 * 阶段1: 建立 32x32 像素网格系统，为房间生成和寻路做准备
 */

(function() {
    'use strict';

    // 网格单元格类型
    window.CellType = {
        EMPTY: 0,       // 空地（可行走）
        WALL: 1,        // 墙壁（不可穿过，阻挡视线）
        DOOR: 2,        // 门（可交互）
        CORRIDOR: 3,    // 走廊
        ROOM: 4,        // 房间内部
        HALF_WALL: 5    // 半高隔断（可射击，不可穿过）
    };

    window.GridSystem = {
        CELL_SIZE: 32,
        width: 0,
        height: 0,
        cells: [],
        roomIds: [],
        offsetX: 0,
        offsetY: 0,

        /**
         * 初始化网格系统
         */
        init: function(pixelWidth, pixelHeight, offsetX, offsetY) {
            this.CELL_SIZE = CONFIG.GRID ? CONFIG.GRID.CELL_SIZE : 32;
            this.width = Math.ceil(pixelWidth / this.CELL_SIZE);
            this.height = Math.ceil(pixelHeight / this.CELL_SIZE);
            this.offsetX = offsetX || 0;
            this.offsetY = offsetY || 0;
            
            this.cells = [];
            this.roomIds = [];
            
            for (var y = 0; y < this.height; y++) {
                this.cells[y] = [];
                this.roomIds[y] = [];
                for (var x = 0; x < this.width; x++) {
                    this.cells[y][x] = CellType.EMPTY;
                    this.roomIds[y][x] = -1;
                }
            }
            
            console.log('[GridSystem] 初始化完成: ' + this.width + 'x' + this.height + ' 格子');
        },

        setCell: function(gridX, gridY, cellType) {
            if (this.isValidGrid(gridX, gridY)) {
                this.cells[gridY][gridX] = cellType;
            }
        },

        getCell: function(gridX, gridY) {
            if (this.isValidGrid(gridX, gridY)) {
                return this.cells[gridY][gridX];
            }
            return CellType.WALL;
        },

        setRoomId: function(gridX, gridY, roomId) {
            if (this.isValidGrid(gridX, gridY)) {
                this.roomIds[gridY][gridX] = roomId;
            }
        },

        getRoomId: function(gridX, gridY) {
            if (this.isValidGrid(gridX, gridY)) {
                return this.roomIds[gridY][gridX];
            }
            return -1;
        },

        isValidGrid: function(gridX, gridY) {
            return gridX >= 0 && gridX < this.width && gridY >= 0 && gridY < this.height;
        },
        
        // 别名，兼容 Player.setPosition 调用
        isValidCell: function(gridX, gridY) {
            return this.isValidGrid(gridX, gridY);
        },

        isWalkable: function(gridX, gridY) {
            var cell = this.getCell(gridX, gridY);
            return cell !== CellType.WALL && cell !== CellType.HALF_WALL;
        },

        blocksLineOfSight: function(gridX, gridY) {
            var cell = this.getCell(gridX, gridY);
            return cell === CellType.WALL;
        },

        blocksProjectile: function(gridX, gridY) {
            var cell = this.getCell(gridX, gridY);
            return cell === CellType.WALL;
        },

        worldToGrid: function(worldX, worldY) {
            return {
                x: Math.floor((worldX - this.offsetX) / this.CELL_SIZE),
                y: Math.floor((worldY - this.offsetY) / this.CELL_SIZE)
            };
        },

        gridToWorld: function(gridX, gridY) {
            return {
                x: this.offsetX + gridX * this.CELL_SIZE + this.CELL_SIZE / 2,
                y: this.offsetY + gridY * this.CELL_SIZE + this.CELL_SIZE / 2
            };
        },

        getCellAt: function(worldX, worldY) {
            var grid = this.worldToGrid(worldX, worldY);
            return this.getCell(grid.x, grid.y);
        },

        isWalkableAt: function(worldX, worldY) {
            var grid = this.worldToGrid(worldX, worldY);
            return this.isWalkable(grid.x, grid.y);
        },

        fillRect: function(startX, startY, w, h, cellType) {
            for (var y = startY; y < startY + h; y++) {
                for (var x = startX; x < startX + w; x++) {
                    this.setCell(x, y, cellType);
                }
            }
        },

        strokeRect: function(startX, startY, w, h, cellType) {
            for (var x = startX; x < startX + w; x++) {
                this.setCell(x, startY, cellType);
                this.setCell(x, startY + h - 1, cellType);
            }
            for (var y = startY; y < startY + h; y++) {
                this.setCell(startX, y, cellType);
                this.setCell(startX + w - 1, y, cellType);
            }
        },

        getCellsByRoomId: function(roomId) {
            var cells = [];
            for (var y = 0; y < this.height; y++) {
                for (var x = 0; x < this.width; x++) {
                    if (this.roomIds[y][x] === roomId) {
                        cells.push({ x: x, y: y });
                    }
                }
            }
            return cells;
        },

        getCellsByType: function(cellType) {
            var cells = [];
            for (var y = 0; y < this.height; y++) {
                for (var x = 0; x < this.width; x++) {
                    if (this.cells[y][x] === cellType) {
                        cells.push({ x: x, y: y });
                    }
                }
            }
            return cells;
        },

        debugRender: function(ctx, yScale) {
            if (!CONFIG.DEBUG || !CONFIG.DEBUG.SHOW_GRID) return;
            
            yScale = yScale || 1;
            var cellSize = this.CELL_SIZE;
            
            ctx.save();
            ctx.globalAlpha = 0.5;
            
            for (var y = 0; y < this.height; y++) {
                for (var x = 0; x < this.width; x++) {
                    var cell = this.cells[y][x];
                    var worldX = this.offsetX + x * cellSize;
                    var worldY = (this.offsetY + y * cellSize) * yScale;
                    var drawHeight = cellSize * yScale;
                    
                    switch (cell) {
                        case CellType.WALL:
                            ctx.fillStyle = '#ff0000';
                            break;
                        case CellType.DOOR:
                            ctx.fillStyle = '#00ff00';
                            break;
                        case CellType.CORRIDOR:
                            ctx.fillStyle = '#888888';
                            break;
                        case CellType.ROOM:
                            ctx.fillStyle = '#4444ff';
                            break;
                        case CellType.HALF_WALL:
                            ctx.fillStyle = '#ff8800';
                            break;
                        default:
                            ctx.fillStyle = 'transparent';
                    }
                    
                    if (cell !== CellType.EMPTY) {
                        ctx.fillRect(worldX, worldY, cellSize - 1, drawHeight - 1);
                    }
                    
                    ctx.strokeStyle = 'rgba(255,255,255,0.1)';
                    ctx.strokeRect(worldX, worldY, cellSize, drawHeight);
                }
            }
            
            ctx.restore();
        },

        clear: function() {
            for (var y = 0; y < this.height; y++) {
                for (var x = 0; x < this.width; x++) {
                    this.cells[y][x] = CellType.EMPTY;
                    this.roomIds[y][x] = -1;
                }
            }
        }
    };

    console.log('[GridSystem] 模块加载完成');
})();
