/**
 * =========================================================
 * 打工魂：阴间电梯 - 资源管理 (3D俯视角版)
 * =========================================================
 */

(function() {
    'use strict';

    window.Assets = {
        cache: {},

        init: function() {
            this.generatePlayerSprite3D();
            this.generateEnemySprites3D();
            this.generateLootSprite();
            this.generateBulletSprite();
            console.log('[Assets] 3D风格资源生成完成');
        },

        /**
         * 生成3D风格玩家精灵 (正面站立视角)
         */
        generatePlayerSprite3D: function() {
            var width = 60;
            var height = 90;
            var canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            var ctx = canvas.getContext('2d');

            var cx = width / 2;

            // ===== 身体 (白衬衫) =====
            ctx.fillStyle = '#f0f0f0';
            ctx.beginPath();
            ctx.ellipse(cx, height * 0.65, 18, 25, 0, 0, Math.PI * 2);
            ctx.fill();

            // 身体阴影
            ctx.fillStyle = '#d0d0d0';
            ctx.beginPath();
            ctx.ellipse(cx + 5, height * 0.68, 12, 20, 0.3, 0, Math.PI * 2);
            ctx.fill();

            // ===== 领带 (红色) =====
            ctx.fillStyle = '#cc3333';
            ctx.beginPath();
            ctx.moveTo(cx, height * 0.45);
            ctx.lineTo(cx - 8, height * 0.85);
            ctx.lineTo(cx, height * 0.78);
            ctx.lineTo(cx + 8, height * 0.85);
            ctx.closePath();
            ctx.fill();

            // 领带结
            ctx.fillStyle = '#aa2222';
            ctx.beginPath();
            ctx.arc(cx, height * 0.47, 5, 0, Math.PI * 2);
            ctx.fill();

            // ===== 头部 =====
            ctx.fillStyle = '#ffe0c0';
            ctx.beginPath();
            ctx.arc(cx, height * 0.28, 18, 0, Math.PI * 2);
            ctx.fill();

            // 头发
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.ellipse(cx, height * 0.18, 16, 10, 0, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛
            ctx.fillStyle = '#333';
            ctx.beginPath();
            ctx.arc(cx - 7, height * 0.28, 3, 0, Math.PI * 2);
            ctx.arc(cx + 7, height * 0.28, 3, 0, Math.PI * 2);
            ctx.fill();

            // 眼睛高光
            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(cx - 6, height * 0.27, 1, 0, Math.PI * 2);
            ctx.arc(cx + 8, height * 0.27, 1, 0, Math.PI * 2);
            ctx.fill();

            // ===== 工牌 =====
            ctx.fillStyle = '#fff';
            ctx.fillRect(cx + 12, height * 0.52, 12, 16);
            ctx.strokeStyle = '#4488ff';
            ctx.lineWidth = 1;
            ctx.strokeRect(cx + 12, height * 0.52, 12, 16);
            // 工牌照片
            ctx.fillStyle = '#ddd';
            ctx.fillRect(cx + 14, height * 0.54, 8, 8);
            // 工牌绳
            ctx.strokeStyle = '#4488ff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx + 18, height * 0.52);
            ctx.lineTo(cx + 10, height * 0.42);
            ctx.stroke();

            this.cache.player = canvas;
        },

        /**
         * 生成3D风格敌人精灵
         */
        generateEnemySprites3D: function() {
            this.cache.zombie = this._createZombie3D();
            this.cache.pieChart = this._createPieChart3D();
            this.cache.fileMonster = this._createFileMonster3D();
        },

        _createZombie3D: function() {
            var width = 55;
            var height = 80;
            var canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            var ctx = canvas.getContext('2d');
            var cx = width / 2;

            // 身体 (破烂西装)
            ctx.fillStyle = '#4a5a4a';
            ctx.beginPath();
            ctx.ellipse(cx, height * 0.65, 16, 22, 0, 0, Math.PI * 2);
            ctx.fill();

            // 撕裂效果
            ctx.strokeStyle = '#3a4a3a';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(cx - 10, height * 0.55);
            ctx.lineTo(cx - 5, height * 0.75);
            ctx.stroke();

            // 头部 (僵尸绿)
            ctx.fillStyle = '#7a9a7a';
            ctx.beginPath();
            ctx.arc(cx, height * 0.28, 16, 0, Math.PI * 2);
            ctx.fill();

            // 乱发
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 2;
            for (var i = 0; i < 5; i++) {
                var angle = -0.8 + i * 0.4;
                ctx.beginPath();
                ctx.moveTo(cx + Math.cos(angle) * 12, height * 0.15);
                ctx.lineTo(cx + Math.cos(angle) * 18, height * 0.08 + Math.random() * 5);
                ctx.stroke();
            }

            // 红眼睛
            ctx.fillStyle = '#ff0000';
            ctx.shadowColor = '#ff0000';
            ctx.shadowBlur = 8;
            ctx.beginPath();
            ctx.arc(cx - 6, height * 0.28, 4, 0, Math.PI * 2);
            ctx.arc(cx + 6, height * 0.28, 4, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            // 嘴巴
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.arc(cx, height * 0.35, 6, 0.2, Math.PI - 0.2);
            ctx.stroke();

            return canvas;
        },

        _createPieChart3D: function() {
            var size = 120;
            var canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            var ctx = canvas.getContext('2d');
            var cx = size / 2;
            var cy = size / 2;
            var radius = size / 2 - 10;

            // 饼图扇区
            var colors = ['#ff6666', '#66ff66', '#6666ff', '#ffff66', '#ff66ff'];
            var angles = [0, 0.5, 0.9, 1.4, 1.8, 2].map(function(a) { return a * Math.PI; });
            
            for (var i = 0; i < 5; i++) {
                ctx.fillStyle = colors[i];
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.arc(cx, cy, radius, angles[i], angles[i + 1]);
                ctx.closePath();
                ctx.fill();
            }

            // 边框
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(cx, cy, radius, 0, Math.PI * 2);
            ctx.stroke();

            // 分割线
            ctx.lineWidth = 2;
            for (var j = 0; j < 5; j++) {
                ctx.beginPath();
                ctx.moveTo(cx, cy);
                ctx.lineTo(cx + Math.cos(angles[j]) * radius, cy + Math.sin(angles[j]) * radius);
                ctx.stroke();
            }

            // 邪恶眼睛
            ctx.fillStyle = '#000';
            ctx.beginPath();
            ctx.arc(cx - 20, cy - 5, 12, 0, Math.PI * 2);
            ctx.arc(cx + 20, cy - 5, 12, 0, Math.PI * 2);
            ctx.fill();
            
            ctx.fillStyle = '#ff0000';
            ctx.shadowColor = '#ff0000';
            ctx.shadowBlur = 10;
            ctx.beginPath();
            ctx.arc(cx - 20, cy - 5, 6, 0, Math.PI * 2);
            ctx.arc(cx + 20, cy - 5, 6, 0, Math.PI * 2);
            ctx.fill();
            ctx.shadowBlur = 0;

            return canvas;
        },

        _createFileMonster3D: function() {
            var width = 45;
            var height = 60;
            var canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            var ctx = canvas.getContext('2d');

            // 文件形状
            ctx.fillStyle = '#9999bb';
            ctx.beginPath();
            ctx.moveTo(5, 5);
            ctx.lineTo(width - 15, 5);
            ctx.lineTo(width - 5, 15);
            ctx.lineTo(width - 5, height - 5);
            ctx.lineTo(5, height - 5);
            ctx.closePath();
            ctx.fill();

            // 折角
            ctx.fillStyle = '#7777aa';
            ctx.beginPath();
            ctx.moveTo(width - 15, 5);
            ctx.lineTo(width - 15, 15);
            ctx.lineTo(width - 5, 15);
            ctx.closePath();
            ctx.fill();

            // 文字线
            ctx.strokeStyle = '#666';
            ctx.lineWidth = 2;
            for (var i = 0; i < 4; i++) {
                ctx.beginPath();
                ctx.moveTo(10, 25 + i * 8);
                ctx.lineTo(width - 10, 25 + i * 8);
                ctx.stroke();
            }

            // 眼睛
            ctx.fillStyle = '#ff0000';
            ctx.beginPath();
            ctx.arc(width/2 - 8, height/2 - 5, 4, 0, Math.PI * 2);
            ctx.arc(width/2 + 8, height/2 - 5, 4, 0, Math.PI * 2);
            ctx.fill();

            return canvas;
        },

        generateLootSprite: function() {
            var size = 28;
            var canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            var ctx = canvas.getContext('2d');

            ctx.shadowColor = '#FFD700';
            ctx.shadowBlur = 8;

            ctx.fillStyle = '#FFD700';
            ctx.beginPath();
            ctx.arc(size/2, size/2, size/2 - 3, 0, Math.PI * 2);
            ctx.fill();

            ctx.shadowBlur = 0;
            ctx.fillStyle = '#cc9900';
            ctx.beginPath();
            ctx.arc(size/2 + 2, size/2 + 2, size/2 - 6, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#aa7700';
            ctx.font = 'bold 12px Arial';
            ctx.textAlign = 'center';
            ctx.textBaseline = 'middle';
            ctx.fillText('$', size/2, size/2 + 1);

            this.cache.gold = canvas;
        },

        generateBulletSprite: function() {
            var size = 12;
            var canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            var ctx = canvas.getContext('2d');

            ctx.shadowColor = '#00ff00';
            ctx.shadowBlur = 8;
            ctx.fillStyle = '#00ff00';
            ctx.beginPath();
            ctx.arc(size/2, size/2, size/2 - 1, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#fff';
            ctx.beginPath();
            ctx.arc(size/2, size/2, 2, 0, Math.PI * 2);
            ctx.fill();

            this.cache.bullet = canvas;
        },

        get: function(name) {
            return this.cache[name] || null;
        }
    };

})();
