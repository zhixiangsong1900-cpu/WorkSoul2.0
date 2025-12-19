/**
 * =========================================================
 * 打工魂：阴间电梯 - 黑市交易界面
 * =========================================================
 * "今日股价" - 简单的理财产品购买界面
 */

(function() {
    'use strict';

    // 理财产品列表
    var PRODUCTS = [
        {
            id: 'neijuan',
            name: '内卷指数基金',
            desc: '投资越多，卷得越狠',
            icon: '📈',
            price: 50,
            effect: { type: 'attack', value: 15, duration: 180 },
            effectText: '攻击力+15%（3分钟）'
        },
        {
            id: 'moyu',
            name: '摸鱼ETF',
            desc: '稳定收益，佛系投资',
            icon: '🐟',
            price: 30,
            effect: { type: 'defense', value: 20, duration: 180 },
            effectText: '防御力+20%（3分钟）'
        },
        {
            id: 'jiaban',
            name: '加班债券',
            desc: '用时间换金钱',
            icon: '⏰',
            price: 80,
            effect: { type: 'gold_bonus', value: 50, duration: 180 },
            effectText: '金币掉落+50%（3分钟）'
        },
        {
            id: 'gupiao',
            name: '公司原始股',
            desc: '高风险高回报',
            icon: '💎',
            price: 200,
            effect: { type: 'all', value: 10, duration: 300 },
            effectText: '全属性+10%（5分钟）'
        }
    ];

    window.MarketPanel = {
        isVisible: false,
        stockData: [],
        selectedProduct: null,
        activeBuffs: [],
        
        // 股价历史数据
        priceHistory: {},

        /**
         * 初始化
         */
        init: function() {
            this._createElements();
            this._bindEvents();
            this._generateStockData();
            this._loadBuffs();
        },

        /**
         * 创建DOM元素
         */
        _createElements: function() {
            if (document.getElementById('market-panel')) return;

            var panel = document.createElement('div');
            panel.id = 'market-panel';
            panel.className = 'market-panel hidden';
            panel.innerHTML = [
                '<div class="market-bg">',
                '  <div class="market-header">',
                '    <div class="market-title">💹 阴间证券交易所</div>',
                '    <button class="market-close-btn" id="market-close">✕</button>',
                '  </div>',
                '  <div class="market-ticker" id="market-ticker"></div>',
                '  <div class="market-chart-section">',
                '    <div class="chart-title">📊 今日行情</div>',
                '    <canvas id="stock-chart" width="320" height="120"></canvas>',
                '  </div>',
                '  <div class="market-products" id="market-products"></div>',
                '  <div class="market-wallet">',
                '    <span>💰 账户余额: </span>',
                '    <span id="market-balance">0</span> 加班费',
                '  </div>',
                '  <div class="market-buffs" id="market-buffs"></div>',
                '</div>',
                '<div class="market-confirm hidden" id="market-confirm">',
                '  <div class="confirm-box">',
                '    <div class="confirm-title">确认购买</div>',
                '    <div class="confirm-product" id="confirm-product"></div>',
                '    <div class="confirm-buttons">',
                '      <button class="confirm-btn buy" id="confirm-buy">[ 买入 ]</button>',
                '      <button class="confirm-btn cancel" id="confirm-cancel">[ 取消 ]</button>',
                '    </div>',
                '  </div>',
                '</div>'
            ].join('\n');

            document.getElementById('game-container').appendChild(panel);
        },

        /**
         * 绑定事件
         */
        _bindEvents: function() {
            var self = this;

            document.getElementById('market-close').addEventListener('click', function() {
                self.hide();
            });

            document.getElementById('confirm-buy').addEventListener('click', function() {
                self._confirmPurchase();
            });

            document.getElementById('confirm-cancel').addEventListener('click', function() {
                self._hideConfirm();
            });
        },

        /**
         * 生成股价数据
         */
        _generateStockData: function() {
            var data = [];
            var price = 100;
            
            for (var i = 0; i < 20; i++) {
                price += (Math.random() - 0.45) * 10;
                price = Math.max(50, Math.min(150, price));
                data.push(price);
            }
            
            this.stockData = data;
        },

        /**
         * 加载已激活的Buff
         */
        _loadBuffs: function() {
            try {
                var saved = localStorage.getItem('worksoul_buffs');
                if (saved) {
                    this.activeBuffs = JSON.parse(saved);
                    // 过滤过期的buff
                    var now = Date.now();
                    this.activeBuffs = this.activeBuffs.filter(function(b) {
                        return b.expireTime > now;
                    });
                    this._saveBuffs();
                }
            } catch (e) {
                this.activeBuffs = [];
            }
        },

        /**
         * 保存Buff
         */
        _saveBuffs: function() {
            try {
                localStorage.setItem('worksoul_buffs', JSON.stringify(this.activeBuffs));
            } catch (e) {}
        },

        /**
         * 显示面板
         */
        show: function() {
            this.isVisible = true;
            this._generateStockData();
            
            var panel = document.getElementById('market-panel');
            panel.classList.remove('hidden');
            
            this._render();
            this._startTicker();
        },

        /**
         * 隐藏面板
         */
        hide: function() {
            this.isVisible = false;
            this._stopTicker();
            
            var panel = document.getElementById('market-panel');
            panel.classList.add('hidden');
        },

        /**
         * 渲染界面
         */
        _render: function() {
            this._renderChart();
            this._renderProducts();
            this._renderBalance();
            this._renderBuffs();
        },

        /**
         * 渲染股价走势图
         */
        _renderChart: function() {
            var canvas = document.getElementById('stock-chart');
            var ctx = canvas.getContext('2d');
            var data = this.stockData;
            
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            
            // 背景
            ctx.fillStyle = '#0a1a0a';
            ctx.fillRect(0, 0, canvas.width, canvas.height);
            
            // 网格线
            ctx.strokeStyle = '#1a3a1a';
            ctx.lineWidth = 1;
            for (var i = 0; i < 5; i++) {
                var y = i * 30;
                ctx.beginPath();
                ctx.moveTo(0, y);
                ctx.lineTo(canvas.width, y);
                ctx.stroke();
            }
            
            // 绘制曲线
            if (data.length < 2) return;
            
            var minVal = Math.min.apply(null, data);
            var maxVal = Math.max.apply(null, data);
            var range = maxVal - minVal || 1;
            
            ctx.beginPath();
            ctx.strokeStyle = data[data.length-1] > data[0] ? '#00ff00' : '#ff4444';
            ctx.lineWidth = 2;
            
            for (var j = 0; j < data.length; j++) {
                var x = (j / (data.length - 1)) * (canvas.width - 20) + 10;
                var y = canvas.height - 10 - ((data[j] - minVal) / range) * (canvas.height - 20);
                
                if (j === 0) {
                    ctx.moveTo(x, y);
                } else {
                    ctx.lineTo(x, y);
                }
            }
            ctx.stroke();
            
            // 当前价格
            var currentPrice = data[data.length - 1];
            var change = ((currentPrice / data[0] - 1) * 100).toFixed(2);
            var changeColor = change >= 0 ? '#00ff00' : '#ff4444';
            var changeText = (change >= 0 ? '+' : '') + change + '%';
            
            ctx.fillStyle = changeColor;
            ctx.font = 'bold 14px "Courier New"';
            ctx.textAlign = 'right';
            ctx.fillText('内卷指数: ' + currentPrice.toFixed(2) + ' (' + changeText + ')', canvas.width - 10, 20);
        },

        /**
         * 渲染产品列表
         */
        _renderProducts: function() {
            var self = this;
            var container = document.getElementById('market-products');
            container.innerHTML = '';

            PRODUCTS.forEach(function(product) {
                var div = document.createElement('div');
                div.className = 'market-product';
                div.innerHTML = [
                    '<div class="product-icon">' + product.icon + '</div>',
                    '<div class="product-info">',
                    '  <div class="product-name">' + product.name + '</div>',
                    '  <div class="product-desc">' + product.desc + '</div>',
                    '  <div class="product-effect">' + product.effectText + '</div>',
                    '</div>',
                    '<div class="product-price">',
                    '  <span>💰 ' + product.price + '</span>',
                    '  <button class="buy-btn">买入</button>',
                    '</div>'
                ].join('\n');

                var buyBtn = div.querySelector('.buy-btn');
                buyBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    self._showConfirm(product);
                });

                container.appendChild(div);
            });
        },

        /**
         * 渲染余额
         */
        _renderBalance: function() {
            var balance = window.Game ? Game.gold : 0;
            document.getElementById('market-balance').textContent = balance;
        },

        /**
         * 渲染已激活Buff
         */
        _renderBuffs: function() {
            var container = document.getElementById('market-buffs');
            
            if (this.activeBuffs.length === 0) {
                container.innerHTML = '<div class="no-buffs">暂无生效中的投资</div>';
                return;
            }

            var now = Date.now();
            var html = '<div class="buffs-title">📊 持仓:</div>';
            
            this.activeBuffs.forEach(function(buff) {
                var remaining = Math.max(0, Math.ceil((buff.expireTime - now) / 1000));
                var mins = Math.floor(remaining / 60);
                var secs = remaining % 60;
                
                html += '<div class="buff-item">';
                html += '<span class="buff-name">' + buff.name + '</span>';
                html += '<span class="buff-time">' + mins + ':' + (secs < 10 ? '0' : '') + secs + '</span>';
                html += '</div>';
            });

            container.innerHTML = html;
        },

        /**
         * 显示确认弹窗
         */
        _showConfirm: function(product) {
            this.selectedProduct = product;
            
            var confirm = document.getElementById('market-confirm');
            confirm.classList.remove('hidden');

            document.getElementById('confirm-product').innerHTML = [
                '<div class="confirm-icon">' + product.icon + '</div>',
                '<div class="confirm-name">' + product.name + '</div>',
                '<div class="confirm-effect">' + product.effectText + '</div>',
                '<div class="confirm-price">💰 ' + product.price + ' 加班费</div>'
            ].join('');
        },

        /**
         * 隐藏确认弹窗
         */
        _hideConfirm: function() {
            this.selectedProduct = null;
            document.getElementById('market-confirm').classList.add('hidden');
        },

        /**
         * 确认购买
         */
        _confirmPurchase: function() {
            var product = this.selectedProduct;
            if (!product) return;

            var balance = window.Game ? Game.gold : 0;
            
            if (balance < product.price) {
                alert('加班费不足！');
                return;
            }

            // 扣钱
            if (window.Game) {
                Game.gold -= product.price;
            }

            // 同步到大厅
            if (window.LobbyScene) {
                LobbyScene.playerData.gold = Game.gold;
            }

            // 添加Buff
            var buff = {
                id: product.id,
                name: product.name,
                effect: product.effect,
                expireTime: Date.now() + product.effect.duration * 1000
            };
            
            this.activeBuffs.push(buff);
            this._saveBuffs();

            this._hideConfirm();

            // 触发教程事件（这会关闭面板并推进教程）
            if (window.TutorialManager && !TutorialManager.isCompleted()) {
                TutorialManager.completeAction('market_purchase');
                // 教程模式下不显示额外消息，直接返回
                return;
            }

            this._render();
        },

        /**
         * 启动股票滚动
         */
        _startTicker: function() {
            var ticker = document.getElementById('market-ticker');
            var stocks = [
                '内卷指数 +5.2%', '摸鱼ETF -2.1%', '韭菜期货 +12.5%',
                '加班债券 -0.8%', '996基金 +8.3%', '福报科技 +3.7%'
            ];
            
            ticker.textContent = '📢 ' + stocks.join(' | ');
        },

        /**
         * 停止滚动
         */
        _stopTicker: function() {
            // 清理
        },

        /**
         * 获取当前生效的Buff加成
         */
        getActiveBuffs: function() {
            var now = Date.now();
            return this.activeBuffs.filter(function(b) {
                return b.expireTime > now;
            });
        },

        /**
         * 计算Buff加成
         */
        calculateBuffBonus: function(type) {
            var bonus = 0;
            var buffs = this.getActiveBuffs();
            
            buffs.forEach(function(buff) {
                if (buff.effect.type === type || buff.effect.type === 'all') {
                    bonus += buff.effect.value;
                }
            });
            
            return bonus;
        }
    };

})();


