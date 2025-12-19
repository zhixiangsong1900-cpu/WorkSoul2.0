/**
 * =========================================================
 * 打工魂：阴间电梯 - 关卡生成器 (Level Generator)
 * =========================================================
 * 阶段2: 基于 BSP 树算法生成房间+走廊布局
 */

(function() {
    'use strict';

    // 房间类型定义
    window.RoomType = {
        CORRIDOR: 'corridor',       // 走廊
        OPEN_OFFICE: 'open_office', // 普通工区（半高隔断）
        MEETING_ROOM: 'meeting',    // 封闭会议室（高回报，默认锁门）
        BREAK_ROOM: 'break_room',   // 茶水间（安全区）
        SPAWN: 'spawn'              // 玩家出生点
    };

    // BSP节点
    function BSPNode(x, y, w, h) {
        this.x = x;
        this.y = y;
        this.w = w;
        this.h = h;
        this.left = null;
        this.right = null;
        this.room = null;  // { x, y, w, h, type, id }
    }

    window.LevelGenerator = {
        rooms: [],
        corridors: [],
        doors: [],
        roomIdCounter: 0,

        /**
         * 生成关卡
         * @param {number} gridWidth - 网格宽度
         * @param {number} gridHeight - 网格高度
         */
        generate: function(gridWidth, gridHeight) {
            this.rooms = [];
            this.corridors = [];
            this.doors = [];
            this.roomIdCounter = 0;

            // 创建根节点
            var root = new BSPNode(1, 1, gridWidth - 2, gridHeight - 2);
            
            // BSP分割
            var depth = CONFIG.GRID ? CONFIG.GRID.BSP_DEPTH : 4;
            this._bspSplit(root, depth);
            
            // 收集所有叶子节点并生成房间
            this._generateRooms(root);
            
            // 连接房间
            this._connectRooms(root);
            
            // 分配房间类型
            this._assignRoomTypes();
            
            // 将房间数据写入网格
            this._writeToGrid();
            
            // 放置门
            this._placeDoors();
            
            console.log('[LevelGenerator] 生成完成: ' + this.rooms.length + ' 个房间, ' + this.doors.length + ' 个门');
            
            return {
                rooms: this.rooms,
                corridors: this.corridors,
                doors: this.doors
            };
        },

        /**
         * BSP分割
         */
        _bspSplit: function(node, depth) {
            if (depth <= 0) return;
            
            var minSize = CONFIG.GRID ? CONFIG.GRID.MIN_ROOM_SIZE : 4;
            var minSplitSize = minSize * 2 + 2;
            
            // 决定分割方向
            var splitHorizontal;
            if (node.w > node.h && node.w / node.h >= 1.25) {
                splitHorizontal = false; // 垂直分割
            } else if (node.h > node.w && node.h / node.w >= 1.25) {
                splitHorizontal = true;  // 水平分割
            } else {
                splitHorizontal = Math.random() > 0.5;
            }
            
            var max, min;
            if (splitHorizontal) {
                if (node.h < minSplitSize) return;
                min = minSize;
                max = node.h - minSize;
            } else {
                if (node.w < minSplitSize) return;
                min = minSize;
                max = node.w - minSize;
            }
            
            if (max <= min) return;
            
            var split = min + Math.floor(Math.random() * (max - min));
            
            if (splitHorizontal) {
                node.left = new BSPNode(node.x, node.y, node.w, split);
                node.right = new BSPNode(node.x, node.y + split, node.w, node.h - split);
            } else {
                node.left = new BSPNode(node.x, node.y, split, node.h);
                node.right = new BSPNode(node.x + split, node.y, node.w - split, node.h);
            }
            
            this._bspSplit(node.left, depth - 1);
            this._bspSplit(node.right, depth - 1);
        },

        /**
         * 在叶子节点中生成房间
         */
        _generateRooms: function(node) {
            if (!node) return null;
            
            // 如果是叶子节点，生成房间
            if (!node.left && !node.right) {
                var minSize = CONFIG.GRID ? CONFIG.GRID.MIN_ROOM_SIZE : 4;
                var maxSize = CONFIG.GRID ? CONFIG.GRID.MAX_ROOM_SIZE : 8;
                
                // 房间尺寸（在节点范围内随机）
                var roomW = Math.min(maxSize, Math.max(minSize, node.w - 2));
                var roomH = Math.min(maxSize, Math.max(minSize, node.h - 2));
                
                // 随机位置（在节点范围内）
                var roomX = node.x + Math.floor(Math.random() * (node.w - roomW));
                var roomY = node.y + Math.floor(Math.random() * (node.h - roomH));
                
                node.room = {
                    id: this.roomIdCounter++,
                    x: roomX,
                    y: roomY,
                    w: roomW,
                    h: roomH,
                    type: RoomType.OPEN_OFFICE, // 默认类型
                    centerX: roomX + Math.floor(roomW / 2),
                    centerY: roomY + Math.floor(roomH / 2),
                    enemies: [],
                    isExplored: false,
                    isActive: false
                };
                
                this.rooms.push(node.room);
                return node.room;
            }
            
            var leftRoom = this._generateRooms(node.left);
            var rightRoom = this._generateRooms(node.right);
            
            return leftRoom || rightRoom;
        },

        /**
         * 连接兄弟节点的房间
         */
        _connectRooms: function(node) {
            if (!node || (!node.left && !node.right)) return;
            
            if (node.left && node.right) {
                var roomA = this._getRandomRoom(node.left);
                var roomB = this._getRandomRoom(node.right);
                
                if (roomA && roomB) {
                    this._createCorridor(roomA, roomB);
                }
            }
            
            this._connectRooms(node.left);
            this._connectRooms(node.right);
        },

        /**
         * 获取子树中的随机房间
         */
        _getRandomRoom: function(node) {
            if (!node) return null;
            if (node.room) return node.room;
            
            var leftRoom = this._getRandomRoom(node.left);
            var rightRoom = this._getRandomRoom(node.right);
            
            if (leftRoom && rightRoom) {
                return Math.random() > 0.5 ? leftRoom : rightRoom;
            }
            return leftRoom || rightRoom;
        },

        /**
         * 创建走廊连接两个房间
         */
        _createCorridor: function(roomA, roomB) {
            var corridorWidth = CONFIG.GRID ? CONFIG.GRID.CORRIDOR_WIDTH : 2;
            var x1 = roomA.centerX;
            var y1 = roomA.centerY;
            var x2 = roomB.centerX;
            var y2 = roomB.centerY;
            
            // L形走廊：先水平再垂直，或先垂直再水平
            if (Math.random() > 0.5) {
                // 水平 -> 垂直
                this.corridors.push({
                    x: Math.min(x1, x2),
                    y: y1 - Math.floor(corridorWidth / 2),
                    w: Math.abs(x2 - x1) + 1,
                    h: corridorWidth
                });
                this.corridors.push({
                    x: x2 - Math.floor(corridorWidth / 2),
                    y: Math.min(y1, y2),
                    w: corridorWidth,
                    h: Math.abs(y2 - y1) + 1
                });
            } else {
                // 垂直 -> 水平
                this.corridors.push({
                    x: x1 - Math.floor(corridorWidth / 2),
                    y: Math.min(y1, y2),
                    w: corridorWidth,
                    h: Math.abs(y2 - y1) + 1
                });
                this.corridors.push({
                    x: Math.min(x1, x2),
                    y: y2 - Math.floor(corridorWidth / 2),
                    w: Math.abs(x2 - x1) + 1,
                    h: corridorWidth
                });
            }
        },

        /**
         * 分配房间类型
         * 设计：玩家从底部出生，目标电梯在顶部，形成向上推进的体验
         */
        _assignRoomTypes: function() {
            if (this.rooms.length === 0) return;
            
            // 按Y坐标排序（从下到上）
            var sortedRooms = this.rooms.slice().sort(function(a, b) {
                return b.centerY - a.centerY; // Y值大的在前（底部）
            });
            
            // 最底部的房间作为出生点
            var spawnRoom = null;
            for (var i = 0; i < sortedRooms.length; i++) {
                var room = sortedRooms[i];
                // 确保房间足够大
                if (room.w >= 4 && room.h >= 4) {
                    spawnRoom = room;
                    break;
                }
            }
            
            if (!spawnRoom) spawnRoom = sortedRooms[0];
            spawnRoom.type = RoomType.SPAWN;
            spawnRoom.isSpawn = true;
            console.log('[LevelGenerator] 出生点(底部):', spawnRoom.centerX, ',', spawnRoom.centerY);
            
            // 最顶部的房间作为目标区域（主电梯位置）
            var exitRoom = null;
            for (var j = sortedRooms.length - 1; j >= 0; j--) {
                if (sortedRooms[j] !== spawnRoom && sortedRooms[j].w >= 3 && sortedRooms[j].h >= 3) {
                    exitRoom = sortedRooms[j];
                    break;
                }
            }
            
            if (exitRoom) {
                exitRoom.type = RoomType.MEETING_ROOM;
                exitRoom.isExit = true;
                exitRoom.isLocked = true; // 需要打开门才能进入
                console.log('[LevelGenerator] 目标区域(顶部):', exitRoom.centerX, ',', exitRoom.centerY);
            }
            
            // 分配其他房间类型 - 难度随Y递增（越往上越难）
            for (var k = 0; k < this.rooms.length; k++) {
                var r = this.rooms[k];
                if (r.type) continue; // 跳过已分配的
                
                // 根据Y位置计算难度系数 (0-1，越往上越高)
                var difficultyRatio = 1 - (r.centerY / (GridSystem.height || 40));
                var roll = Math.random();
                
                if (difficultyRatio > 0.6 && roll < 0.3) {
                    r.type = RoomType.MEETING_ROOM;  // 上部30%几率会议室
                    r.isLocked = true;
                } else if (difficultyRatio < 0.4 && roll < 0.3) {
                    r.type = RoomType.BREAK_ROOM;   // 下部30%几率茶水间
                } else {
                    r.type = RoomType.OPEN_OFFICE;  // 其他普通工区
                }
                
                // 记录区域难度
                r.difficulty = difficultyRatio;
            }
        },
        
        /**
         * 获取目标房间（主电梯所在）
         */
        getExitRoom: function() {
            for (var i = 0; i < this.rooms.length; i++) {
                if (this.rooms[i].isExit) {
                    return this.rooms[i];
                }
            }
            // 默认返回最顶部的房间
            var topRoom = this.rooms[0];
            for (var j = 1; j < this.rooms.length; j++) {
                if (this.rooms[j].centerY < topRoom.centerY) {
                    topRoom = this.rooms[j];
                }
            }
            return topRoom;
        },

        /**
         * 将房间和走廊数据写入网格
         */
        _writeToGrid: function() {
            if (!window.GridSystem) return;
            
            // 首先填充所有墙壁
            GridSystem.fillRect(0, 0, GridSystem.width, GridSystem.height, CellType.WALL);
            
            // 绘制房间
            for (var i = 0; i < this.rooms.length; i++) {
                var room = this.rooms[i];
                
                // 房间内部
                GridSystem.fillRect(room.x, room.y, room.w, room.h, CellType.ROOM);
                
                // 设置房间ID
                for (var y = room.y; y < room.y + room.h; y++) {
                    for (var x = room.x; x < room.x + room.w; x++) {
                        GridSystem.setRoomId(x, y, room.id);
                    }
                }
                
                // 会议室添加墙壁边框
                if (room.type === RoomType.MEETING_ROOM) {
                    GridSystem.strokeRect(room.x - 1, room.y - 1, room.w + 2, room.h + 2, CellType.WALL);
                }
                
                // 普通工区添加半高隔断
                if (room.type === RoomType.OPEN_OFFICE && room.w > 4 && room.h > 4) {
                    // 添加一些随机的半高隔断
                    var numDividers = Math.floor(Math.random() * 2) + 1;
                    for (var d = 0; d < numDividers; d++) {
                        var divX = room.x + 1 + Math.floor(Math.random() * (room.w - 2));
                        var divY = room.y + 1 + Math.floor(Math.random() * (room.h - 2));
                        var divLen = 2 + Math.floor(Math.random() * 2);
                        
                        if (Math.random() > 0.5) {
                            // 水平隔断
                            for (var dx = 0; dx < divLen && divX + dx < room.x + room.w - 1; dx++) {
                                GridSystem.setCell(divX + dx, divY, CellType.HALF_WALL);
                            }
                        } else {
                            // 垂直隔断
                            for (var dy = 0; dy < divLen && divY + dy < room.y + room.h - 1; dy++) {
                                GridSystem.setCell(divX, divY + dy, CellType.HALF_WALL);
                            }
                        }
                    }
                }
            }
            
            // 绘制走廊
            for (var c = 0; c < this.corridors.length; c++) {
                var corridor = this.corridors[c];
                GridSystem.fillRect(corridor.x, corridor.y, corridor.w, corridor.h, CellType.CORRIDOR);
            }
        },

        /**
         * 在房间入口放置门（限制2-3个）
         */
        _placeDoors: function() {
            if (!window.GridSystem) return;
            
            var maxDoors = 3;  // 最多3个门
            var potentialDoors = [];
            
            // 收集所有可能的门位置
            for (var c = 0; c < this.corridors.length; c++) {
                var corridor = this.corridors[c];
                var isHorizontal = corridor.w > corridor.h;
                
                if (isHorizontal) {
                    // 水平走廊中点
                    var midX = corridor.x + Math.floor(corridor.w / 2);
                    var midY = corridor.y + Math.floor(corridor.h / 2);
                    if (this._isValidDoorPosition(midX, midY)) {
                        potentialDoors.push({ x: midX, y: midY });
                    }
                } else {
                    // 垂直走廊中点
                    var midX = corridor.x + Math.floor(corridor.w / 2);
                    var midY = corridor.y + Math.floor(corridor.h / 2);
                    if (this._isValidDoorPosition(midX, midY)) {
                        potentialDoors.push({ x: midX, y: midY });
                    }
                }
            }
            
            // 随机打乱并选择2-3个门
            potentialDoors.sort(function() { return Math.random() - 0.5; });
            var doorCount = Math.min(potentialDoors.length, 2 + Math.floor(Math.random() * 2)); // 2-3个
            
            for (var i = 0; i < doorCount; i++) {
                var pos = potentialDoors[i];
                // 会议室的门上锁
                var roomId = GridSystem.getRoomId(pos.x, pos.y);
                var isLocked = false;
                for (var r = 0; r < this.rooms.length; r++) {
                    if (this.rooms[r].id === roomId && this.rooms[r].type === RoomType.MEETING_ROOM) {
                        isLocked = true;
                        break;
                    }
                }
                this._addDoor(pos.x, pos.y, isLocked);
            }
            
            console.log('[LevelGenerator] 放置了 ' + this.doors.length + ' 个门');
        },
        
        /**
         * 检查位置是否适合放门
         */
        _isValidDoorPosition: function(x, y) {
            // 位置必须有效
            if (!GridSystem.isValidGrid(x, y)) return false;
            
            // 位置必须是可行走的
            var cell = GridSystem.getCell(x, y);
            if (cell === CellType.WALL || cell === CellType.DOOR) return false;
            
            // 检查是否已有门在这个位置
            for (var i = 0; i < this.doors.length; i++) {
                if (this.doors[i].gridX === x && this.doors[i].gridY === y) {
                    return false;
                }
            }
            
            // 获取该位置的房间ID
            var roomId = GridSystem.getRoomId(x, y);
            
            // 不在出生点放门
            for (var r = 0; r < this.rooms.length; r++) {
                if (this.rooms[r].id === roomId && this.rooms[r].type === RoomType.SPAWN) {
                    return false;
                }
            }
            
            return true;
        },
        
        /**
         * 添加门
         */
        _addDoor: function(x, y, isLocked) {
            var roomId = GridSystem.getRoomId(x, y);
            
            GridSystem.setCell(x, y, CellType.DOOR);
            
            this.doors.push({
                gridX: x,
                gridY: y,
                roomId: roomId,
                isLocked: isLocked
            });
        },

        /**
         * 获取玩家出生点
         */
        getSpawnPoint: function() {
            for (var i = 0; i < this.rooms.length; i++) {
                if (this.rooms[i].type === RoomType.SPAWN) {
                    var room = this.rooms[i];
                    return GridSystem.gridToWorld(room.centerX, room.centerY);
                }
            }
            // 默认返回中心点
            return GridSystem.gridToWorld(
                Math.floor(GridSystem.width / 2),
                Math.floor(GridSystem.height / 2)
            );
        },

        /**
         * 根据ID获取房间
         */
        getRoomById: function(roomId) {
            for (var i = 0; i < this.rooms.length; i++) {
                if (this.rooms[i].id === roomId) {
                    return this.rooms[i];
                }
            }
            return null;
        },

        /**
         * 获取指定类型的所有房间
         */
        getRoomsByType: function(roomType) {
            var result = [];
            for (var i = 0; i < this.rooms.length; i++) {
                if (this.rooms[i].type === roomType) {
                    result.push(this.rooms[i]);
                }
            }
            return result;
        }
    };

    console.log('[LevelGenerator] 模块加载完成');
})();
