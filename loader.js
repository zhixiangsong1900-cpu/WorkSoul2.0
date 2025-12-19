/**
 * =========================================================
 * 打工魂：阴间电梯 - 资源加载器
 * =========================================================
 * 智能加载器，支持 file:// 协议运行
 */

(function() {
    'use strict';

    window.Loader = {
        loaded: 0,
        total: 0,
        onProgress: null,
        onComplete: null,

        /**
         * 初始化加载器
         */
        init: function(onComplete, onProgress) {
            this.onComplete = onComplete || function() {};
            this.onProgress = onProgress || function() {};
            
            // 初始化程序化资源
            Assets.init();
            
            // 直接完成 (因为使用程序化资源)
            this.onComplete();
        },

        /**
         * 加载图片 (带回退机制)
         * @param {string} src - 图片路径或 Base64
         * @param {function} callback - 加载完成回调
         */
        loadImage: function(src, callback) {
            var img = new Image();
            var self = this;

            img.onload = function() {
                callback(null, img);
            };

            img.onerror = function() {
                console.warn('[Loader] 图片加载失败，使用占位图:', src);
                // 生成占位图
                var placeholder = self.createPlaceholder(64, 64, '#ff00ff');
                callback(null, placeholder);
            };

            // 检测是否为 Base64
            if (src.indexOf('data:') === 0) {
                img.src = src;
            } else {
                img.src = src;
            }
        },

        /**
         * 创建占位图
         */
        createPlaceholder: function(width, height, color) {
            var canvas = document.createElement('canvas');
            canvas.width = width;
            canvas.height = height;
            var ctx = canvas.getContext('2d');

            // 棋盘格背景
            var tileSize = 8;
            for (var y = 0; y < height; y += tileSize) {
                for (var x = 0; x < width; x += tileSize) {
                    ctx.fillStyle = ((x + y) / tileSize) % 2 === 0 ? color : '#000';
                    ctx.fillRect(x, y, tileSize, tileSize);
                }
            }

            // 叉号标记
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.beginPath();
            ctx.moveTo(0, 0);
            ctx.lineTo(width, height);
            ctx.moveTo(width, 0);
            ctx.lineTo(0, height);
            ctx.stroke();

            return canvas;
        },

        /**
         * 批量加载图片
         */
        loadImages: function(sources, callback) {
            var loaded = 0;
            var total = Object.keys(sources).length;
            var images = {};
            var self = this;

            if (total === 0) {
                callback(images);
                return;
            }

            for (var key in sources) {
                (function(k) {
                    self.loadImage(sources[k], function(err, img) {
                        images[k] = img;
                        loaded++;
                        
                        if (self.onProgress) {
                            self.onProgress(loaded / total);
                        }

                        if (loaded === total) {
                            callback(images);
                        }
                    });
                })(key);
            }
        }
    };

})();
