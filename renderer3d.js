/**
 * =========================================================
 * 打工魂：阴间电梯 - 伪3D渲染器
 * =========================================================
 * 实现类似参考图的俯视45度3D效果
 */

(function() {
    'use strict';

    /**
     * 3D 渲染工具
     */
    window.Renderer3D = {
        // 视角参数
        CAMERA_ANGLE: 0.6,      // 俯视角度 (0=正上方, 1=正前方)
        Y_SCALE: 0.55,          // Y轴缩放 (模拟透视) - 稍微增大让场景更宽敞
        SHADOW_OFFSET_Y: 0.3,   // 阴影Y偏移比例
        SHADOW_LENGTH: 25,      // 阴影长度
        SHADOW_COLOR: 'rgba(0,0,0,0.5)', // 阴影颜色
        
        /**
         * 将3D坐标转换为屏幕2D坐标
         * @param {number} x - 世界X
         * @param {number} y - 世界Y (地面位置)
         * @param {number} z - 世界Z (高度)
         */
        project: function(x, y, z) {
            // 简化的等距投影
            var screenX = x;
            var screenY = y * this.Y_SCALE - z;
            return { x: screenX, y: screenY };
        },

        /**
         * 绘制3D地面网格
         */
        renderFloor: function(ctx, bounds) {
            var tileSize = 80;
            var rows = Math.ceil(bounds.HEIGHT / tileSize) + 2;
            var cols = Math.ceil(bounds.WIDTH / tileSize) + 2;

            // 地面基色
            ctx.fillStyle = '#2a2520';
            ctx.fillRect(bounds.X, bounds.Y * this.Y_SCALE, bounds.WIDTH, bounds.HEIGHT * this.Y_SCALE);

            // 绘制透视网格
            ctx.strokeStyle = 'rgba(60,55,50,0.5)';
            ctx.lineWidth = 1;

            // 横线 (随Y变化间距变小，模拟透视)
            for (var row = 0; row <= rows; row++) {
                var worldY = bounds.Y + row * tileSize;
                var screenY = bounds.Y * this.Y_SCALE + row * tileSize * this.Y_SCALE;
                
                ctx.beginPath();
                ctx.moveTo(bounds.X, screenY);
                ctx.lineTo(bounds.X + bounds.WIDTH, screenY);
                ctx.stroke();
            }

            // 竖线
            for (var col = 0; col <= cols; col++) {
                var screenX = bounds.X + col * tileSize;
                
                ctx.beginPath();
                ctx.moveTo(screenX, bounds.Y * this.Y_SCALE);
                ctx.lineTo(screenX, (bounds.Y + bounds.HEIGHT) * this.Y_SCALE);
                ctx.stroke();
            }

            // 添加地面纹理斑点
            ctx.fillStyle = 'rgba(0,0,0,0.1)';
            for (var i = 0; i < 20; i++) {
                var sx = bounds.X + Math.random() * bounds.WIDTH;
                var sy = bounds.Y * this.Y_SCALE + Math.random() * bounds.HEIGHT * this.Y_SCALE;
                var sr = 5 + Math.random() * 15;
                ctx.beginPath();
                ctx.arc(sx, sy, sr, 0, Math.PI * 2);
                ctx.fill();
            }
        },

        /**
         * 绘制3D方块 (墙/障碍物)
         */
        renderBox: function(ctx, x, y, width, depth, height, topColor, frontColor, sideColor) {
            var yScale = this.Y_SCALE;
            
            // 转换坐标
            var baseY = y * yScale;
            var topY = baseY - height;
            var depthScaled = depth * yScale;

            // ===== 顶面 =====
            ctx.fillStyle = topColor || '#5a5040';
            ctx.beginPath();
            ctx.moveTo(x, topY);
            ctx.lineTo(x + width, topY);
            ctx.lineTo(x + width, topY + depthScaled);
            ctx.lineTo(x, topY + depthScaled);
            ctx.closePath();
            ctx.fill();

            // 顶面边框
            ctx.strokeStyle = 'rgba(255,255,255,0.1)';
            ctx.lineWidth = 1;
            ctx.stroke();

            // ===== 正面 =====
            ctx.fillStyle = frontColor || '#3a3530';
            ctx.beginPath();
            ctx.moveTo(x, topY + depthScaled);
            ctx.lineTo(x + width, topY + depthScaled);
            ctx.lineTo(x + width, baseY + depthScaled);
            ctx.lineTo(x, baseY + depthScaled);
            ctx.closePath();
            ctx.fill();

            // 正面边框
            ctx.strokeStyle = 'rgba(0,0,0,0.3)';
            ctx.stroke();

            // ===== 右侧面 (可选) =====
            if (sideColor) {
                ctx.fillStyle = sideColor;
                ctx.beginPath();
                ctx.moveTo(x + width, topY);
                ctx.lineTo(x + width, topY + depthScaled);
                ctx.lineTo(x + width, baseY + depthScaled);
                ctx.lineTo(x + width, baseY);
                ctx.closePath();
                ctx.fill();
            }
        },

        /**
         * 绘制3D角色 (站立的纸片人效果)
         */
        renderCharacter: function(ctx, x, y, sprite, size, options) {
            options = options || {};
            var yScale = this.Y_SCALE;
            var height = options.height || size * 1.5;

            // 地面位置
            var groundY = y * yScale;

            // ===== 阴影 =====
            ctx.fillStyle = 'rgba(0,0,0,0.4)';
            ctx.beginPath();
            ctx.ellipse(x, groundY + 5, size * 0.8, size * 0.25, 0, 0, Math.PI * 2);
            ctx.fill();

            // ===== 角色身体 =====
            var charY = groundY - height;

            if (sprite) {
                // 绘制精灵 (拉伸高度)
                ctx.drawImage(sprite, x - size, charY, size * 2, height);
            } else {
                // 回退：绘制简单形状
                ctx.fillStyle = options.color || '#ffffff';
                
                // 身体 (椭圆形，纵向拉伸)
                ctx.beginPath();
                ctx.ellipse(x, charY + height * 0.6, size * 0.7, height * 0.4, 0, 0, Math.PI * 2);
                ctx.fill();

                // 头部
                ctx.beginPath();
                ctx.arc(x, charY + height * 0.25, size * 0.5, 0, Math.PI * 2);
                ctx.fill();
            }
        },

        /**
         * 绘制3D家具 (办公桌)
         */
        renderDesk: function(ctx, x, y, width, depth) {
            var yScale = this.Y_SCALE;
            var legHeight = 35;
            var topThickness = 8;

            // 桌腿阴影
            ctx.fillStyle = 'rgba(0,0,0,0.3)';
            ctx.beginPath();
            ctx.ellipse(x + width/2, y * yScale + depth * yScale + 5, width * 0.6, depth * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // 桌腿 (4个)
            var legW = 8;
            var legPositions = [
                [x + 10, y + 10],
                [x + width - 10, y + 10],
                [x + 10, y + depth - 10],
                [x + width - 10, y + depth - 10]
            ];

            ctx.fillStyle = '#4a4035';
            for (var i = 0; i < legPositions.length; i++) {
                var lx = legPositions[i][0];
                var ly = legPositions[i][1] * yScale;
                ctx.fillRect(lx - legW/2, ly - legHeight, legW, legHeight);
            }

            // 桌面
            this.renderBox(ctx, x, y - legHeight/yScale, width, depth, topThickness, '#6a5a4a', '#5a4a3a', '#4a3a2a');

            // 桌面物品
            // 显示器
            this.renderBox(ctx, x + 15, y - legHeight/yScale - 5, 25, 8, 20, '#333', '#222', '#1a1a1a');
            // 键盘
            ctx.fillStyle = '#444';
            ctx.fillRect(x + 45, (y - legHeight/yScale) * yScale - topThickness - 3, 35, 5);
        },

        /**
         * 绘制3D文件柜
         */
        renderCabinet: function(ctx, x, y, width, depth, height) {
            // 阴影
            ctx.fillStyle = 'rgba(0,0,0,0.35)';
            ctx.beginPath();
            ctx.ellipse(x + width/2, y * this.Y_SCALE + depth * this.Y_SCALE + 5, width * 0.6, depth * 0.2, 0, 0, Math.PI * 2);
            ctx.fill();

            // 柜体
            this.renderBox(ctx, x, y, width, depth, height, '#555', '#444', '#3a3a3a');

            // 抽屉
            var drawerH = height / 3;
            ctx.strokeStyle = '#333';
            ctx.lineWidth = 2;
            for (var i = 0; i < 3; i++) {
                var dy = y * this.Y_SCALE - height + drawerH * i + depth * this.Y_SCALE;
                ctx.strokeRect(x + 5, dy + 3, width - 10, drawerH - 6);
                // 把手
                ctx.fillStyle = '#666';
                ctx.fillRect(x + width/2 - 8, dy + drawerH/2 - 2, 16, 4);
            }
        }
    };

})();


