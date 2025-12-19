/**
 * =========================================================
 * 打工魂：阴间电梯 - 世界聊天系统
 * =========================================================
 * 模拟 MMO 氛围的假聊天消息
 */

(function() {
    'use strict';

    /**
     * 世界聊天系统
     */
    window.WorldChat = {
        messages: [],
        maxMessages: 6,
        messageTimer: 0,
        messageInterval: 4, // 每4秒生成一条消息

        // 假玩家名称池
        playerNames: [
            'DragonSlayer',
            'Intern_99',
            'CoffeeAddict',
            '摸鱼王者',
            'Lazy_Dave',
            '加班狂魔',
            'Excel大师',
            'PPT战神',
            '外卖专员',
            '会议终结者',
            'Ctrl_C_V',
            '社畜小王',
            'Bug制造机',
            '需求粉碎机'
        ],

        // 系统消息模板
        systemMessages: [
            '系统: 市场即将崩盘，请及时抛售！',
            '系统: 新版本已发布，修复了若干bug',
            '系统: 双倍加班费活动开启！',
            '系统: 服务器将于10分钟后维护',
            '系统: 发现异常登录，请注意账号安全',
            '系统: KPI考核季即将到来'
        ],

        // 玩家行为消息模板
        actionTemplates: [
            '{player} 在B{floor}层被开除了',
            '{player} 获得了 [金色键盘]！',
            '{player} 完成了 [紧急项目]',
            '{player} 击败了 [饼图王]！',
            '{player} 开启了 [无敌模式]',
            '{player} 收集了 ${gold} 加班费',
            '{player} 复活了队友',
            '{player} 触发了 [摸鱼结界]',
            '{player}: 有人组队吗？',
            '{player}: 这层好难啊...',
            '{player}: 老板来了快Alt+Tab',
            '{player}: 求带！萌新在线',
            '{player}: 下班了吗各位？',
            '{player}: 加班费给结了吗'
        ],

        // DOM 元素
        chatContainer: null,

        /**
         * 初始化
         */
        init: function() {
            this.chatContainer = document.getElementById('world-chat');
            this.messages = [];
            this.messageTimer = 2; // 2秒后开始

            // 添加欢迎消息
            this.addMessage('系统: 欢迎来到阴间电梯！祝你好运', 'system');
            this.addMessage('系统: 双倍摸鱼时间已开启', 'system');
        },

        /**
         * 更新聊天系统
         */
        update: function(dt) {
            this.messageTimer -= dt;

            if (this.messageTimer <= 0) {
                this.messageTimer = this.messageInterval + Math.random() * 3;
                this._generateRandomMessage();
            }
        },

        /**
         * 生成随机消息
         */
        _generateRandomMessage: function() {
            var roll = Math.random();

            if (roll < 0.2) {
                // 系统消息
                var sysMsg = Utils.randomChoice(this.systemMessages);
                this.addMessage(sysMsg, 'system');
            } else {
                // 玩家行为消息
                var template = Utils.randomChoice(this.actionTemplates);
                var playerName = Utils.randomChoice(this.playerNames);
                
                var message = template
                    .replace('{player}', playerName)
                    .replace('{floor}', Utils.randomInt(1, 10))
                    .replace('{gold}', Utils.randomInt(50, 500));

                this.addMessage(message, 'player');
            }
        },

        /**
         * 添加消息
         */
        addMessage: function(text, type) {
            type = type || 'player';

            this.messages.push({
                text: text,
                type: type,
                time: Date.now()
            });

            // 限制消息数量
            while (this.messages.length > this.maxMessages) {
                this.messages.shift();
            }

            // 更新 DOM
            this._renderMessages();
        },

        /**
         * 添加玩家自己的消息
         */
        addPlayerMessage: function(text) {
            this.addMessage('你: ' + text, 'self');
        },

        /**
         * 渲染消息到 DOM
         */
        _renderMessages: function() {
            if (!this.chatContainer) return;

            var html = '';
            for (var i = 0; i < this.messages.length; i++) {
                var msg = this.messages[i];
                var className = 'chat-msg chat-' + msg.type;
                html += '<div class="' + className + '">' + this._escapeHtml(msg.text) + '</div>';
            }

            this.chatContainer.innerHTML = html;

            // 滚动到底部
            this.chatContainer.scrollTop = this.chatContainer.scrollHeight;
        },

        /**
         * HTML 转义
         */
        _escapeHtml: function(text) {
            var div = document.createElement('div');
            div.textContent = text;
            return div.innerHTML;
        },

        /**
         * 清空消息
         */
        clear: function() {
            this.messages = [];
            if (this.chatContainer) {
                this.chatContainer.innerHTML = '';
            }
        }
    };

    /**
     * 队友聊天气泡系统
     */
    window.ChatBubbleSystem = {
        bubbles: [],

        // 队友台词
        teammateLines: [
            'Cover me!',
            '掩护我！',
            'Nice loot!',
            '好东西！',
            'Lagging...',
            '卡了卡了',
            '快跑！',
            'Run!',
            '小心后面！',
            'Behind you!',
            '我要死了！',
            'Help!',
            '干得漂亮！',
            'GG',
            '继续冲！',
            'Let\'s go!',
            '等等我',
            'Wait!',
            '好多怪！',
            'So many!'
        ],

        bubbleTimer: 0,
        bubbleInterval: 5,

        /**
         * 初始化
         */
        init: function() {
            this.bubbles = [];
            this.bubbleTimer = 3;
        },

        /**
         * 更新气泡
         */
        update: function(dt, teammates) {
            // 更新现有气泡
            for (var i = this.bubbles.length - 1; i >= 0; i--) {
                var bubble = this.bubbles[i];
                bubble.lifetime -= dt;
                
                if (bubble.lifetime <= 0) {
                    this.bubbles.splice(i, 1);
                }
            }

            // 生成新气泡
            this.bubbleTimer -= dt;
            if (this.bubbleTimer <= 0 && teammates.length > 0) {
                this.bubbleTimer = this.bubbleInterval + Math.random() * 4;
                
                // 随机选择一个活着的队友
                var aliveTeammates = teammates.filter(function(t) {
                    return t.state !== 'dead' && t.state !== 'reviving';
                });

                if (aliveTeammates.length > 0) {
                    var teammate = Utils.randomChoice(aliveTeammates);
                    this.spawn(teammate, Utils.randomChoice(this.teammateLines));
                }
            }
        },

        /**
         * 生成气泡
         */
        spawn: function(entity, text) {
            this.bubbles.push({
                entity: entity,
                text: text,
                lifetime: 2.5,
                maxLifetime: 2.5
            });
        },

        /**
         * 渲染所有气泡
         */
        render: function(ctx) {
            for (var i = 0; i < this.bubbles.length; i++) {
                var bubble = this.bubbles[i];
                var e = bubble.entity;
                
                // 淡出效果
                var alpha = Math.min(1, bubble.lifetime / 0.5);

                ctx.save();
                ctx.globalAlpha = alpha;

                // 气泡背景
                var textWidth = ctx.measureText(bubble.text).width + 16;
                var bubbleX = e.x - textWidth / 2;
                var bubbleY = e.y - 70;

                // 气泡主体
                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                this._roundRect(ctx, bubbleX, bubbleY, textWidth, 24, 8);
                ctx.fill();

                // 气泡边框
                ctx.strokeStyle = '#333';
                ctx.lineWidth = 1;
                ctx.stroke();

                // 气泡尖角
                ctx.fillStyle = 'rgba(255,255,255,0.95)';
                ctx.beginPath();
                ctx.moveTo(e.x - 6, bubbleY + 24);
                ctx.lineTo(e.x, bubbleY + 32);
                ctx.lineTo(e.x + 6, bubbleY + 24);
                ctx.closePath();
                ctx.fill();
                ctx.stroke();

                // 文字
                ctx.fillStyle = '#333';
                ctx.font = '12px "Courier New", monospace';
                ctx.textAlign = 'center';
                ctx.textBaseline = 'middle';
                ctx.fillText(bubble.text, e.x, bubbleY + 12);

                ctx.restore();
            }
        },

        /**
         * 绘制圆角矩形
         */
        _roundRect: function(ctx, x, y, width, height, radius) {
            ctx.beginPath();
            ctx.moveTo(x + radius, y);
            ctx.lineTo(x + width - radius, y);
            ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
            ctx.lineTo(x + width, y + height - radius);
            ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
            ctx.lineTo(x + radius, y + height);
            ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
            ctx.lineTo(x, y + radius);
            ctx.quadraticCurveTo(x, y, x + radius, y);
            ctx.closePath();
        },

        /**
         * 清空
         */
        clear: function() {
            this.bubbles = [];
        }
    };

})();


