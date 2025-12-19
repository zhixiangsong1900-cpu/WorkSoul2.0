/**
 * =========================================================
 * 打工魂：阴间电梯 - AI队友实体 (3D版)
 * =========================================================
 */

(function() {
    'use strict';

    window.TeammateManager = {
        teammates: [],

        init: function() {
            this.teammates = [];
        },

        spawn: function(x, y, config) {
            config = config || {};
            
            var hp = config.hp || 80;
            var teammate = {
                x: x,
                y: y,
                name: config.name || '实习生',
                hp: hp,
                maxHp: hp,
                speed: config.speed || 250,
                size: 36,
                radius: 18,
                
                state: 'follow',
                targetEnemy: null,
                
                fireTimer: 0,
                fireRate: 0.25,
                bulletDamage: config.bulletDamage || 15,
                
                followDistance: 80,
                followOffset: { x: -60 + this.teammates.length * 60, y: 50 },
                
                deathTimer: 0,
                reviveProgress: 0,
                reviveTime: 3,
                
                tieColor: config.tieColor || '#4444ff',
                avatar: config.avatar || '😐',
                instanceId: config.instanceId || null,
                angle: 0,
                sortY: y + 20
            };

            this.teammates.push(teammate);
            console.log('[Teammate] 生成队友:', teammate.name, 'HP:', teammate.hp, 'ATK:', teammate.bulletDamage);
            return teammate;
        },

        update: function(dt, playerX, playerY, playerIsScavenging) {
            for (var i = 0; i < this.teammates.length; i++) {
                var t = this.teammates[i];
                this._updateTeammate(t, dt, playerX, playerY, playerIsScavenging);
            }
        },

        _updateTeammate: function(t, dt, playerX, playerY, playerIsScavenging) {
            t.sortY = t.y + t.radius;

            if (t.state === 'dead') {
                t.deathTimer += dt;
                var distToPlayer = Utils.distance(t.x, t.y, playerX, playerY);
                if (distToPlayer < 100 && playerIsScavenging) {
                    t.state = 'reviving';
                }
                return;
            }

            if (t.state === 'reviving') {
                var distToPlayer = Utils.distance(t.x, t.y, playerX, playerY);
                
                if (distToPlayer < 100 && playerIsScavenging) {
                    t.reviveProgress += dt;
                    
                    if (t.reviveProgress >= t.reviveTime) {
                        t.state = 'follow';
                        t.hp = t.maxHp * 0.5;
                        t.reviveProgress = 0;
                        
                        ParticleSystem.emit(t.x, t.y, {
                            COUNT: 15,
                            SPEED: 100,
                            LIFETIME: 0.5,
                            SIZE: 8,
                            color: '#00ff00'
                        });

                        WorldChat.addMessage('系统: ' + t.name + ' 已被复活！', 'system');
                    }
                } else {
                    t.state = 'dead';
                    t.reviveProgress = Math.max(0, t.reviveProgress - dt * 2);
                }
                return;
            }

            if (t.fireTimer > 0) {
                t.fireTimer -= dt;
            }

            var nearestEnemy = EnemyManager.getNearest(t.x, t.y);
            var distToEnemy = nearestEnemy ? Utils.distance(t.x, t.y, nearestEnemy.x, nearestEnemy.y) : Infinity;

            if (nearestEnemy && distToEnemy < 350) {
                t.state = 'attack';
                t.targetEnemy = nearestEnemy;
                t.angle = Utils.angle(t.x, t.y, nearestEnemy.x, nearestEnemy.y);

                if (distToEnemy > 180) {
                    var moveX = Math.cos(t.angle) * t.speed * dt;
                    var moveY = Math.sin(t.angle) * t.speed * dt;
                    this._applyMovement(t, moveX, moveY);
                } else if (distToEnemy < 120) {
                    var retreatX = -Math.cos(t.angle) * t.speed * 0.5 * dt;
                    var retreatY = -Math.sin(t.angle) * t.speed * 0.5 * dt;
                    this._applyMovement(t, retreatX, retreatY);
                }

                if (t.fireTimer <= 0) {
                    this._fire(t, nearestEnemy);
                }
            } else {
                t.state = 'follow';
                t.targetEnemy = null;

                var targetX = playerX + t.followOffset.x;
                var targetY = playerY + t.followOffset.y;
                var distToTarget = Utils.distance(t.x, t.y, targetX, targetY);

                if (distToTarget > t.followDistance) {
                    var moveAngle = Utils.angle(t.x, t.y, targetX, targetY);
                    t.angle = moveAngle;
                    var followMoveX = Math.cos(moveAngle) * t.speed * dt;
                    var followMoveY = Math.sin(moveAngle) * t.speed * dt;
                    this._applyMovement(t, followMoveX, followMoveY);
                }
            }

            var elevator = CONFIG.ELEVATOR;
            t.x = Utils.clamp(t.x, elevator.X + t.radius, elevator.X + elevator.WIDTH - t.radius);
            t.y = Utils.clamp(t.y, elevator.Y + t.radius, elevator.Y + elevator.HEIGHT - t.radius);
        },

        /**
         * 应用移动并检测墙壁碰撞
         */
        _applyMovement: function(t, moveX, moveY) {
            var newX = t.x + moveX;
            var newY = t.y + moveY;
            
            // 程序化关卡模式下检查墙壁碰撞
            if (window.GridSystem && GridSystem.width > 0) {
                var canMoveX = this._canMoveTo(newX, t.y, t.radius);
                var canMoveY = this._canMoveTo(t.x, newY, t.radius);
                
                if (canMoveX) t.x = newX;
                if (canMoveY) t.y = newY;
            } else {
                t.x = newX;
                t.y = newY;
            }
        },

        /**
         * 检查是否可以移动到目标位置
         */
        _canMoveTo: function(newX, newY, radius) {
            if (!window.GridSystem || !GridSystem.width) return true;
            
            var collisionRadius = radius * 0.7;
            var checkPoints = [
                { x: newX, y: newY },
                { x: newX - collisionRadius, y: newY },
                { x: newX + collisionRadius, y: newY },
                { x: newX, y: newY - collisionRadius },
                { x: newX, y: newY + collisionRadius }
            ];
            
            for (var i = 0; i < checkPoints.length; i++) {
                var point = checkPoints[i];
                var gridPos = GridSystem.worldToGrid(point.x, point.y);
                
                if (!GridSystem.isValidCell(gridPos.x, gridPos.y)) {
                    return false;
                }
                
                if (!GridSystem.isWalkable(gridPos.x, gridPos.y)) {
                    return false;
                }
            }
            
            return true;
        },

        _fire: function(teammate, target) {
            teammate.fireTimer = teammate.fireRate;

            ProjectileManager.fire(
                teammate.x,
                teammate.y,
                target.x,
                target.y,
                700,
                teammate.bulletDamage
            );
        },

        damage: function(teammate, amount) {
            if (teammate.state === 'dead' || teammate.state === 'reviving') return false;

            teammate.hp -= amount;

            if (teammate.hp <= 0) {
                teammate.hp = 0;
                teammate.state = 'dead';
                teammate.deathTimer = 0;
                teammate.reviveProgress = 0;

                ParticleSystem.emit(teammate.x, teammate.y, {
                    COUNT: 10,
                    SPEED: 80,
                    LIFETIME: 0.4,
                    SIZE: 6,
                    color: '#ff4444'
                });

                WorldChat.addMessage('系统: ' + teammate.name + ' 倒下了！快去救援！', 'system');

                return true;
            }
            return false;
        },

        checkEnemyCollision: function() {
            for (var i = 0; i < this.teammates.length; i++) {
                var t = this.teammates[i];
                if (t.state === 'dead' || t.state === 'reviving') continue;

                var hitEnemy = EnemyManager.checkPlayerCollision(t.x, t.y, t.radius);
                if (hitEnemy) {
                    this.damage(t, hitEnemy.damage);
                }
            }
        },

        getAll: function() {
            return this.teammates;
        },

        aliveCount: function() {
            var count = 0;
            for (var i = 0; i < this.teammates.length; i++) {
                if (this.teammates[i].state !== 'dead' && this.teammates[i].state !== 'reviving') {
                    count++;
                }
            }
            return count;
        },

        // 3D渲染现在由 game.js 处理
        renderTeammate: function(ctx, teammate) {
            // 由 game.js 的 _renderTeammate3D 处理
        },

        clear: function() {
            this.teammates = [];
        }
    };

})();


